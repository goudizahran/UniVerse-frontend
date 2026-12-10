# UniVerse Frontend

UniVerse is a web application that allows university students to browse university events, reserve places, cancel their reservations and rate events they have attended. Organisations can create and manage events, view reservations, mark attendance and see anonymous ratings. The admin creates and manages all user accounts and approves, cancels and deletes events.

This repository contains the frontend. It was built using HTML, CSS, JavaScript and Bootstrap, with a separate page for each feature and each user role. The pages communicate with the UniVerse backend REST API using `fetch`, and all data is exchanged in JSON format. Login is handled by the backend using an HttpOnly cookie, so each page checks who is logged in by asking the backend and redirects users who are not logged in or who do not have the right role.

The backend repository is available here: https://github.com/goudizahran/UniVerse-backend, and the live website is available here: https://universe-frontend-production-b098f3af.up.railway.app.

## Third Party Plugins

- **Bootstrap 5**: used for the page layout (grid), navbar, cards, forms, buttons, badges and alerts. It is loaded from a CDN, so nothing needs to be installed.

## Free UI Assets

- **Montserrat** (Google Fonts): the font used across the website.

## How to run the project locally

To run the frontend locally, you first need the UniVerse backend running on your computer (see the backend repository's README). Clone this repository and open the folder in Visual Studio Code, then install the Live Server extension if you don't have it. Right-click `index.html` and choose "Open with Live Server". The website will open at `http://127.0.0.1:5500/index.html`.

The frontend automatically connects to the backend at `http://127.0.0.1:5000` when opened locally, and to the deployed backend when opened on Railway. The backend's `FRONTEND_URL` in its `.env` file must match the address the frontend is opened at.

## Pages

- `index.html`: login page for all users
- `student-events.html`, `event-details.html`, `student-my-events.html`: student pages for browsing, reserving, cancelling and rating events
- `org-my-events.html`, `org-event-form.html`, `org-event-manage.html`: organisation pages for creating, editing and managing events, attendance and ratings
- `admin-events.html`, `admin-users.html`: admin pages for approving events and managing user accounts