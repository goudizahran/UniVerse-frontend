// local: use the SAME hostname as the page so the login cookie is sent
// (page at http://localhost:5500, API at http://localhost:5000)
// deployed: use the Railway backend
const API = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ? `http://${window.location.hostname}:5000`
  : 'https://universe-backend-production-00ea5171.up.railway.app';

// escape text before putting it in innerHTML (prevents XSS)
function esc(value) {
  const d = document.createElement('div');
  d.textContent = value ?? '';
  return d.innerHTML;
}

// shows a date from the database in a readable format, in the user's own time zone
function formatDate(value) {
  return new Date(value).toLocaleString();
}