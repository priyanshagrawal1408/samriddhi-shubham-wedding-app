# Samriddhi & Shubham — The Wedding Edit

A responsive guest-experience web app prototype for Samriddhi Agrawal and Shubham Gupta's wedding in Gwalior on December 10–11, 2026. It runs in a browser with no package installation.

## Run the wedding app

Open `index.html` in a browser, or start a local server from this folder:

```powershell
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Guest features

- Confirmed itinerary: Haldi, December 10 at 10:00 AM; Sangeet, December 10 at 7:00 PM; Mayra, December 11 at 8:00 AM; Wedding, December 11 at 8:00 PM (all IST).
- Event details, dress codes, Google Maps links, and 1-hour, 30-minute, and 15-minute reminders for confirmed events.
- Other ceremony dates and times remain marked “to be announced”; their location is Satyam Residence Tower, Block B, Flat No. 404, Gwalior, with a Google Maps search link in the event details.
- Arrival check-in with browser geolocation geofencing and a selfie selection.
- Camera-roll photo capture, preview, and local download.
- Planned phone OTP sign-in with shared role credentials and a server-enforced bride, groom, or organizer role fixed to each approved phone number. Sign-in remains disabled in the deployed preview until the backend is live.
- Planned Firestore family chat and same-family/organizer direct messages. There is no Everyone chat or cross-family chat; organizers can review messages for moderation, as disclosed on the sign-in screen.
- Couple story, organiser-editable quiz and story, mini Ludo and Snakes & Ladders, and a photo mission with a joy-points leaderboard.
- Organizer tools for family announcements and personal or group call previews.

## Prototype boundaries

The registered Firebase Web app's public configuration is already stored in `firebase-config.js`. Phone Authentication is enabled for India, and the Vercel domain is authorized. The Firestore database exists in `asia-south1`, but its current production rules deny all reads and writes. Cloud Functions and private role secrets are not configured, so phone sign-in and chat are disabled; the deployed site is a clearly marked guest preview, not an active guest app. The `WEDDING_AUTH_READY` flag must remain `false` until the role secrets, Cloud Functions, and production rules are deployed and verified. Chat access is enforced by Firestore rules and server-issued role claims. Shared role usernames/passwords are hashed for server-side verification, and allowed phone numbers are stored as Firebase secrets. Organizers can read family-group and direct messages; guests are told this before login.

The story and puzzle editor, check-in, games, camera previews, and reminder settings remain front-end prototype features; most are stored only in the current browser. There is no shared cloud photo storage, actual voice/video calling, closed-app push delivery, facial identity check, or AI photo recognition. These features require additional backend services. Browser notifications and event reminders work only while the page is open.

## Configure Firebase authentication and chat

The existing Firebase project is `samriddhi-weds-shubham`; its Web app is registered and the public config is already in `firebase-config.js`. The setup completed so far is:

1. Firebase Authentication **Phone** sign-in is enabled, the SMS region policy allows India, and `samriddhi-shubham-wedding-app.vercel.app` is an authorized domain.
2. The default Cloud Firestore database is created in `asia-south1` in production mode. Its current rules deny all access; do not loosen them until the role-aware backend is ready. Phone Auth sends numbers to Google for verification and abuse prevention; disclose this to guests as required by your privacy notice.
3. If the Web app is re-registered, replace the config in `firebase-config.js` with the new public config from Firebase Console:

   ```js
   window.WEDDING_FIREBASE_CONFIG = {
     apiKey: "YOUR_WEB_API_KEY",
     authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
     projectId: "YOUR_PROJECT_ID",
     storageBucket: "YOUR_PROJECT_ID.firebasestorage.app",
     messagingSenderId: "YOUR_SENDER_ID",
     appId: "YOUR_WEB_APP_ID"
   };
   ```

   This browser config is public; never put passwords, role phone lists, or server secrets in it.
4. Install Firebase CLI, sign in, and select your project from the repository root:

   ```powershell
   npm install --global firebase-tools
   firebase login
   firebase use --add
   cd functions
   npm install
   cd ..
   ```

5. Create a private E.164 phone-to-role map and enter it only when prompted by Firebase Secret Manager. Each invited phone number maps to exactly one `bride`, `groom`, or `organizer` role:

   ```powershell
   firebase functions:secrets:set WEDDING_PHONE_ROLES
   ```

   Example shape (replace the placeholders; do not commit real phone numbers):

   ```json
   {"+91XXXXXXXXXX":"bride","+91YYYYYYYYYY":"groom","+91ZZZZZZZZZZ":"organizer"}
   ```

6. Generate scrypt password hashes in an interactive terminal. The script masks passwords and prints only the resulting credential hashes; keep the output private:

   ```powershell
   node functions/create-role-credentials.js
   firebase functions:secrets:set WEDDING_ROLE_CREDENTIALS
   ```

   Paste the generated JSON into the Firebase CLI prompt. Choose a different username and a strong 12+ character password for each role.
7. Generate and store the private key used to hash phone numbers:

   ```powershell
   node -p "require('crypto').randomBytes(32).toString('hex')"
   firebase functions:secrets:set WEDDING_PHONE_HASH_KEY
   ```

   Paste the generated value at the Firebase CLI prompt. Never add it to source control.
8. Deploy the rules and callable functions:

   ```powershell
   firebase deploy --only firestore:rules,functions
   ```

9. After the rules and functions are successfully deployed and verified, set `window.WEDDING_AUTH_READY = true` in `firebase-config.js`, then commit and push the change to `main` to enable sign-in. Do not push any phone-role map, shared passwords, or hash key.

The phone-role map is authoritative on first sign-in and the assigned role is stored against a keyed hash of the verified phone number. A phone cannot select another role by changing the shared credentials later. Cloud Functions deployment may require a billing-enabled Firebase plan. Billing is currently disabled; do not enable it without explicit approval.

## Original Python expense tracker

The original terminal expense tracker is still available:

```powershell
python expense_tracker.py
```
