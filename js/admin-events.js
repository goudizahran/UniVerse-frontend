// loads every event and shows them as cards
async function loadEvents() {
  const list = document.getElementById("eventsList");
  list.innerHTML = '<p class="text-muted">loading events...</p>';

  try {
    const res = await fetch(`${API}/events/all`, {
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
      throw new Error(data.message || "failed to load events");
    }

    if (data.data.length === 0) {
      list.innerHTML = '<p class="text-muted">no events have been created yet.</p>';
      return;
    }

    list.innerHTML = "";

    data.data.forEach(event => {
      const started = new Date(event.START_TIME) <= new Date();
      const cancelled = event.STATUS === "cancelled";

      // badge for the event's status
      let status = '<span class="badge bg-secondary">pending approval</span>';
      if (event.STATUS === "approved") {
        status = '<span class="badge bg-success">approved</span>';
      } else if (cancelled) {
        status = '<span class="badge bg-danger">cancelled</span>';
      }

      // buttons: only the ones that are allowed for this event
      let buttons = "";
      if (event.STATUS === "pending") {
        buttons += `<button class="btn btn-primary btn-sm" onclick="approveEvent(${esc(event.ID)})">approve</button> `;
      }
      if (!cancelled && !started) {
        buttons += `<button class="btn btn-danger btn-sm" onclick="cancelEvent(${esc(event.ID)})">cancel</button> `;
      }
      if (!started) {
        buttons += `<button class="btn btn-danger btn-sm" onclick="deleteEvent(${esc(event.ID)})">delete</button> `;
      }
      buttons += `<button class="btn btn-outline-secondary btn-sm" onclick="loadRatings(${esc(event.ID)})">view ratings</button>`;

      const col = document.createElement("div");
      col.className = "col-md-6 col-lg-4";
      col.innerHTML = `
        <div class="card event-card h-100 shadow-sm">
          <div class="card-body d-flex flex-column">
            <div class="mb-2">
              <span class="badge category-badge">${esc(event.CATEGORY)}</span>
              ${status}
            </div>
            <h5 class="card-title fw-bold">${esc(event.TITLE)}</h5>
            <p class="text-muted mb-2">by ${esc(event.ORGANISATION)}</p>
            <p class="mb-1">${esc(formatDate(event.START_TIME))}</p>
            <p class="mb-1">${esc(event.LOCATION)}</p>
            <p class="mb-3">${esc(event.RESERVATIONS)} / ${esc(event.CAPACITY)} reserved</p>
            <div class="mt-auto">${buttons}</div>
            <!-- this event's ratings appear here when "view ratings" is clicked -->
            <div id="ratings-${esc(event.ID)}" class="mt-3"></div>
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
    console.error("error loading events:", err);
  }
}

// approves a pending event so students can see it
async function approveEvent(eventId) {
  const message = document.getElementById("message");

  try {
    const res = await fetch(`${API}/events/${eventId}/approve`, {
      method: "PUT",
      credentials: "include"
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      // green success message
      message.className = "alert alert-success";
      message.textContent = data.message;
      loadEvents(); // refresh the list
    } else {
      // red error message
      message.className = "alert alert-danger";
      message.textContent = data.message || "could not approve the event";
    }

    message.style.display = "block";

  } catch (err) {
    console.error(err);
    message.className = "alert alert-danger";
    message.textContent = "could not connect to server. is the backend running?";
    message.style.display = "block";
  }
}

// cancels an event after the admin confirms (its reservations are removed)
async function cancelEvent(eventId) {
  if (!confirm("are you sure you want to cancel this event? all its reservations will be removed.")) return;

  const message = document.getElementById("message");

  try {
    const res = await fetch(`${API}/events/${eventId}/cancel`, {
      method: "PUT",
      credentials: "include"
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      // green success message
      message.className = "alert alert-success";
      message.textContent = data.message;
      loadEvents(); // refresh the list
    } else {
      // red error message
      message.className = "alert alert-danger";
      message.textContent = data.message || "could not cancel the event";
    }

    message.style.display = "block";

  } catch (err) {
    console.error(err);
    message.className = "alert alert-danger";
    message.textContent = "could not connect to server. is the backend running?";
    message.style.display = "block";
  }
}

// deletes an event after the admin confirms
async function deleteEvent(eventId) {
  if (!confirm("are you sure you want to delete this event? this cannot be undone.")) return;

  const message = document.getElementById("message");

  try {
    const res = await fetch(`${API}/events/${eventId}`, {
      method: "DELETE",
      credentials: "include"
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      // green success message
      message.className = "alert alert-success";
      message.textContent = data.message;
      loadEvents(); // refresh the list
    } else {
      // red error message
      message.className = "alert alert-danger";
      message.textContent = data.message || "could not delete the event";
    }

    message.style.display = "block";

  } catch (err) {
    console.error(err);
    message.className = "alert alert-danger";
    message.textContent = "could not connect to server. is the backend running?";
    message.style.display = "block";
  }
}

// loads one event's ratings into its card (anonymous)
async function loadRatings(eventId) {
  const box = document.getElementById(`ratings-${eventId}`);
  box.innerHTML = '<p class="text-muted small mb-0">loading ratings...</p>';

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
      box.innerHTML = `<p class="text-muted small mb-0">${esc(data.message)}</p>`;
      return;
    }

    // average, then one line per rating
    box.innerHTML = `<p class="mb-1"><strong>average: ${esc(data.average)} / 5</strong> (${esc(data.results)} ratings)</p>`;

    data.data.forEach(r => {
      const line = document.createElement("p");
      line.className = "text-muted small mb-0";
      line.textContent = r.RATING + " / 5 on " + formatDate(r.CREATED_AT);
      box.appendChild(line);
    });

  } catch (err) {
    const msg = err instanceof TypeError
      ? "cannot connect to server. is the backend running?"
      : err.message;
    box.innerHTML = `<p class="text-orange small mb-0">${esc(msg)}</p>`;
    console.error("error loading ratings:", err);
  }
}

// runs when the page opens
async function loadPage() {
  const user = await checkLogin("admin");
  if (!user) return; // already sent to another page

  loadEvents();
}

loadPage();