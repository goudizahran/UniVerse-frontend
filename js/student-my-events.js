// decides what to show at the bottom of a reservation card
// (cancel button, rating form, or a note) depending on the event's time and attendance
function getActions(r) {
  const now = new Date();
  const start = new Date(r.START_TIME);
  const end = new Date(r.END_TIME);

  // event hasn't started yet, can cancel
  if (start > now) {
    return `<button class="btn btn-danger btn-sm" onclick="cancelReservation(${esc(r.EVENT_ID)})">cancel reservation</button>`;
  }

  // event is happening right now
  if (end > now) {
    return '<p class="text-muted mb-0">happening now!</p>';
  }

  // event has ended and the student already rated it
  if (r.MY_RATING) {
    return `<p class="mb-0">you rated this event <strong>${esc(r.MY_RATING)}/5</strong></p>`;
  }

  // event has ended, student attended and hasn't rated yet, rating form
  if (r.ATTENDED) {
    return `
      <div class="d-flex gap-2">
        <select id="rating-${esc(r.EVENT_ID)}" class="form-select form-select-sm w-auto">
          <option value="5">5</option>
          <option value="4">4</option>
          <option value="3">3</option>
          <option value="2">2</option>
          <option value="1">1</option>
        </select>
        <button class="btn btn-primary btn-sm" onclick="rateEvent(${esc(r.EVENT_ID)})">rate</button>
      </div>
    `;
  }

  // event has ended but the student was absent or not marked
  return '<p class="text-muted mb-0">only students marked as attended can rate this event.</p>';
}

// loads the student's reservations and shows them as cards
async function loadReservations() {
  const list = document.getElementById("reservationsList");
  list.innerHTML = '<p class="text-muted">loading your events...</p>';

  try {
    const res = await fetch(`${API}/reservations/mine`, {
      method: "GET",
      credentials: "include"
    });

    // not logged in, go to login
    if (res.status === 401) {
      window.location.href = "index.html";
      return;
    }

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "failed to load your events");
    }

    if (data.data.length === 0) {
      list.innerHTML = '<p class="text-muted">you haven\'t reserved any events yet. <a href="student-events.html">browse events</a></p>';
      return;
    }

    list.innerHTML = "";

    data.data.forEach(r => {
      // extra badge if the event was edited and is waiting for approval again
      const pending = r.STATUS === "pending"
        ? '<span class="badge bg-secondary ms-1">pending re-approval</span>'
        : "";

      const col = document.createElement("div");
      col.className = "col-md-6 col-lg-4";
      col.innerHTML = `
        <div class="card event-card h-100 shadow-sm">
          <div class="card-body d-flex flex-column">
            <div class="mb-2">
              <span class="badge category-badge">${esc(r.CATEGORY)}</span>
              ${pending}
            </div>
            <h5 class="card-title fw-bold">${esc(r.TITLE)}</h5>
            <p class="text-muted mb-2">by ${esc(r.ORGANISATION)}</p>
            <p class="mb-1">${esc(formatDate(r.START_TIME))}</p>
            <p class="mb-3">${esc(r.LOCATION)}</p>
            <div class="mt-auto">${getActions(r)}</div>
          </div>
        </div>
      `;
      list.appendChild(col);
    });

  } catch (err) {
    const msg = err instanceof TypeError
      ? "cannot connect to server. is the backend running?"
      : err.message;
    list.innerHTML = `<p class="text-orange">${esc(msg)}</p>`;
    console.error("error loading reservations:", err);
  }
}

// cancels a reservation after the student confirms
async function cancelReservation(eventId) {
  if (!confirm("are you sure you want to cancel this reservation?")) return;

  const message = document.getElementById("message");

  try {
    const res = await fetch(`${API}/reservations/${eventId}`, {
      method: "DELETE",
      credentials: "include"
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      // green success message
      message.className = "alert alert-success";
      message.textContent = data.message;
      loadReservations(); // refresh the list
    } else {
      // red error message
      message.className = "alert alert-danger";
      message.textContent = data.message || "could not cancel the reservation";
    }

    message.style.display = "block";

  } catch (err) {
    console.error(err);
    message.className = "alert alert-danger";
    message.textContent = "could not connect to server. is the backend running?";
    message.style.display = "block";
  }
}

// sends the rating chosen in the dropdown for one event
async function rateEvent(eventId) {
  const rating = document.getElementById(`rating-${eventId}`).value;
  const message = document.getElementById("message");

  try {
    const res = await fetch(`${API}/ratings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ eventId: eventId, rating: Number(rating) })
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      // green success message
      message.className = "alert alert-success";
      message.textContent = data.message;
      loadReservations(); // refresh so the card shows "you rated this event"
    } else {
      // red error message
      message.className = "alert alert-danger";
      message.textContent = data.message || "could not submit your rating";
    }

    message.style.display = "block";

  } catch (err) {
    console.error(err);
    message.className = "alert alert-danger";
    message.textContent = "could not connect to server. is the backend running?";
    message.style.display = "block";
  }
}

// runs when the page opens
async function loadPage() {
  const user = await checkLogin("student");
  if (!user) return; // already sent to another page

  loadReservations();
}

loadPage();