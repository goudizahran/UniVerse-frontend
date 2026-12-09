// read the event ID from the page address (ex. event-details.html?id=5)
const eventId = new URLSearchParams(window.location.search).get("id");

// loads the event and shows its details
async function loadEvent() {
  const box = document.getElementById("eventInfo");
  box.innerHTML = '<p class="text-muted">loading event...</p>';

  try {
    // this request also saves the lastViewedEvent cookie on the backend
    const res = await fetch(`${API}/events/${eventId}`, {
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
      throw new Error(data.message || "failed to load event :(");
    }

    const event = data.data;

    box.innerHTML = `
      <div class="card shadow-sm p-4">
        <span class="badge category-badge align-self-start mb-2">${esc(event.CATEGORY)}</span>
        <h2 class="fw-bold">${esc(event.TITLE)}</h2>
        <p class="text-muted">by ${esc(event.ORGANISATION)}</p>
        <p>${esc(event.DESCRIPTION)}</p>
        <p class="mb-1">starts: ${esc(formatDate(event.START_TIME))}</p>
        <p class="mb-1">ends: ${esc(formatDate(event.END_TIME))}</p>
        <p class="mb-1">${esc(event.LOCATION)}</p>
        <p class="mb-3" id="placesLeft">${esc(event.PLACES_LEFT)} places left</p>
        <button id="reserveBtn" class="btn btn-primary" onclick="reserveEvent()">reserve my place</button>
      </div>
    `;

    // no places left -> show "fully booked" and turn off the button
    if (event.PLACES_LEFT <= 0) {
      document.getElementById("placesLeft").innerHTML = '<span class="text-orange fw-bold">fully booked :(</span>';
      document.getElementById("reserveBtn").disabled = true;
    }

  } catch (err) {
    const msg = err instanceof TypeError
      ? "cannot connect to server. is the backend running?"
      : err.message;
    box.innerHTML = `<p class="text-orange">${esc(msg)}</p>`;
    console.error("error loading event:", err);
  }
}

// sends the reservation when the "reserve my place" button is clicked
async function reserveEvent() {
  const message = document.getElementById("message");

  try {
    const res = await fetch(`${API}/reservations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ eventId: Number(eventId) })
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      // green success message, update the places left, turn off the button
      message.className = "alert alert-success mt-3";
      message.textContent = data.message;
      document.getElementById("placesLeft").textContent = data.placesLeft + " places left";
      document.getElementById("reserveBtn").disabled = true;
    } else {
      // red error message (ex. already reserved, fully booked, too many attempts)
      message.className = "alert alert-danger mt-3";
      message.textContent = data.message || "reservation failed :(";
    }

    message.style.display = "block";

  } catch (err) {
    console.error(err);
    message.className = "alert alert-danger mt-3";
    message.textContent = "could not connect to server. is the backend running?";
    message.style.display = "block";
  }
}

// runs when the page opens
async function loadPage() {
  const user = await checkLogin("student");
  if (!user) return; // already sent to another page

  // no ID in the address, nothing to show
  if (!eventId) {
    document.getElementById("eventInfo").innerHTML = '<p class="text-muted">no event selected.</p>';
    return;
  }

  loadEvent();
}

loadPage();