"use strict";

(() => {
  const gate = document.querySelector("#auth-gate");
  const appShell = document.querySelector("#app-shell");
  const phoneForm = document.querySelector("#phone-form");
  const codeForm = document.querySelector("#code-form");
  const credentialsForm = document.querySelector("#role-credentials-form");
  const status = document.querySelector("#auth-status");
  const restartButton = document.querySelector("#restart-login");
  const previewButton = document.querySelector("#preview-button");
  let confirmationResult = null;
  let recaptchaVerifier = null;
  let currentRole = null;
  let currentDisplayName = null;
  let suppressAuthChange = false;

  function setStatus(message, isError = false) {
    status.textContent = message;
    status.classList.toggle("error", isError);
  }

  function showGate(step, message = "") {
    gate.hidden = false;
    appShell.hidden = true;
    phoneForm.hidden = step !== "phone";
    codeForm.hidden = step !== "code";
    credentialsForm.hidden = step !== "credentials";
    restartButton.hidden = step === "phone";
    if (message) setStatus(message);
  }

  function displayError(error) {
    const messages = {
      "auth/invalid-phone-number": "Enter a valid phone number in international format, such as +91 followed by your number.",
      "auth/too-many-requests": "Too many attempts. Please wait a while and try again.",
      "auth/invalid-verification-code": "That code didn't match. Check the SMS and try again.",
      "auth/code-expired": "That code has expired. Request a new one.",
      "functions/permission-denied": error.message || "This phone number or shared role login isn't authorized.",
      "functions/failed-precondition": error.message || "The wedding sign-in service isn't fully configured yet."
    };
    return messages[error.code] || error.message || "Sign-in failed. Please try again.";
  }

  function activateSession(role, displayName) {
    if (!["bride", "groom", "organizer"].includes(role)) {
      throw new Error("The sign-in service returned an unknown family role.");
    }
    currentRole = role;
    currentDisplayName = displayName || "Wedding guest";
    gate.hidden = true;
    appShell.hidden = false;
    document.dispatchEvent(new CustomEvent("wedding-authenticated", {
      detail: { role, displayName: currentDisplayName }
    }));
  }

  async function callFunction(name, data = {}) {
    const result = await window.WeddingAuth.functions.httpsCallable(name)(data);
    return result.data;
  }

  function resetRecaptcha() {
    if (recaptchaVerifier) {
      recaptchaVerifier.clear();
      recaptchaVerifier = null;
    }
  }

  if (window.WEDDING_AUTH_READY !== true) {
    phoneForm.hidden = true;
    previewButton.hidden = false;
    setStatus("Guest sign-in is not active yet. The preview is available; verified access will follow after the secure backend is deployed.");
    previewButton.addEventListener("click", () => {
      window.WeddingAuth = {
        role: null,
        displayName: "Preview guest",
        user: null,
        async listChatMembers() { throw new Error("Chat is not available in preview mode."); },
        async listDirectThreads() { throw new Error("Chat is not available in preview mode."); },
        async createDirectThread() { throw new Error("Chat is not available in preview mode."); }
      };
      document.body.classList.add("preview-mode");
      document.querySelector("#session-badge").innerHTML = "♡ <span>Preview only</span>";
      document.querySelector("#profile-button").querySelector("strong").textContent = "Preview guest";
      document.querySelector("#profile-button").querySelector("small").textContent = "Guest experience preview";
      gate.hidden = true;
      appShell.hidden = false;
    });
    return;
  }

  const firebaseConfig = window.WEDDING_FIREBASE_CONFIG;
  if (!window.firebase) {
    showGate("phone", "The Firebase sign-in service couldn't load. Check the connection and reload the page.");
    phoneForm.querySelector("button").disabled = true;
    return;
  }
  if (!firebaseConfig || !firebaseConfig.apiKey || !firebaseConfig.authDomain || !firebaseConfig.projectId || !firebaseConfig.appId) {
    showGate("phone", "Firebase setup is required before guests can sign in. Ask the organizers to finish the setup steps in the project README.");
    phoneForm.querySelector("button").disabled = true;
    return;
  }

  const app = window.firebase.initializeApp(firebaseConfig);
  const auth = app.auth();
  const db = app.firestore();
  const functions = app.functions("asia-south1");
  const persistenceReady = auth.setPersistence(window.firebase.auth.Auth.Persistence.LOCAL);
  auth.languageCode = "en";
  window.WeddingAuth = {
    auth,
    db,
    functions,
    get role() { return currentRole; },
    get displayName() { return currentDisplayName; },
    get user() { return auth.currentUser; },
    async listChatMembers() { return callFunction("listChatMembers"); },
    async listDirectThreads() { return callFunction("listDirectThreads"); },
    async createDirectThread(targetUid) { return callFunction("createDirectThread", { targetUid }); },
    signOut() { return auth.signOut(); }
  };

  persistenceReady.catch(error => {
    setStatus(displayError(error), true);
  });

  phoneForm.addEventListener("submit", async event => {
    event.preventDefault();
    const phone = document.querySelector("#phone-number").value.trim().replace(/\s+/g, "");
    const button = phoneForm.querySelector("button");
    button.disabled = true;
    setStatus("Sending your one-time code…");
    try {
      await persistenceReady;
      resetRecaptcha();
      recaptchaVerifier = new window.firebase.auth.RecaptchaVerifier("send-code", {
        size: "invisible"
      }, auth);
      confirmationResult = await auth.signInWithPhoneNumber(phone, recaptchaVerifier);
      showGate("code", `A verification code was sent to ${phone}.`);
      document.querySelector("#phone-code").focus();
    } catch (error) {
      resetRecaptcha();
      showGate("phone", displayError(error));
      status.classList.add("error");
    } finally {
      button.disabled = false;
    }
  });

  codeForm.addEventListener("submit", async event => {
    event.preventDefault();
    const code = document.querySelector("#phone-code").value.trim();
    const button = codeForm.querySelector("button");
    button.disabled = true;
    suppressAuthChange = true;
    setStatus("Verifying your phone…");
    try {
      if (!confirmationResult) throw new Error("Request a new verification code first.");
      await confirmationResult.confirm(code);
      const session = await callFunction("getMemberSession");
      await auth.currentUser.getIdToken(true);
      if (session.assigned) {
        activateSession(session.role, session.displayName);
      } else {
        showGate("credentials", "Your phone is verified. Enter the shared username and password for your assigned family or organizer role.");
      }
    } catch (error) {
      let message = displayError(error);
      if (auth.currentUser) {
        try {
          await auth.signOut();
        } catch (signOutError) {
          message += ` Sign out failed: ${displayError(signOutError)}`;
        }
      }
      showGate("phone", message);
      status.classList.add("error");
      resetRecaptcha();
    } finally {
      suppressAuthChange = false;
      button.disabled = false;
    }
  });

  credentialsForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = credentialsForm.querySelector("button");
    const formData = new FormData(credentialsForm);
    button.disabled = true;
    setStatus("Checking your role and saving it to this verified phone number…");
    try {
      const session = await callFunction("completeRoleLogin", {
        username: String(formData.get("username") || ""),
        password: String(formData.get("password") || "")
      });
      await auth.currentUser.getIdToken(true);
      activateSession(session.role, session.displayName);
    } catch (error) {
      setStatus(displayError(error), true);
    } finally {
      button.disabled = false;
    }
  });

  restartButton.addEventListener("click", async () => {
    confirmationResult = null;
    document.querySelector("#phone-code").value = "";
    document.querySelector("#role-username").value = "";
    document.querySelector("#role-password").value = "";
    if (auth.currentUser) await auth.signOut();
    showGate("phone", "Enter your invited phone number to start again.");
  });

  document.querySelector("#signout-button").addEventListener("click", async () => {
    try {
      await auth.signOut();
    } catch (error) {
      setStatus(displayError(error), true);
    }
  });

  auth.onAuthStateChanged(async user => {
    if (suppressAuthChange) return;
    if (!user) {
      currentRole = null;
      currentDisplayName = null;
      document.dispatchEvent(new CustomEvent("wedding-signed-out"));
      showGate("phone", "Sign in with your invited phone number.");
      return;
    }
    try {
      const session = await callFunction("getMemberSession");
      await user.getIdToken(true);
      if (session.assigned) {
        activateSession(session.role, session.displayName);
      } else {
        showGate("credentials", "Your phone is verified. Enter the shared username and password for your assigned family or organizer role.");
      }
    } catch (error) {
      let message = displayError(error);
      try {
        await auth.signOut();
      } catch (signOutError) {
        message += ` Sign out failed: ${displayError(signOutError)}`;
      }
      showGate("phone", message);
      status.classList.add("error");
    }
  });
})();
