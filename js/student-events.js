// shows the "continue where you left off" box using lastViewedEvent cookie
async function loadLastViewed() {
  const box = document.getElementById("lastViewed");

  try {
    const res = await fetch(`${API}/events/last-viewed`, {
      method: "GET",
      credentials: "include" // sends the lastViewedEvent cookie
    });

    // no last viewed event (or it's no longer available), keep the box hidden
    if (!res.ok) return;

    const data = await res.json();
    box.innerHTML = `
      continue where you left off:
      <a href="event-details.html?id=${esc(data.data.ID)}" class="fw-bold">${esc(data.data.TITLE)}</a>
    `;
    box.style.display = "block";
  } catch (err) {
    console.error(err); // not important enough to show an error on the page
  }
}

// loads all approved upcoming events and shows them as cards
async function loadEvents() {
  const list = document.getElementById("eventsList");
  list.innerHTML = '<p class="text-muted">loading events...</p>';

  try {
    const res = await fetch(`${API}/events`, {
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
      throw new Error(data.message || "failed to load events :(");
    }

    if (data.data.length === 0) {
      list.innerHTML = '<p class="text-muted">no upcoming events right now. check back soon!</p>';
      return;
    }

    list.innerHTML = "";

    data.data.forEach(event => {
      // show "fully booked" in orange when there are no places left
      const places = event.PLACES_LEFT > 0
        ? `${esc(event.PLACES_LEFT)} places left`
        : '<span class="text-orange fw-bold">fully booked</span>';

      const col = document.createElement("div");
      col.className = "col-md-6 col-lg-4";
      col.innerHTML = `
        <div class="card event-card h-100 shadow-sm">
          <div class="card-body d-flex flex-column">
            <span class="badge category-badge align-self-start mb-2">${esc(event.CATEGORY)}</span>
            <h5 class="card-title fw-bold">${esc(event.TITLE)}</h5>
            <p class="text-muted mb-2">by ${esc(event.ORGANISATION)}</p>
            <p class="mb-1"> ${esc(formatDate(event.START_TIME))}</p>
            <p class="mb-1">${esc(event.LOCATION)}</p>
            <p class="mb-3">${places}</p>
            <a href="event-details.html?id=${esc(event.ID)}" class="btn btn-primary mt-auto">view</a>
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

// runs when the page opens
async function loadPage() {
  const user = await checkLogin("student");
  if (!user) return; // already sent to another page

  loadLastViewed();
  loadEvents();
}

loadPage();