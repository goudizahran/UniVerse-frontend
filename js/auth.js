// home page for each role
function homePage(role) {
  if (role === 'student') return 'student-events.html';
  if (role === 'organisation') return 'org-my-events.html';
  return 'admin-events.html';
}

// checks the user is logged in and has the right role for this page
// returns the user, or null if they were sent to another page
async function checkLogin(role) {
  try {
    const res = await fetch(`${API}/auth/me`, {
      method: "GET",
      credentials: "include" // send cookie
    });

    // not logged in (or account deleted), go to login
    if (!res.ok) {
      window.location.href = "index.html";
      return null;
    }

    const data = await res.json();

    // logged in but wrong role, go to their own home page
    if (data.user.ROLE !== role) {
      window.location.href = homePage(data.user.ROLE);
      return null;
    }

        // show the user's name in the navbar
    document.getElementById("navUser").textContent = "hi " + data.user.USERNAME +"!";
    return data.user;

  } catch (err) {
    console.error(err);
    document.getElementById("navUser").textContent = "cannot connect to server :(";
    return null;
  }
}

// logout button in the navbar
async function logout() {
  await fetch(`${API}/auth/logout`, { method: "POST", credentials: "include" });
  window.location.href = "index.html";
}