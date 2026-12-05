const venues = {
  resort: {
    name: "The Empire Resort",
    address: "The Empire Resort, Jhansi Road, near Turari, Gwalior, Madhya Pradesh 474001",
    maps: "https://www.google.com/maps/search/?api=1&query=26.1286138%2C78.2049134"
  },
  residence: {
    name: "Satyam Residence Tower",
    address: "Block B, Flat No. 404, Satyam Residence Tower, New Collectorate Road, above Alkapuri, Madhuwan Enclave, Awadhpuri, Gwalior, Madhya Pradesh 474001",
    maps: "https://www.google.com/maps/search/?api=1&query=Satyam+Residence+Tower%2C+Block+B%2C+Flat+No.+404%2C+New+Collectorate+Road%2C+above+Alkapuri%2C+Madhuwan+Enclave%2C+Awadhpuri%2C+Gwalior%2C+Madhya+Pradesh+474001"
  }
};
const events = [
  { day: "10", time: "10:00", title: "Haldi", icon: "☼", venue: "resort", note: "A sunshine-filled haldi for Samriddhi & Shubham.", dressCode: "White, off-white, ivory, yellow, or orange — colours of sunshine — for everyone.", tag: "Colours of sunshine" },
  { day: "10", time: "19:00", title: "Sangeet", icon: "♫", venue: "resort", note: "An evening of music, dancing, and celebration.", dressCode: "Men: black Jodhpuri. Guests: festive attire.", tag: "Time to dance" },
  { day: "11", time: "08:00", title: "Mayra", icon: "✿", venue: "resort", note: "Join the family for the Mayra ceremony.", dressCode: "To be announced.", tag: "Family tradition" },
  { day: "11", time: "20:00", title: "Wedding", icon: "✧", venue: "resort", note: "Celebrate Samriddhi & Shubham as they begin their life together.", dressCode: "Men: white, off-white, or ivory Jodhpuri. Guests: festive attire.", tag: "The big moment" },
  { day: "tba", time: null, title: "Ganesh Pujan", icon: "ॐ", venue: "residence", note: "Details for this ceremony are coming soon.", dressCode: "To be announced.", tag: "Details to come" },
  { day: "tba", time: null, title: "Lagoon", icon: "♧", venue: "residence", note: "Details for this ceremony are coming soon.", dressCode: "To be announced.", tag: "Details to come" },
  { day: "tba", time: null, title: "Mehndi", icon: "❋", venue: "residence", note: "Details for this ceremony are coming soon.", dressCode: "To be announced.", tag: "Details to come" },
  { day: "tba", time: null, title: "Varmaala", icon: "❀", venue: "residence", note: "Details for this ceremony are coming soon.", dressCode: "To be announced.", tag: "Details to come" },
  { day: "tba", time: null, title: "After Party", icon: "☾", venue: "residence", note: "Details for this celebration are coming soon.", dressCode: "To be announced.", tag: "Details to come" },
  { day: "tba", time: null, title: "Phere", icon: "✧", venue: "residence", note: "Details for this ceremony are coming soon.", dressCode: "To be announced.", tag: "Details to come" },
  { day: "tba", time: null, title: "Vidaai", icon: "♡", venue: "residence", note: "Details for this ceremony are coming soon.", dressCode: "To be announced.", tag: "Details to come" }
];
let currentDay = "10";
let isOrganiser = false;
let joyPoints = Math.max(120, Number(localStorage.getItem("weddingJoyPoints")) || 120);
let checkInDone = false;
let puzzleSolved = false;
let boardPosition = 1;
let activeLudoPlayer = 0;
const ludoProgress = [0, 0, 0, 0];
let activeChatGroup = null;
let activeThreadId = null;
let activeChatUnsubscribe = null;
let activeChatTitle = "";
const ludoPlayers = ["Guest 1", "Guest 2", "Guest 3", "Guest 4"];
const ludoColors = ["red", "green", "yellow", "blue"];
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function toast(message, error = false) {
  const item = document.createElement("div");
  item.className = `toast${error ? " error" : ""}`;
  item.textContent = message;
  $("#toast-region").append(item);
  window.setTimeout(() => item.remove(), 3600);
}

function awardPoints(amount) {
  joyPoints += amount;
  localStorage.setItem("weddingJoyPoints", String(joyPoints));
  $("#score").textContent = joyPoints;
  $("#leader-score").textContent = joyPoints;
}

$("#score").textContent = joyPoints;
$("#leader-score").textContent = joyPoints;

function renderEvents() {
  const dailyEvents = events.filter(event => event.day === currentDay);
  $("#event-list").innerHTML = dailyEvents.map((event, index) => `
    <article class="event-row" data-event="${events.indexOf(event)}" tabindex="0" role="button" aria-label="Details for ${event.title}">
      <span class="event-time">${event.time ? `${event.time} <small>IST</small>` : "TBA"}</span>
      <span class="event-info"><span class="event-icon">${event.icon}</span><span><span class="event-title">${event.title}</span><span class="event-description">${event.note}</span></span></span>
      <span class="event-tag ${event.time && index === 0 ? "soon" : ""}">${event.tag}</span>
      <span class="event-place"><span>⌖</span>${venues[event.venue].name}</span>
    </article>`).join("");
  $$(".event-row").forEach(row => {
    row.addEventListener("click", () => showEvent(events[Number(row.dataset.event)]));
    row.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); showEvent(events[Number(row.dataset.event)]); } });
  });
}

function openDialog(kicker, content) {
  $("#dialog-kicker").textContent = kicker;
  $("#dialog-body").innerHTML = content;
  $("#app-dialog").showModal();
}

function showEvent(event) {
  const venue = venues[event.venue];
  const eventDate = event.day === "10" ? "Thursday, December 10, 2026" : event.day === "11" ? "Friday, December 11, 2026" : "Date and time to be announced";
  const savedReminders = JSON.parse(localStorage.getItem("weddingReminders") || "{}")[event.title] || ["60", "30", "15"];
  const reminders = event.time ? [60, 30, 15].map(minutes => `<label><input type="checkbox" class="reminder-check" value="${minutes}" ${savedReminders.includes(String(minutes)) ? "checked" : ""}> ${minutes === 60 ? "1 hour" : `${minutes} minutes`} before</label>`).join("") : "";
  const reminderSection = event.time
    ? `<p class="dialog-copy">Get a reminder before the ceremony starts:</p><div class="dialog-form">${reminders}<button class="solid-button dialog-action" id="save-reminder">Save my reminders <span>→</span></button></div>`
    : `<p class="authority-note">We'll add event reminders when the family confirms the date and time.</p>`;
  const mapLink = venue.maps ? `<br><a class="map-link" href="${venue.maps}" target="_blank" rel="noopener noreferrer">Open in Google Maps ↗</a>` : "";
  openDialog("SAVE THE MOMENT", `<h2 class="dialog-title">${event.icon} ${event.title}</h2><p class="dialog-copy">${event.note}</p><div class="dialog-meta"><span>◷ &nbsp;<b>${event.time ? `${event.time} IST · ${eventDate}` : eventDate}</b></span><span>⌖ &nbsp;<b>${venue.name}</b><br>${venue.address}${mapLink}</span><span>✧ &nbsp;<b>Dress code:</b> ${event.dressCode}</span></div>${reminderSection}`);
  if (!event.time) return;
  $("#save-reminder").addEventListener("click", () => {
    const selected = $$(".reminder-check:checked").map(input => input.value);
    if (!selected.length) return toast("Pick at least one reminder time.", true);
    const saved = JSON.parse(localStorage.getItem("weddingReminders") || "{}");
    saved[event.title] = selected;
    localStorage.setItem("weddingReminders", JSON.stringify(saved));
    $("#app-dialog").close();
    toast(`Lovely — ${event.title} reminders are saved on this device.`);
  });
}

$$(".day-tab").forEach(tab => tab.addEventListener("click", () => {
  currentDay = tab.dataset.day;
  $$(".day-tab").forEach(item => item.classList.toggle("active", item === tab));
  renderEvents();
}));
renderEvents();

function updateCountdown() {
  const start = new Date("2026-12-10T10:00:00+05:30").getTime();
  const remaining = Math.max(0, start - Date.now());
  const days = Math.floor(remaining / 86400000);
  const hours = Math.floor((remaining % 86400000) / 3600000);
  const minutes = Math.floor((remaining % 3600000) / 60000);
  $("#countdown").innerHTML = `<div><b>${String(days).padStart(3, "0")}</b><small>DAYS</small></div><i>:</i><div><b>${String(hours).padStart(2, "0")}</b><small>HRS</small></div><i>:</i><div><b>${String(minutes).padStart(2, "0")}</b><small>MIN</small></div>`;
}
updateCountdown();
window.setInterval(updateCountdown, 60000);

$("#full-schedule").addEventListener("click", () => {
  openDialog("YOUR WEDDING ITINERARY", `<h2 class="dialog-title">Every little moment</h2><div class="dialog-meta">${events.map(event => `<span><b>${event.day === "tba" ? "Date & time TBA" : `Dec ${event.day} · ${event.time} IST`}</b> &nbsp; ${event.title} · ${venues[event.venue].name}</span>`).join("")}</div><p class="dialog-copy">Tap any celebration in the itinerary to see its dress code, address, map, and reminders where times are confirmed.</p>`);
});

$("#dialog-close").addEventListener("click", () => $("#app-dialog").close());
$("#app-dialog").addEventListener("click", event => { if (event.target === $("#app-dialog")) $("#app-dialog").close(); });

document.addEventListener("wedding-authenticated", event => {
  const { role, displayName } = event.detail;
  isOrganiser = role === "organizer";
  document.body.classList.toggle("is-organiser", isOrganiser);
  $("#session-badge").innerHTML = `✧ <span>${role === "organizer" ? "Organizer" : role === "bride" ? "Bride's family" : "Groom's family"}</span>`;
  $("#profile-button").querySelector("strong").textContent = displayName;
  $("#profile-button").querySelector("small").textContent = `${role === "organizer" ? "Organizer" : "Verified family member"} · Phone verified`;
  configureChatNavigation(role);
});

$("#announcement-button").addEventListener("click", () => {
  if (!isOrganiser) return toast("Organiser access is required to send announcements.", true);
  openDialog("A NOTE TO YOUR GUESTS", `<h2 class="dialog-title">Send a little update</h2><p class="dialog-copy">Announcements are posted to a family chat. Guests are informed that organizers can review chat messages.</p><form class="dialog-form" id="announcement-form"><label>Send to<select name="audience"><option value="bride">Bride's family</option><option value="groom">Groom's family</option><option value="both">Both families</option></select></label><label>Your update<textarea name="message" maxlength="1000" required placeholder="e.g. The sangeet starts in 30 minutes — see you at The Empire Resort!"></textarea></label><button class="solid-button" type="submit">Send announcement <span>→</span></button></form><p class="authority-note">Organizers can review all family-group messages for moderation.</p>`);
  $("#announcement-form").addEventListener("submit", event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const message = String(form.get("message") || "").trim();
    const audience = String(form.get("audience") || "bride");
    if (!message) return toast("Write a message before sending.", true);
    const channels = audience === "both" ? ["bride", "groom"] : [audience];
    Promise.all(channels.map(channel => sendToGroup(channel, message)))
      .then(() => {
        $("#app-dialog").close();
        toast(`Announcement sent to ${audience === "both" ? "both families" : `${audience}'s family`}.`);
      })
      .catch(error => toast(`The announcement couldn't be sent: ${error.message}`, true));
  });
});

function getPuzzle() {
  try {
    const saved = JSON.parse(localStorage.getItem("weddingPuzzle") || "null");
    return saved && Array.isArray(saved.options) && saved.options.length >= 2 ? saved : {
      question: "Which city is hosting Samriddhi & Shubham's wedding?",
      clue: "A little clue: the celebrations are in Madhya Pradesh.",
      options: ["Gwalior", "Jaipur", "Udaipur"],
      answer: "Gwalior"
    };
  } catch {
    return { question: "Which city is hosting Samriddhi & Shubham's wedding?", clue: "A little clue: the celebrations are in Madhya Pradesh.", options: ["Gwalior", "Jaipur", "Udaipur"], answer: "Gwalior" };
  }
}

function renderPuzzle() {
  const puzzle = getPuzzle();
  $("#puzzle-question").textContent = puzzle.question;
  $("#puzzle-clue").textContent = puzzle.clue;
  $("#answer-options").innerHTML = puzzle.options.map(option => `<button class="answer-option" data-answer="${escapeHTML(option)}">${escapeHTML(option)}</button>`).join("");
  $("#puzzle-feedback").textContent = "";
  puzzleSolved = localStorage.getItem("weddingPuzzleSolved") === puzzle.question;
  if (puzzleSolved) $("#puzzle-feedback").textContent = "You've already solved this little love story ♡";
  $$(".answer-option").forEach(button => button.addEventListener("click", () => {
    if (puzzleSolved) return toast("You already solved this little love story!");
    const right = button.dataset.answer === puzzle.answer;
    $$(".answer-option").forEach(option => { option.disabled = true; option.classList.toggle("selected", option === button); });
    $("#puzzle-feedback").textContent = right ? "You got it! +20 joy points ♡" : "Not quite — lovely guess. +5 for playing ♡";
    awardPoints(right ? 20 : 5);
    puzzleSolved = true;
    localStorage.setItem("weddingPuzzleSolved", puzzle.question);
  }));
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}
renderPuzzle();

$("#edit-puzzle-button").addEventListener("click", () => {
  if (!isOrganiser) return toast("Organiser access is required to edit this puzzle.", true);
  const puzzle = getPuzzle();
  openDialog("ORGANISER · LOVE STORY QUIZ", `<h2 class="dialog-title">Make a little riddle</h2><form class="dialog-form" id="puzzle-form"><label>Question<input name="question" maxlength="90" value="${escapeHTML(puzzle.question)}" required></label><label>Clue<input name="clue" maxlength="130" value="${escapeHTML(puzzle.clue)}" required></label><label>Answer options, separated by commas<input name="options" maxlength="150" value="${escapeHTML(puzzle.options.join(", "))}" required></label><label>Correct answer<select name="answer">${puzzle.options.map(option => `<option ${option === puzzle.answer ? "selected" : ""}>${escapeHTML(option)}</option>`).join("")}</select></label><button class="solid-button" type="submit">Save this puzzle <span>→</span></button></form><p class="authority-note">Puzzle settings are stored only in this browser in this demo. Production changes need organiser authentication and shared storage.</p>`);
  const optionsInput = $('#puzzle-form [name="options"]');
  const answerSelect = $('#puzzle-form [name="answer"]');
  optionsInput.addEventListener("input", () => {
    const values = [...new Set(optionsInput.value.split(",").map(value => value.trim()).filter(Boolean))];
    const previous = answerSelect.value;
    answerSelect.innerHTML = values.map(value => `<option ${value === previous ? "selected" : ""}>${escapeHTML(value)}</option>`).join("");
  });
  $("#puzzle-form").addEventListener("submit", event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const options = [...new Set(String(form.get("options")).split(",").map(value => value.trim()).filter(Boolean))];
    const answer = String(form.get("answer") || "").trim();
    if (options.length < 2 || !options.includes(answer)) return toast("Add at least two unique options and choose the correct answer.", true);
    const updated = { question: String(form.get("question")).trim(), clue: String(form.get("clue")).trim(), options, answer };
    localStorage.setItem("weddingPuzzle", JSON.stringify(updated));
    $("#app-dialog").close();
    renderPuzzle();
    toast("The guest quiz has been updated.");
  });
});

$("#edit-story-button").addEventListener("click", () => {
  if (!isOrganiser) return toast("Only the couple's organisers can update their story.", true);
  const savedNote = localStorage.getItem("weddingStoryNote") || $("#story-note").textContent;
  openDialog("ORGANISER · THE COUPLE'S STORY", `<h2 class="dialog-title">Add a chapter</h2><p class="dialog-copy">Guests can read this story, but only organisers can update it in this demo.</p><form class="dialog-form" id="story-form"><label>A note from the couple<textarea name="story" maxlength="700" required>${escapeHTML(savedNote)}</textarea></label><label>Add photos or videos<input name="media" type="file" accept="image/*,video/*" multiple></label><button class="solid-button" type="submit">Share their story <span>→</span></button></form><p class="authority-note">Story text is saved on this device. Media previews are temporary; shared albums need secure cloud storage and couple-only permissions.</p>`);
  $("#story-form").addEventListener("submit", event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const note = String(form.get("story") || "").trim();
    const files = [...$("#story-form [name='media']").files];
    if (!note) return toast("Add a little note before sharing.", true);
    if (files.some(file => !file.type.startsWith("image/") && !file.type.startsWith("video/"))) return toast("Please choose image or video files only.", true);
    if (files.some(file => file.size > 10 * 1024 * 1024)) return toast("Each story photo or video must be smaller than 10 MB.", true);
    $("#story-note").textContent = note;
    localStorage.setItem("weddingStoryNote", note);
    files.forEach(file => {
      const card = document.createElement("div");
      card.className = "story-media";
      const preview = document.createElement(file.type.startsWith("video/") ? "video" : "img");
      preview.src = URL.createObjectURL(file);
      preview.setAttribute("aria-label", file.name);
      if (preview instanceof HTMLVideoElement) preview.controls = true;
      else preview.alt = "A photo shared by the couple";
      const caption = document.createElement("span");
      caption.textContent = file.name;
      card.append(preview, caption);
      $("#story-gallery").append(card);
    });
    $("#app-dialog").close();
    toast(files.length ? `Their story is updated with ${files.length} new ${files.length === 1 ? "memory" : "memories"}.` : "Their note is updated for guests.");
  });
});
if (localStorage.getItem("weddingStoryNote")) $("#story-note").textContent = localStorage.getItem("weddingStoryNote");

$("#notification-button").addEventListener("click", () => {
  const updates = JSON.parse(localStorage.getItem("weddingAnnouncements") || "[]").slice(-3).reverse();
  const updateContent = updates.map(update => `<span><b>${escapeHTML(update.audience)} · ${new Date(update.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</b> ${escapeHTML(update.message)}</span>`).join("");
  openDialog("A NOTE FROM YOUR WEDDING CREW", `<h2 class="dialog-title">Little updates, as they happen.</h2><div class="dialog-meta">${updateContent || "<span><b>Welcome to Gwalior!</b> Check in when you've arrived so the family knows you're here.</span>"}<span><b>Reminder settings</b> Open any confirmed event to save 1-hour, 30-minute, or 15-minute reminders on this device.</span></div><div class="dialog-form"><button class="solid-button" id="enable-notifications">Enable browser notifications <span>→</span></button></div><p class="dialog-copy">Reminders are checked while this page is open. Browser notifications require your permission; reliable closed-app push needs a notification service.</p>`);
  $("#enable-notifications").addEventListener("click", async () => {
    if (!("Notification" in window)) return toast("Browser notifications aren't available in this browser.", true);
    try {
      const permission = await Notification.requestPermission();
      toast(permission === "granted" ? "Browser notifications are enabled for event reminders." : "Notifications are off. You can still see reminders while browsing.", permission !== "granted");
    } catch {
      toast("We couldn't enable browser notifications in this browser.", true);
    }
  });
});

const notifiedReminders = new Set(JSON.parse(localStorage.getItem("weddingNotifiedReminders") || "[]"));
function checkEventReminders() {
  const preferences = JSON.parse(localStorage.getItem("weddingReminders") || "{}");
  const now = Date.now();
  events.forEach(event => {
    if (!event.time || event.day === "tba") return;
    const scheduled = new Date(`2026-12-${event.day}T${event.time}:00+05:30`).getTime();
    (preferences[event.title] || []).forEach(minutes => {
      const key = `${event.title}:${minutes}`;
      const firesAt = scheduled - Number(minutes) * 60000;
      if (!notifiedReminders.has(key) && now >= firesAt && now < firesAt + 60000) {
        notifiedReminders.add(key);
        localStorage.setItem("weddingNotifiedReminders", JSON.stringify([...notifiedReminders]));
        const message = `${event.title} starts in ${minutes === "60" ? "1 hour" : `${minutes} minutes`} at ${venues[event.venue].name}.`;
        if ("Notification" in window && Notification.permission === "granted") new Notification(`Samriddhi & Shubham · ${event.title}`, { body: message, tag: key });
        else toast(message);
      }
    });
  });
}
window.setInterval(checkEventReminders, 30000);

$("#checkin-button").addEventListener("click", () => {
  if (checkInDone) return toast("You're already checked in — the family knows you're here!");
  openDialog("LET THE FAMILY KNOW", `<h2 class="dialog-title">Here in Gwalior? ♡</h2><p class="dialog-copy">A quick check-in lets your hosts know you made it. Allow location and add a live selfie to confirm you're at The Empire Resort.</p><div class="dialog-meta"><span>✓ &nbsp; Your guest profile: <b>Wedding guest</b></span><span>⌖ &nbsp; Location check: <b id="location-status">Not checked yet</b></span><span>◎ &nbsp; Live selfie: <b id="selfie-status">Required for this demo check-in</b></span></div><div class="dialog-form"><label>Take an arrival selfie<input id="checkin-selfie" type="file" accept="image/*" capture="user" required></label><button class="solid-button dialog-action" id="verify-arrival">Verify & check in <span>→</span></button><p class="dialog-copy">Demo checks proximity to The Empire Resort and that a selfie was provided; it does not perform face matching or identity verification. Production needs a secure identity service.</p></div>`);
  let arrivedPhoto = false;
  $("#checkin-selfie").addEventListener("change", event => {
    arrivedPhoto = !!event.target.files?.[0];
    $("#selfie-status").textContent = arrivedPhoto ? "Selfie attached ✓" : "Required for this demo check-in";
  });
  $("#verify-arrival").addEventListener("click", async () => {
    const button = $("#verify-arrival");
    button.disabled = true;
    button.textContent = "Checking your arrival…";
    let locationConfirmed = false;
    if ("geolocation" in navigator) {
      try {
        const position = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000, maximumAge: 60000 }));
        const venueLat = 26.1286138;
        const venueLon = 78.2049134;
        const radians = degrees => degrees * Math.PI / 180;
        const latitudeDelta = radians(position.coords.latitude - venueLat);
        const longitudeDelta = radians(position.coords.longitude - venueLon);
        const distance = 6371000 * 2 * Math.asin(Math.sqrt(Math.sin(latitudeDelta / 2) ** 2 + Math.cos(radians(venueLat)) * Math.cos(radians(position.coords.latitude)) * Math.sin(longitudeDelta / 2) ** 2));
        locationConfirmed = Number.isFinite(distance) && distance <= 2500;
        $("#location-status").textContent = locationConfirmed ? "At The Empire Resort ✓" : "Outside the venue area";
      } catch {
        $("#location-status").textContent = "Location permission not given";
      }
    } else {
      $("#location-status").textContent = "Location unavailable in this browser";
    }
    if (!locationConfirmed || !arrivedPhoto) {
      button.disabled = false;
      button.innerHTML = "Verify & check in <span>→</span>";
      toast("Check in at the venue with location enabled and an arrival selfie.", true);
      return;
    }
    checkInDone = true;
    localStorage.setItem("weddingCheckIn", "confirmed");
    $("#app-dialog").close();
    $("#checkin-button").textContent = "You're checked in ✓";
    $("#checkin-button").disabled = true;
    $("#arrival-status").textContent = "Your family knows you've arrived. Welcome!";
    toast("Arrival confirmed! Your family has been notified. Welcome to Gwalior!");
  });
});
if (localStorage.getItem("weddingCheckIn") === "confirmed") {
  checkInDone = true;
  $("#checkin-button").textContent = "You're checked in ✓";
  $("#checkin-button").disabled = true;
  $("#arrival-status").textContent = "Your family knows you've arrived. Welcome!";
}

$("#camera-button").addEventListener("click", () => $("#camera-input").click());
$("#camera-input").addEventListener("change", event => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) return toast("Please choose an image for the camera roll.", true);
  const url = URL.createObjectURL(file);
  const item = document.createElement("a");
  item.href = url;
  item.download = `wedding-moment-${Date.now()}.${file.name.split(".").pop() || "jpg"}`;
  item.textContent = `Your new moment · ${file.name} — download`;
  const image = document.createElement("img");
  image.src = url;
  image.alt = "Your wedding memory";
  image.style.cssText = "width:76px;height:76px;object-fit:cover;border-radius:4px";
  item.prepend(image);
  item.style.cssText = "display:flex;align-items:center;gap:8px;margin-right:8px";
  $("#uploaded-photos").append(item);
  toast("Your photo is in your camera roll! Tap it any time to download.");
  event.target.value = "";
});
$("#download-photos").addEventListener("click", () => {
  const photos = $$("#uploaded-photos a");
  if (!photos.length) return toast("Your camera roll is ready — take a photo to save your first memory.");
  photos.forEach(photo => photo.click());
});

$("#mission-button").addEventListener("click", () => $("#mission-input").click());
$("#mission-input").addEventListener("change", event => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) return toast("Please take a selfie to submit your mission.", true);
  const missionObject = $("#mission-object").textContent;
  const target = missionNames[missionObject];
  openDialog("MISSION SNAP RECEIVED", `<h2 class="dialog-title">Mission selfie received ${missionObject}</h2><p class="dialog-copy">Your selfie is ready for the wedding crew. This demo can't run a real AI image check; connect an image-verification service to confirm the object and award points automatically.</p><div class="dialog-meta"><span>Mission target: <b>Find ${target}</b></span><span>Selfie received: <b>${escapeHTML(file.name)}</b></span><span>Reward: <b>Up to 50 joy points, after a real image check</b></span></div><p class="authority-note">AI verification is a preview only — no image is uploaded or analyzed by this demo.</p>`);
  event.target.value = "";
});

function openGame(type) {
  boardPosition = 1;
  const isLudo = type === "ludo";
  if (isLudo) {
    activeLudoPlayer = 0;
    ludoProgress.fill(0);
  }
  const title = isLudo ? "Ludo, anyone?" : "Snakes & ladders";
  const copy = isLudo ? "A mini Ludo race for four players. Roll a six to leave home, then race around the board. Pass the phone and take turns!" : "Roll a die and race to 36. Climb ladders, watch out for sneaky snakes!";
  const board = isLudo
    ? `<div class="ludo-board" id="ludo-board">${ludoPlayers.map((player, index) => `<div class="ludo-player ${index === 0 ? "active" : ""}" data-player="${index}"><span class="ludo-pawn ${ludoColors[index]}">●</span><span>${player}<br><small>${index === 0 ? "Your turn" : "At home"}</small></span><b data-progress="${index}">HOME</b></div>`).join("")}</div>`
    : `<div class="board" id="game-board">${Array.from({ length: 36 }, (_, i) => {
      const cell = i + 1;
      const special = [4, 9, 17, 22, 28, 33].includes(cell);
      return `<span class="board-cell ${special ? (cell === 9 || cell === 22 ? "snake" : "ladder") : ""} ${cell === boardPosition ? "player" : ""}" data-cell="${cell}">${cell}${special ? (cell === 9 || cell === 22 ? " 🐍" : " 🪜") : ""}${cell === boardPosition ? " ●" : ""}</span>`;
    }).reverse().join("")}</div>`;
  openDialog("THE FUN STUFF", `<h2 class="dialog-title">${title}</h2><p class="dialog-copy">${copy}</p>${board}<div class="dialog-form"><button class="solid-button" id="roll-dice">Roll the dice 🎲 <span>→</span></button><p class="dialog-copy" id="game-result">${isLudo ? "Guest 1's turn — bring home a six!" : "You're at square 1. Your move!"}</p></div><p class="dialog-copy">Demo game runs on this device; online rooms need shared game services.</p>`);
  $("#roll-dice").addEventListener("click", () => {
    const roll = Math.floor(Math.random() * 6) + 1;
    if (isLudo) {
      const player = activeLudoPlayer;
      const name = ludoPlayers[player];
      if (ludoProgress[player] === 0 && roll === 6) ludoProgress[player] = 1;
      else if (ludoProgress[player] > 0) ludoProgress[player] = Math.min(20, ludoProgress[player] + roll);
      const won = ludoProgress[player] === 20;
          $("#game-result").textContent = won ? `${name} wins the mini Ludo! +15 joy points ✦` : ludoProgress[player] === 0 ? `${name} rolled ${roll}. A six gets you out of home!` : `${name} rolled ${roll} and is ${ludoProgress[player]}/20 steps along.`;
      if (won) {
        awardPoints(15);
        ludoProgress.fill(0);
      }
      activeLudoPlayer = (activeLudoPlayer + 1) % ludoPlayers.length;
      $$(".ludo-player").forEach((item, index) => {
        item.classList.toggle("active", index === activeLudoPlayer);
        $("small", item).textContent = index === activeLudoPlayer ? "Your turn" : ludoProgress[index] ? `${ludoProgress[index]}/20 steps` : "At home";
        $(`[data-progress="${index}"]`, item).textContent = ludoProgress[index] ? `${ludoProgress[index]}/20` : "HOME";
      });
      if (!won) $("#game-result").textContent += ` Next up: ${ludoPlayers[activeLudoPlayer]}.`;
      return;
    }
    let next = boardPosition + roll;
    if (next > 36) next = 36 - (next - 36);
    let note = `You rolled ${roll}! You're at square ${next}.`;
    if (type === "snakes" && next === 9) { next = 3; note += " Oh no, a snake! Back to 3."; }
    if (type === "snakes" && next === 22) { next = 13; note += " A slippery snake! Back to 13."; }
    if (type === "snakes" && next === 4) { next = 14; note += " Lucky ladder! Up to 14."; }
    if (type === "snakes" && next === 17) { next = 25; note += " A ladder! Up to 25."; }
    boardPosition = next;
    if (boardPosition === 36) { note += " You made it! +15 joy points!"; awardPoints(15); }
    $$("#game-board .board-cell").forEach(cell => { cell.classList.toggle("player", Number(cell.dataset.cell) === boardPosition); cell.textContent = `${cell.dataset.cell}${cell.classList.contains("snake") ? " 🐍" : cell.classList.contains("ladder") ? " 🪜" : ""}${Number(cell.dataset.cell) === boardPosition ? " ●" : ""}`; });
    $("#game-result").textContent = note;
  });
}
$("#ludo-button").addEventListener("click", () => openGame("ludo"));
$("#snakes-button").addEventListener("click", () => openGame("snakes"));

$("#open-story").addEventListener("click", () => {
  const note = localStorage.getItem("weddingStoryNote") || $("#story-note").textContent;
  openDialog("A NOTE FROM SAMRIDDHI & SHUBHAM", `<h2 class="dialog-title">A new chapter begins</h2><p class="dialog-copy">${escapeHTML(note)}</p><p class="dialog-copy">Thank you for being part of our celebration. We can't wait to make these memories together.</p><div class="signature">With love, <span>Samriddhi & Shubham ♡</span></div>`);
});

function configureChatNavigation(role) {
  const channels = role === "organizer"
    ? [{ id: "bride", title: "Bride's family" }, { id: "groom", title: "Groom's family" }]
    : [{ id: role, title: role === "bride" ? "Bride's family" : "Groom's family" }];
  const channelButtons = channels.map(channel => `<button class="group-item" data-chat="${channel.id}"><span class="group-dot ${channel.id === "bride" ? "dot-rose" : "dot-sage"}"></span> ${channel.title}</button>`).join("");
  $("#group-list").innerHTML = channelButtons;
  $("#chat-groups").innerHTML = channels.map(channel => `<button class="chat-group" data-chat="${channel.id}">${channel.title}</button>`).join("");
  $("#chat-head-note").textContent = "Organizers can review messages for moderation.";
  $("#chat-panel").setAttribute("aria-label", "Family and organizer chat");
  activeChatGroup = role === "organizer" ? "bride" : role;
  activeThreadId = null;
  activeChatTitle = activeChatGroup === "bride" ? "Bride's family" : "Groom's family";
  $("#chat-title").textContent = activeChatTitle;
  $("#chat-panel").classList.remove("open");
  bindGroupButtons();
  refreshDirectThreads(role);
}

function bindGroupButtons() {
  $$(".group-item", $("#group-list")).forEach(button => button.addEventListener("click", () => {
    openChat(button.dataset.chat, button.textContent.trim());
  }));
  $$(".chat-group", $("#chat-groups")).forEach(button => button.addEventListener("click", () => {
    openChat(button.dataset.chat, button.textContent.trim());
  }));
}

async function refreshDirectThreads(role = WeddingAuth.role) {
  try {
    const result = await WeddingAuth.listDirectThreads();
    $$(".direct-thread-item", $("#group-list")).forEach(button => button.remove());
    const threadButtons = result.threads.map(thread =>
      `<button class="group-item direct-thread-item" data-thread="${thread.id}" data-title="${escapeHTML(thread.title)}"><span class="group-dot dot-blue"></span> ${escapeHTML(thread.title)}</button>`
    ).join("");
    $("#group-list").insertAdjacentHTML("beforeend", threadButtons);
    $$(".direct-thread-item", $("#group-list")).forEach(button => button.addEventListener("click", () => {
      openDirectChat(button.dataset.thread, button.dataset.title);
    }));
    if (role === "organizer" && result.threads.length) {
      $("#chat-head-note").textContent = "Organizer moderation view · messages are visible to organizers.";
    }
  } catch (error) {
    toast(`Chats could not be loaded: ${error.message}`, true);
  }
}

function renderChatMessages(snapshot) {
  const messages = snapshot.docs.map(document => document.data());
  $("#chat-messages").replaceChildren();
  const dateLabel = document.createElement("div");
  dateLabel.className = "chat-date";
  dateLabel.textContent = activeThreadId ? "PRIVATE FAMILY CONVERSATION" : `${activeChatTitle.toUpperCase()} · YOUR PEOPLE`;
  $("#chat-messages").append(dateLabel);
  messages.forEach(appendMessageToChat);
  $("#chat-messages").scrollTop = $("#chat-messages").scrollHeight;
}

function listenToChatMessages(reference) {
  if (activeChatUnsubscribe) activeChatUnsubscribe();
  $("#chat-messages").innerHTML = `<div class="chat-date">Loading your conversation…</div>`;
  activeChatUnsubscribe = reference.orderBy("createdAt", "asc").limitToLast(100).onSnapshot(
    renderChatMessages,
    error => {
      $("#chat-messages").innerHTML = `<div class="chat-date">This conversation is unavailable.</div>`;
      toast(`Chat access failed: ${error.message}`, true);
    }
  );
}

function openChat(channel, title) {
  if (!WeddingAuth.role) return toast("Sign in to open family chat.", true);
  activeChatGroup = channel;
  activeThreadId = null;
  activeChatTitle = title || (channel === "bride" ? "Bride's family" : channel === "groom" ? "Groom's family" : "Family chat");
  $("#chat-panel").classList.add("open");
  $("#chat-panel").setAttribute("aria-expanded", "true");
  $("#chat-title").textContent = activeChatTitle;
  $$(".chat-group", $("#chat-groups")).forEach(button => button.classList.toggle("active", button.dataset.chat === channel));
  listenToChatMessages(WeddingAuth.db.collection("chats").doc(channel).collection("messages"));
  $("#chat-input").focus();
}

function openDirectChat(threadId, title) {
  if (!WeddingAuth.role) return toast("Sign in to open family chat.", true);
  activeChatGroup = null;
  activeThreadId = threadId;
  activeChatTitle = title;
  $("#chat-panel").classList.add("open");
  $("#chat-panel").setAttribute("aria-expanded", "true");
  $("#chat-title").textContent = title;
  $$(".chat-group", $("#chat-groups")).forEach(button => button.classList.remove("active"));
  listenToChatMessages(WeddingAuth.db.collection("directThreads").doc(threadId).collection("messages"));
  $("#chat-input").focus();
}

function appendMessageToChat(message) {
  const container = document.createElement("div");
  container.className = `message${message.senderUid === WeddingAuth.user.uid ? " own-message" : ""}`;
  const body = document.createElement("div");
  const byline = document.createElement("small");
  byline.textContent = message.senderName || "Wedding guest";
  const bubble = document.createElement("p");
  bubble.textContent = message.text;
  const time = document.createElement("time");
  time.textContent = message.createdAt?.toDate
    ? message.createdAt.toDate().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : "Sending…";
  body.append(byline, bubble, time);
  if (message.senderUid !== WeddingAuth.user.uid) {
    const avatar = document.createElement("span");
    avatar.className = "mini-avatar avatar-green";
    avatar.textContent = (message.senderName || "G").split(" ").map(part => part[0]).join("").slice(0, 2).toUpperCase();
    container.append(avatar);
  }
  container.append(body);
  $("#chat-messages").append(container);
}

async function sendToGroup(channel, text) {
  if (!isOrganiser || !["bride", "groom"].includes(channel)) {
    throw new Error("Only organizers can send announcements to family chats.");
  }
  await WeddingAuth.db.collection("chats").doc(channel).collection("messages").add({
    senderUid: WeddingAuth.user.uid,
    senderName: WeddingAuth.displayName,
    text,
    createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
  });
}

async function openNewDM() {
  try {
    const result = await WeddingAuth.listChatMembers();
    const contacts = result.members.filter(member => member.uid !== WeddingAuth.user.uid);
    if (!contacts.length) return toast("No matching family members or organizers are available to message yet.");
    openDialog("A PRIVATE FAMILY CHAT", `<h2 class="dialog-title">Send a little note</h2><p class="dialog-copy">You can message an organizer or someone in your own family. Organizers can review messages for moderation.</p><form class="dialog-form" id="new-dm-form"><label>Choose a person<select name="target" required>${contacts.map(member => `<option value="${escapeHTML(member.uid)}">${escapeHTML(member.displayName)} · ${member.role === "organizer" ? "Organizer" : member.role === "bride" ? "Bride's family" : "Groom's family"}</option>`).join("")}</select></label><button class="solid-button" type="submit">Open conversation <span>→</span></button></form>`);
    $("#new-dm-form").addEventListener("submit", async event => {
      event.preventDefault();
      const targetUid = new FormData(event.currentTarget).get("target");
      try {
        const { id } = await WeddingAuth.createDirectThread(targetUid);
        const contact = contacts.find(member => member.uid === targetUid);
        $("#app-dialog").close();
        await refreshDirectThreads();
        openDirectChat(id, contact?.displayName || "Family conversation");
      } catch (error) {
        toast(`The conversation couldn't be opened: ${error.message}`, true);
      }
    });
  } catch (error) {
    toast(`Contacts could not be loaded: ${error.message}`, true);
  }
}

$("#chat-fab").addEventListener("click", () => {
  if ($("#chat-panel").classList.contains("open")) {
    $("#chat-panel").classList.remove("open");
    if (activeChatUnsubscribe) activeChatUnsubscribe();
    activeChatUnsubscribe = null;
    return;
  }
  const role = WeddingAuth.role;
  openChat(role === "organizer" ? "bride" : role, role === "groom" ? "Groom's family" : "Bride's family");
});
$("#chat-close").addEventListener("click", () => {
  $("#chat-panel").classList.remove("open");
  if (activeChatUnsubscribe) activeChatUnsubscribe();
  activeChatUnsubscribe = null;
});
$("#new-dm").addEventListener("click", openNewDM);
$("#chat-form").addEventListener("submit", async event => {
  event.preventDefault();
  const input = $("#chat-input");
  const text = input.value.trim();
  if (!text) return;
  if (!WeddingAuth.role || (!activeChatGroup && !activeThreadId)) {
    return toast("Open a family group or direct conversation first.", true);
  }
  try {
    const messages = activeThreadId
      ? WeddingAuth.db.collection("directThreads").doc(activeThreadId).collection("messages")
      : WeddingAuth.db.collection("chats").doc(activeChatGroup).collection("messages");
    await messages.add({
      senderUid: WeddingAuth.user.uid,
      senderName: WeddingAuth.displayName,
      text,
      createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
    });
    input.value = "";
  } catch (error) {
    toast(`Your message couldn't be sent: ${error.message}`, true);
  }
});
function openCallSetup(type) {
  if (!isOrganiser) return toast("Calls are available to organizers only.", true);
  const kind = type === "video" ? "Video" : "Voice";
  openDialog(`ORGANISER · ${kind.toUpperCase()} CALL`, `<h2 class="dialog-title">Bring your people together</h2><p class="dialog-copy">Choose one guest for a personal call, or bring a whole family group in.</p><form class="dialog-form" id="call-form"><label>Who would you like to call?<select name="recipient"><option>Samriddhi Agrawal</option><option>Shubham Gupta</option><option>Bride's family</option><option>Groom's family</option></select></label><button class="solid-button" type="submit">Start ${kind.toLowerCase()} call <span>→</span></button></form><p class="authority-note">Call UI preview only — connect a secure calling provider to stream voice or video.</p>`);
  $("#call-form").addEventListener("submit", event => {
    event.preventDefault();
    const recipient = new FormData(event.currentTarget).get("recipient");
    $("#dialog-body").innerHTML = `<h2 class="dialog-title">${kind} call preview</h2><p class="dialog-copy">Calling <b>${escapeHTML(recipient)}</b>…</p><div class="dialog-meta"><span>♡ &nbsp; ${kind} call · wedding crew</span><span>This is a local preview; no call or media connection was started.</span></div><button class="outline-button" id="end-call">End preview <span>×</span></button>`;
    $("#end-call").addEventListener("click", () => $("#app-dialog").close());
  });
}
$("#voice-call").addEventListener("click", () => openCallSetup("voice"));
$("#video-call").addEventListener("click", () => openCallSetup("video"));
$("#crew-help").addEventListener("click", openNewDM);
$("#profile-button").addEventListener("click", () => toast("Guest profile · Wedding guest"));

document.addEventListener("wedding-signed-out", () => {
  document.body.classList.remove("is-organiser");
  $("#chat-panel").classList.remove("open");
  if (activeChatUnsubscribe) activeChatUnsubscribe();
  activeChatUnsubscribe = null;
  $("#group-list").replaceChildren();
  $("#chat-groups").replaceChildren();
  activeChatGroup = null;
  activeThreadId = null;
});

$("#mission-object").textContent = ["🌼", "🪔", "🥁", "🪭"][Math.floor(Math.random() * 4)];
const missionNames = { "🌼": "a marigold flower", "🪔": "a diya", "🥁": "a dhol", "🪭": "a hand fan" };
$(".scavenger-card p").textContent = `Spot ${missionNames[$("#mission-object").textContent]} somewhere at the venue? Snap a selfie with it and earn points for your team.`;
