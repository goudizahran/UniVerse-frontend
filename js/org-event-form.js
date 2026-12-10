// read the event ID from the page address (no ID = create, with ID = edit)
const eventId = new URLSearchParams(window.location.search).get("id");

// adds a 0 in front of single digits (ex. 05 instead of 5)
function twoDigits(n) {
  return n < 10 ? "0" + n : String(n);
}

// turns a date from the database into the format the date inputs need
// (ex. "2026-12-20T18:00", in the user's own time zone)
function toInputDate(value) {
  const d = new Date(value);
  return d.getFullYear() + "-" + twoDigits(d.getMonth() + 1) + "-" + twoDigits(d.getDate())
    + "T" + twoDigits(d.getHours()) + ":" + twoDigits(d.getMinutes());
}

// edit mode: finds the event in the organisation's own events and fills in the form
async function loadEventForEdit() {
  const message = document.getElementById("message");

  try {
    const res = await fetch(`${API}/events/mine`, {
      method: "GET",
      credentials: "include"
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "failed to load the event");
    }

    // find the event with this ID in the organisation's own events
    let event = null;
    for (const e of data.data) {
      if (e.ID === Number(eventId)) {
        event = e;
      }
    }

    // not one of this organisation's events
    if (!event) {
      message.textContent = "event not found :(";
      message.style.display = "block";
      document.getElementById("eventForm").style.display = "none";
      return;
    }

    // fill in the form with the event's current details
    document.getElementById("title").value = event.TITLE;
    document.getElementById("description").value = event.DESCRIPTION;
    document.getElementById("category").value = event.CATEGORY;
    document.getElementById("location").value = event.LOCATION;
    document.getElementById("startTime").value = toInputDate(event.START_TIME);
    document.getElementById("endTime").value = toInputDate(event.END_TIME);
    document.getElementById("capacity").value = event.CAPACITY;

  } catch (err) {
    console.error(err);
    message.textContent = "could not load the event. is the backend running?";
    message.style.display = "block";
  }
}

// create or save the event when the form is submitted
document.getElementById("eventForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const title = document.getElementById("title").value.trim();
  const description = document.getElementById("description").value.trim();
  const category = document.getElementById("category").value;
  const location = document.getElementById("location").value.trim();
  const startTime = document.getElementById("startTime").value;
  const endTime = document.getElementById("endTime").value;
  const capacity = document.getElementById("capacity").value;

  const titleErr = document.getElementById("titleErr");
  const descriptionErr = document.getElementById("descriptionErr");
  const categoryErr = document.getElementById("categoryErr");
  const locationErr = document.getElementById("locationErr");
  const startTimeErr = document.getElementById("startTimeErr");
  const endTimeErr = document.getElementById("endTimeErr");
  const capacityErr = document.getElementById("capacityErr");
  const message = document.getElementById("message");
  let valid = true;

  if (!title) {
    titleErr.innerText = "title is required";
    valid = false;
  } else titleErr.innerText = "";

  if (!description) {
    descriptionErr.innerText = "description is required";
    valid = false;
  } else descriptionErr.innerText = "";

  if (!category) {
    categoryErr.innerText = "please choose a category";
    valid = false;
  } else categoryErr.innerText = "";

  if (!location) {
    locationErr.innerText = "location is required";
    valid = false;
  } else locationErr.innerText = "";

  if (!startTime) {
    startTimeErr.innerText = "start time is required";
    valid = false;
  } else if (new Date(startTime) <= new Date()) {
    startTimeErr.innerText = "start time must be in the future";
    valid = false;
  } else startTimeErr.innerText = "";

  if (!endTime) {
    endTimeErr.innerText = "end time is required";
    valid = false;
  } else if (startTime && new Date(endTime) <= new Date(startTime)) {
    endTimeErr.innerText = "end time must be after the start time";
    valid = false;
  } else endTimeErr.innerText = "";

  if (!capacity || Number(capacity) < 1) {
    capacityErr.innerText = "capacity must be at least 1";
    valid = false;
  } else capacityErr.innerText = "";

  if (!valid) return;

  // edit mode sends PUT to /events/ID, create mode sends POST to /events
  const url = eventId ? `${API}/events/${eventId}` : `${API}/events`;
  const method = eventId ? "PUT" : "POST";

  try {
    const res = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ title, description, category, location, startTime, endTime, capacity: Number(capacity) })
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      // saved, back to my events (it will show as pending approval)
      window.location.href = "org-my-events.html";
    } else {
      message.textContent = data.message || "could not save the event";
      message.style.display = "block";
    }
  } catch (err) {
    console.error(err);
    message.textContent = "could not connect to server. is the backend running?";
    message.style.display = "block";
  }
});

// runs when the page opens
async function loadPage() {
  const user = await checkLogin("organisation");
  if (!user) return; // already sent to another page

  // edit mode: change the heading and button, then fill in the form
  if (eventId) {
    document.getElementById("formTitle").textContent = "edit event";
    document.getElementById("submitBtn").textContent = "save changes";
    loadEventForEdit();
  }
}

loadPage();