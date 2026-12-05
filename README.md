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
- Group chats for all guests, the bride's side, the groom's side, and the college crew.
- Couple story, organiser-editable quiz and story, mini Ludo and Snakes & Ladders, and a photo mission with a joy-points leaderboard.
- Organiser demo view for guest announcements and personal or group call previews.

## Prototype boundaries

This is a front-end prototype. Browser storage is local to the current device; camera-roll photos and story media previews last only for the open tab. It does not provide accounts, shared cloud photo storage, real-time cross-device chat, server-verified organiser permissions, actual video/voice calling, push delivery while the app is closed, facial identity checks, or AI photo recognition. Those features need a secure backend and the relevant services; the UI calls out these boundaries where applicable. Reminder notifications work while this page is open, and browser notification permission is optional.

## Original Python expense tracker

The original terminal expense tracker is still available:

```powershell
python expense_tracker.py
```
