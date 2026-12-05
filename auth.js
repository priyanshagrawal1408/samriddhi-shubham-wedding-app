"use strict";

(() => {
  const gate = document.querySelector("#auth-gate");
  const appShell = document.querySelector("#app-shell");
  const credentialsForm = document.querySelector("#role-credentials-form");
  const status = document.querySelector("#auth-status");
  const previewButton = document.querySelector("#preview-button");
  const accounts = {
    BF10067: {
      role: "bride",
      email: "bride-family@samriddhi-weds-shubham.firebaseapp.com",
      label: "Bride's Family"
    },
    GF20032: {
      role: "groom",
      email: "groom-family@samriddhi-weds-shubham.firebaseapp.com",
      label: "Groom's Family"
    },
    ORG40023: {
      role: "organizer",
      email: "organizer@samriddhi-weds-shubham.firebaseapp.com",
      label: "Organizer"
    }
  };
  const accountsByEmail = new Map(
    Object.values(accounts).map(account => [account.email, account])
  );
  let currentRole = null;
  let currentDisplayName = null;
  let suppressAuthChange = false;

  function setStatus(message, isError = false) {
    status.textContent = message;
    status.classList.toggle("error", isError);
  }

  function showGate(message, isError = false) {
    gate.hidden = false;
    appShell.hidden = true;
    setStatus(message, isError);
  }

  function displayError(error) {
    const messages = {
      "auth/invalid-login-credentials": "The username or password isn't correct.",
      "auth/invalid-credential": "The username or password isn't correct.",
      "auth/user-not-found": "The username or password isn't correct.",
      "auth/wrong-password": "The username or password isn't correct.",
      "auth/too-many-requests": "Too many sign-in attempts. Please wait and try again.",
      "auth/network-request-failed": "Couldn't connect to the sign-in service. Check your connection and try again."
    };
    return messages[error.code] || "Sign-in failed. Check your details and try again.";
  }

  function activateSession(account) {
    currentRole = account.role;
    currentDisplayName = account.label;
    gate.hidden = true;
    appShell.hidden = false;
    document.dispatchEvent(new CustomEvent("wedding-authenticated", {
      detail: { role: currentRole, displayName: currentDisplayName }
    }));
  }

  function roleForUser(user) {
    return user && accountsByEmail.get(user.email);
  }

  if (window.WEDDING_AUTH_READY !== true) {
    credentialsForm.hidden = true;
    previewButton.hidden = false;
    setStatus("Category sign-in and family chat are not active yet. You can explore the guest preview.");
    previewButton.addEventListener("click", () => {
      window.WeddingAuth = {
        role: null,
        displayName: "Preview guest",
        user: null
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
    credentialsForm.hidden = true;
    setStatus("The sign-in service couldn't load. Check your connection and reload the page.", true);
    return;
  }
  if (!firebaseConfig || !firebaseConfig.apiKey || !firebaseConfig.authDomain
    || !firebaseConfig.projectId || !firebaseConfig.appId) {
    credentialsForm.hidden = true;
    setStatus("Firebase setup is incomplete. Ask the organizers to check the project setup.", true);
    return;
  }

  const app = window.firebase.initializeApp(firebaseConfig);
  const auth = app.auth();
  const db = app.firestore();
  const persistenceReady = auth.setPersistence(window.firebase.auth.Auth.Persistence.LOCAL);
  window.WeddingAuth = {
    auth,
    db,
    get role() { return currentRole; },
    get displayName() { return currentDisplayName; },
    get user() { return auth.currentUser; },
    signOut() { return auth.signOut(); }
  };

  persistenceReady.catch(error => {
    setStatus(displayError(error), true);
  });

  credentialsForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = credentialsForm.querySelector("button");
    const formData = new FormData(credentialsForm);
    const username = String(formData.get("username") || "").trim().toUpperCase();
    const password = String(formData.get("password") || "");
    const account = accounts[username];

    if (!account) {
      setStatus("The username or password isn't correct.", true);
      return;
    }

    button.disabled = true;
    suppressAuthChange = true;
    setStatus("Signing you in…");
    try {
      await persistenceReady;
      await auth.signInWithEmailAndPassword(account.email, password);
      activateSession(account);
      credentialsForm.reset();
    } catch (error) {
      setStatus(displayError(error), true);
    } finally {
      suppressAuthChange = false;
      button.disabled = false;
    }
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
      showGate("Sign in with the username and password for your category.");
      return;
    }

    const account = roleForUser(user);
    if (!account) {
      suppressAuthChange = true;
      await auth.signOut();
      suppressAuthChange = false;
      showGate("This account isn't authorized for the wedding site.", true);
      return;
    }
    activateSession(account);
  });
})();
