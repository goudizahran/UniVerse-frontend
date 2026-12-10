// returns a coloured badge for the event's status
function statusBadge(status) {
  if (status === "approved") {
    return '<span class="badge bg-success">approved</span>';
  }
  if (status === "cancelled") {
    return '<span class="badge bg-danger">cancelled</span>';
  }
  return '<span class="badge bg-secondary">pending approval</span>';
}

// returns the buttons for one event, only showing the ones that are allowed
function getButtons(event) {
  const started = new Date(event.START_TIME) <= new Date();
  const cancelled = event.STATUS === "cancelled";

  // manage is always shown
  let buttons = `<a href="org-event-manage.html?id=${esc(event.ID)}" class="btn btn-primary btn-sm">manage</a>`;

  // edit and cancel: only if not cancelled and not started
  if (!cancelled && !started) {
    buttons += ` <a href="org-event-form.html?id=${esc(event.ID)}" class="btn btn-outline-secondary btn-sm">edit</a>`;
    buttons += ` <button class="btn btn-danger btn-sm" onclick="cancelEvent(${esc(event.ID)})">cancel</button>`;
  }

  // delete: only if not started
  if (!started) {
    buttons += ` <button class="btn btn-danger btn-sm" onclick="deleteEvent(${esc(event.ID)})">delete</button>`;
  }

  return buttons;
}

// loads the organisation's own events and shows them as cards
async function loadEvents() {
  const list = document.getElementById("eventsList");
  list.innerHTML = '<p class="text-muted">loading your events...</p>';

  try {
    const res = await fetch(`${API}/events/mine`, {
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
      throw new Error(data.message || "failed to load your events :(");
    }

    if (data.data.length === 0) {
      list.innerHTML = '<p class="text-muted">you haven\'t created any events yet.</p>';
      return;
    }

    list.innerHTML = "";

    data.data.forEach(event => {
      const col = document.createElement("div");
      col.className = "col-md-6 col-lg-4";
      col.innerHTML = `
        <div class="card event-card h-100 shadow-sm">
          <div class="card-body d-flex flex-column">
            <div class="mb-2">
              <span class="badge category-badge">${esc(event.CATEGORY)}</span>
              ${statusBadge(event.STATUS)}
            </div>
            <h5 class="card-title fw-bold">${esc(event.TITLE)}</h5>
            <p class="mb-1">${esc(formatDate(event.START_TIME))}</p>
            <p class="mb-1">${esc(event.LOCATION)}</p>
            <p class="mb-3">${esc(event.RESERVATIONS)} / ${esc(event.CAPACITY)} reserved</p>
            <div class="mt-auto">${getButtons(event)}</div>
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

// cancels an event after the organisation confirms (its reservations are removed)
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

// deletes an event after the organisation confirms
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

// runs when the page opens
async function loadPage() {
  const user = await checkLogin("organisation");
  if (!user) return; // already sent to another page

  loadEvents();
}

loadPage();