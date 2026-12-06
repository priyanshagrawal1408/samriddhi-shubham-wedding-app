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
- Username/password sign-in with separate shared accounts for the bride's family, groom's family, friends, and organizers.
- Firestore family group chats: each family can access its own group, and organizers can access both. Messages show the account category, not an individual guest name. Direct messages are not available with shared category accounts.
- Friends can use the guest features and games, see only the December 10–11 itinerary in the website interface, and chat in a separate Friends group. Family chats remain private to their respective categories; organizers can access all groups.
- Couple story, organiser-editable quiz and story, mini Ludo and Snakes & Ladders, and a photo mission with a joy-points leaderboard.
- Organizer tools for family announcements and personal or group call previews.

## Prototype boundaries

The registered Firebase Web app's public configuration is already stored in `firebase-config.js`. The website is hosted on Vercel; it is already a web app. Phone OTP and Cloud Functions are not used in the free-tier login design. Firebase Authentication email/password accounts and Firestore are used on the Spark plan, subject to Firebase and Vercel free-tier limits. Email/password sign-in is enabled, phone sign-in is disabled, all three category accounts are provisioned, and the role-restricted Firestore rules are published. Shared credentials identify only the category, not individual guests; messages use the category label.

The story and puzzle editor, check-in, games, camera previews, and reminder settings remain front-end prototype features; most are stored only in the current browser. There is no shared cloud photo storage, actual voice/video calling, closed-app push delivery, facial identity check, or AI photo recognition. These features require additional backend services. Browser notifications and event reminders work only while the page is open.

## Free-tier category sign-in and chat

The existing Firebase project is `samriddhi-weds-shubham`; its Web app and Firestore database in `asia-south1` already exist. The app uses Firebase email/password sign-in and Firestore, so it does not need Firebase Cloud Functions or SMS-based phone sign-in. Usage remains subject to Firebase Spark and Vercel Hobby quotas. The initial Firebase setup is already complete:

1. Firebase Authentication **Email/Password** is enabled; **Phone** sign-in is disabled.
2. These four Firebase users have been provisioned. Their passwords are stored only in a local Windows DPAPI-protected file and are never committed. The email aliases are login identifiers only, not mailboxes:

   | Category username | Firebase account email | Chat label |
   | --- | --- | --- |
   | `BF10067` | `bride-family@samriddhi-weds-shubham.firebaseapp.com` | Bride's Family |
   | `GF20032` | `groom-family@samriddhi-weds-shubham.firebaseapp.com` | Groom's Family |
   | `ORG40023` | `organizer@samriddhi-weds-shubham.firebaseapp.com` | Organizer |
   | `FR30043` | `friends@samriddhi-weds-shubham.firebaseapp.com` | Friends |

   Do not create other wedding users. Anyone with a category's shared password can sign in as that category; anyone with the organizer password has organizer access. Password resets must be performed by an administrator in Firebase Console, followed by updating the local DPAPI file if credentials are rotated.
3. Firestore rules from `firestore.rules` define chat access by group: Bride's Family can use only the bride group; Groom's Family can use only the groom group; Friends can use only the Friends group; Organizer can use all three. Other accounts and collections are denied.
4. `window.WEDDING_AUTH_READY` in `firebase-config.js` is enabled only after provisioning these accounts and rules.
5. Friends see only the confirmed December 10–11 events in the website UI; the shared static site is not a confidential data store, so do not add private event details to its client-side files. Never put passwords in `firebase-config.js`, source control, or Vercel client-side environment variables.

The registered Web app config is public. If that Web app is re-registered, replace it in `firebase-config.js` with the public config from Firebase Console:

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

   This browser config is public; never put passwords or other secrets in it.

Phone OTP is not part of this free-tier setup: Firebase lists phone sign-in as unavailable on Spark and bills SMS on Blaze. The app uses category username/password accounts instead. No Firebase billing upgrade or Cloud Functions deployment is needed for this design.

## Original Python expense tracker

The original terminal expense tracker is still available:

```powershell
python expense_tracker.py
```
