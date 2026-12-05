"use strict";

const crypto = require("node:crypto");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { FieldValue, getFirestore } = require("firebase-admin/firestore");
const { defineSecret } = require("firebase-functions/params");
const { HttpsError, onCall } = require("firebase-functions/v2/https");

initializeApp();

const db = getFirestore();
const roleCredentialsSecret = defineSecret("WEDDING_ROLE_CREDENTIALS");
const phoneRolesSecret = defineSecret("WEDDING_PHONE_ROLES");
const phoneHashSecret = defineSecret("WEDDING_PHONE_HASH_KEY");
const roles = new Set(["bride", "groom", "organizer"]);
const loginWindowMs = 15 * 60 * 1000;
const maxLoginFailures = 5;

function requireAuth(request) {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Sign in with your phone first.");
  }
  const phone = request.auth.token.phone_number;
  if (request.auth.token.firebase?.sign_in_provider !== "phone"
    || !phone
    || !/^\+[1-9]\d{7,14}$/.test(phone)) {
    throw new HttpsError("permission-denied", "A verified phone number is required.");
  }
  return { uid: request.auth.uid, phone };
}

function getRoleMap() {
  let value;
  try {
    value = JSON.parse(phoneRolesSecret.value());
  } catch {
    throw new HttpsError("failed-precondition", "Wedding phone roles are not configured.");
  }
  if (!value || Array.isArray(value) || typeof value !== "object") {
    throw new HttpsError("failed-precondition", "Wedding phone roles are not configured.");
  }
  return value;
}

function phoneHash(phone) {
  const key = phoneHashSecret.value();
  if (typeof key !== "string" || key.length < 32) {
    throw new HttpsError("failed-precondition", "The phone-role hash key is not configured securely.");
  }
  return crypto.createHmac("sha256", key).update(phone).digest("hex");
}

function getCredentialConfig() {
  let value;
  try {
    value = JSON.parse(roleCredentialsSecret.value());
  } catch {
    throw new HttpsError("failed-precondition", "Shared role credentials are not configured.");
  }
  if (!value || typeof value !== "object") {
    throw new HttpsError("failed-precondition", "Shared role credentials are not configured.");
  }
  return value;
}

function verifyRoleCredential(role, username, password) {
  const credential = getCredentialConfig()[role];
  if (!credential
    || typeof credential.username !== "string"
    || typeof credential.salt !== "string"
    || typeof credential.passwordHash !== "string"
    || credential.passwordHash.length !== 128) {
    throw new HttpsError("failed-precondition", `Credentials for ${role} are not configured.`);
  }

  const suppliedUsername = Buffer.from(username.trim().toLowerCase());
  const expectedUsername = Buffer.from(credential.username.trim().toLowerCase());
  const usernameMatches = suppliedUsername.length === expectedUsername.length
    && crypto.timingSafeEqual(suppliedUsername, expectedUsername);
  const suppliedHash = crypto.scryptSync(password, credential.salt, 64);
  const expectedHash = Buffer.from(credential.passwordHash, "hex");
  const passwordMatches = expectedHash.length === suppliedHash.length
    && crypto.timingSafeEqual(suppliedHash, expectedHash);

  return usernameMatches && passwordMatches;
}

function requireRole(request, requiredRoles = roles) {
  const { uid } = requireAuth(request);
  const role = request.auth.token.role;
  if (!roles.has(role) || !requiredRoles.has(role)) {
    throw new HttpsError("permission-denied", "This action is not available to your account.");
  }
  return { uid, role };
}

function displayNameForPhone(phone) {
  return `Guest · ${phone.slice(-4)}`;
}

async function assertLoginAllowed(uid) {
  const record = await db.collection("loginRateLimits").doc(uid).get();
  if (!record.exists) return;
  const data = record.data();
  if (data.attempts >= maxLoginFailures && Date.now() - data.windowStartedAt < loginWindowMs) {
    throw new HttpsError("resource-exhausted", "Too many shared-login attempts. Try again in 15 minutes.");
  }
}

async function recordLoginFailure(uid) {
  const reference = db.collection("loginRateLimits").doc(uid);
  await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(reference);
    const now = Date.now();
    const current = snapshot.exists ? snapshot.data() : null;
    const sameWindow = current && now - current.windowStartedAt < loginWindowMs;
    const attempts = sameWindow ? current.attempts + 1 : 1;
    transaction.set(reference, {
      attempts,
      windowStartedAt: sameWindow ? current.windowStartedAt : now
    });
  });
}

exports.getMemberSession = onCall({
  region: "asia-south1",
  secrets: [phoneRolesSecret, phoneHashSecret]
}, async request => {
  const { uid, phone } = requireAuth(request);
  const expectedRole = getRoleMap()[phone];
  if (!roles.has(expectedRole)) {
    throw new HttpsError("permission-denied", "This phone number is not on the wedding guest list.");
  }

  const assignmentRef = db.collection("phoneRoleAssignments").doc(phoneHash(phone));
  const assignment = await assignmentRef.get();
  if (!assignment.exists) {
    return { assigned: false, role: expectedRole };
  }
  const record = assignment.data();
  if (record.uid !== uid || record.role !== expectedRole) {
    throw new HttpsError("permission-denied", "This phone number is already assigned to a different account.");
  }

  await getAuth().setCustomUserClaims(uid, { role: record.role });
  const member = await db.collection("members").doc(uid).get();
  return {
    assigned: true,
    role: record.role,
    displayName: member.exists ? member.data().displayName : displayNameForPhone(phone)
  };
});

exports.completeRoleLogin = onCall({
  region: "asia-south1",
  secrets: [roleCredentialsSecret, phoneRolesSecret, phoneHashSecret]
}, async request => {
  const { uid, phone } = requireAuth(request);
  const username = typeof request.data?.username === "string" ? request.data.username.trim() : "";
  const password = typeof request.data?.password === "string" ? request.data.password : "";
  if (!username || password.length < 12 || password.length > 256) {
    throw new HttpsError("invalid-argument", "Enter the shared role username and password.");
  }

  await assertLoginAllowed(uid);
  const mappedRole = getRoleMap()[phone];
  if (!roles.has(mappedRole)) {
    throw new HttpsError("permission-denied", "This phone number is not on the wedding guest list.");
  }
  if (!verifyRoleCredential(mappedRole, username, password)) {
    await recordLoginFailure(uid);
    throw new HttpsError("permission-denied", "The credentials do not match this phone number's assigned group.");
  }

  const hash = phoneHash(phone);
  const assignmentRef = db.collection("phoneRoleAssignments").doc(hash);
  const memberRef = db.collection("members").doc(uid);
  await db.runTransaction(async transaction => {
    const assignment = await transaction.get(assignmentRef);
    if (assignment.exists) {
      const current = assignment.data();
      if (current.uid !== uid || current.role !== mappedRole) {
        throw new HttpsError("permission-denied", "This phone number is already assigned to a different account.");
      }
      return;
    }
    transaction.create(assignmentRef, {
      uid,
      role: mappedRole,
      createdAt: FieldValue.serverTimestamp()
    });
    transaction.set(memberRef, {
      role: mappedRole,
      displayName: displayNameForPhone(phone),
      createdAt: FieldValue.serverTimestamp()
    }, { merge: true });
  });

  await db.collection("loginRateLimits").doc(uid).delete();
  await getAuth().setCustomUserClaims(uid, { role: mappedRole });
  return { role: mappedRole, displayName: displayNameForPhone(phone) };
});

exports.listChatMembers = onCall({ region: "asia-south1" }, async request => {
  const { role } = requireRole(request);
  const snapshot = await db.collection("members").get();
  return {
    members: snapshot.docs
      .map(document => ({ uid: document.id, ...document.data() }))
      .filter(member => role === "organizer"
        ? member.role !== "organizer" || member.uid !== request.auth.uid
        : member.role === role || member.role === "organizer")
      .map(({ uid, role: memberRole, displayName }) => ({
        uid,
        role: memberRole,
        displayName
      }))
  };
});

exports.listDirectThreads = onCall({ region: "asia-south1" }, async request => {
  const { uid, role } = requireRole(request);
  const query = role === "organizer"
    ? db.collection("directThreads").limit(100)
    : db.collection("directThreads").where("participants", "array-contains", uid).limit(100);
  const snapshot = await query.get();
  const threads = await Promise.all(snapshot.docs.map(async document => {
    const data = document.data();
    const others = data.participants.filter(participant => participant !== uid);
    const members = await Promise.all(others.map(async memberId => {
      const member = await db.collection("members").doc(memberId).get();
      return member.exists ? member.data() : null;
    }));
    const other = members.find(Boolean);
    return {
      id: document.id,
      participants: data.participants,
      title: other ? `${other.displayName} · ${other.role}` : "Family conversation"
    };
  }));
  return { threads };
});

exports.createDirectThread = onCall({ region: "asia-south1" }, async request => {
  const { uid, role } = requireRole(request);
  const targetUid = typeof request.data?.targetUid === "string" ? request.data.targetUid : "";
  if (!targetUid || targetUid === uid) {
    throw new HttpsError("invalid-argument", "Choose another wedding guest.");
  }

  const targetRef = db.collection("members").doc(targetUid);
  const targetSnapshot = await targetRef.get();
  if (!targetSnapshot.exists) {
    throw new HttpsError("not-found", "That wedding guest could not be found.");
  }
  const target = targetSnapshot.data();
  const permitted = role === "organizer"
    || target.role === "organizer"
    || target.role === role;
  if (!permitted) {
    throw new HttpsError("permission-denied", "You can only direct message an organizer or someone in your family.");
  }

  const participants = [uid, targetUid].sort();
  const id = crypto.createHash("sha256").update(participants.join(":")).digest("hex");
  const threadRef = db.collection("directThreads").doc(id);
  await threadRef.set({
    participants,
    createdAt: FieldValue.serverTimestamp()
  }, { merge: true });
  return { id };
});
