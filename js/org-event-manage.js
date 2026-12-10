// read the event ID from the page address (e.g. org-event-manage.html?id=5)
const eventId = new URLSearchParams(window.location.search).get("id");

// loads the event from the organisation's own events and shows its details
// returns the event, or null if it wasn't found
async function loadEventInfo() {
  const box = document.getElementById("eventInfo");
  box.innerHTML = '<p class="text-muted">loading event...</p>';

  try {
    const res = await fetch(`${API}/events/mine`, {
      method: "GET",
      credentials: "include"
    });

    // not logged in, go to login
    if (res.status === 401) {
      window.location.href = "index.html";
      return null;
    }

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "failed to load the event :(");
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
      box.innerHTML = '<p class="text-orange">event not found :(</p>';
      return null;
    }

    box.innerHTML = `
      <div class="card shadow-sm p-4">
        <div class="mb-2">
          <span class="badge category-badge">${esc(event.CATEGORY)}</span>
          <span class="badge bg-secondary">${esc(event.STATUS)}</span>
        </div>
        <h2 class="fw-bold">${esc(event.TITLE)}</h2>
        <p class="mb-1">starts: ${esc(formatDate(event.START_TIME))}</p>
        <p class="mb-1">ends: ${esc(formatDate(event.END_TIME))}</p>
        <p class="mb-1">${esc(event.LOCATION)}</p>
        <p class="mb-0">${esc(event.RESERVATIONS)} / ${esc(event.CAPACITY)} reserved</p>
      </div>
    `;

    return event;

  } catch (err) {
    const msg = err instanceof TypeError
      ? "cannot connect to server. is the backend running?"
      : err.message;
    box.innerHTML = `<p class="text-orange">${esc(msg)}</p>`;
    console.error("error loading event:", err);
    return null;
  }
}

// loads the students who reserved this event, with attendance buttons if allowed
async function loadReservations(event) {
  const list = document.getElementById("reservationsList");
  const note = document.getElementById("attendanceNote");
  list.innerHTML = '<p class="text-muted">loading reservations...</p>';

  // attendance can only be marked once the event has started, and not if it's cancelled
  const started = new Date(event.START_TIME) <= new Date();
  const canMark = started && event.STATUS !== "cancelled";

  if (event.STATUS === "cancelled") {
    note.textContent = "this event was cancelled, so its reservations were removed.";
  } else if (!started) {
    note.textContent = "you can mark attendance once the event has started.";
  } else {
    note.textContent = "mark each student as attended or absent.";
  }

  try {
    const res = await fetch(`${API}/events/${eventId}/reservations`, {
      method: "GET",
      credentials: "include"
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "failed to load reservations");
    }

    if (data.data.length === 0) {
      list.innerHTML = '<p class="text-muted mb-0">no reservations yet.</p>';
      return;
    }

    list.innerHTML = "";

    data.data.forEach(r => {
      // badge for the student's attendance status
      let status = '<span class="badge bg-secondary">not marked</span>';
      if (r.ATTENDED === 1) {
        status = '<span class="badge bg-success">attended</span>';
      } else if (r.ATTENDED === 0) {
        status = '<span class="badge bg-danger">absent</span>';
      }

      // attended and absent buttons (only after the event has started)
      let buttons = "";
      if (canMark) {
        buttons = `
          <button class="btn btn-primary btn-sm" onclick="markAttendance(${esc(r.STUDENT_ID)}, true)">attended</button>
          <button class="btn btn-outline-secondary btn-sm" onclick="markAttendance(${esc(r.STUDENT_ID)}, false)">absent</button>
        `;
      }

      // one row per student: name and email on the left, status and buttons on the right (flexbox)
      const row = document.createElement("div");
      row.className = "d-flex justify-content-between align-items-center border-bottom py-2";
      row.innerHTML = `
        <div>
          <strong>${esc(r.USERNAME)}</strong><br />
          <span class="text-muted small">${esc(r.EMAIL)}</span>
        </div>
        <div>
          ${status}
          ${buttons}
        </div>
      `;
      list.appendChild(row);
    });

  } catch (err) {
    const msg = err instanceof TypeError
      ? "cannot connect to server. is the backend running?"
      : err.message;
    list.innerHTML = `<p class="text-orange">${esc(msg)}</p>`;
    console.error("error loading reservations:", err);
  }
}

// marks one student as attended (true) or absent (false)
async function markAttendance(studentId, attended) {
  const message = document.getElementById("message");

  try {
    const res = await fetch(`${API}/events/${eventId}/attendance`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ studentId: studentId, attended: attended })
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      // green success message
      message.className = "alert alert-success mt-3";
      message.textContent = data.message;
      loadPage(); // refresh so the badges update
    } else {
      // red error message
      message.className = "alert alert-danger mt-3";
      message.textContent = data.message || "could not mark attendance";
    }

    message.style.display = "block";

  } catch (err) {
    console.error(err);
    message.className = "alert alert-danger mt-3";
    message.textContent = "could not connect to server. is the backend running?";
    message.style.display = "block";
  }
}

// loads the event's ratings (anonymous)
async function loadRatings() {
  const list = document.getElementById("ratingsList");
  list.innerHTML = '<p class="text-muted">loading ratings...</p>';

  try {
    const res = await fetch(`${API}/ratings/event/${eventId}`, {
      method: "GET",
      credentials: "include"
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "failed to load ratings");
    }

    // no ratings yet
    if (data.results === 0) {
      list.innerHTML = `<p class="text-muted mb-0">${esc(data.message)}</p>`;
      return;
    }

    // average at the top, then one line per rating
    list.innerHTML = `
      <p class="fs-5 mb-3">average: <strong>${esc(data.average)} / 5</strong> (${esc(data.results)} ratings)</p>
    `;

    data.data.forEach(r => {
      const row = document.createElement("div");
      row.className = "d-flex justify-content-between border-bottom py-2";
      row.innerHTML = `
        <span> ${esc(r.RATING)} / 5</span>
        <span class="text-muted small">${esc(formatDate(r.CREATED_AT))}</span>
      `;
      list.appendChild(row);
    });

  } catch (err) {
    const msg = err instanceof TypeError
      ? "cannot connect to server. is the backend running?"
      : err.message;
    list.innerHTML = `<p class="text-orange">${esc(msg)}</p>`;
    console.error("error loading ratings:", err);
  }
}

// runs when the page opens (and again after marking attendance)
async function loadPage() {
  const user = await checkLogin("organisation");
  if (!user) return; // already sent to another page

  // no ID in the address -> nothing to show
  if (!eventId) {
    document.getElementById("eventInfo").innerHTML = '<p class="text-muted">no event selected.</p>';
    return;
  }

  // load the event first, because reservations need to know if it has started
  const event = await loadEventInfo();
  if (!event) return;

  loadReservations(event);
  loadRatings();
}

loadPage();