// the logged in admin's ID (used to hide the delete button on their own account)
let currentUserId = null;

// the list of users from the server (used to fill in the edit form)
let users = [];

// the ID of the user being edited (null when the edit panel is closed)
let editingUserId = null;

// loads all users and shows them as rows
async function loadUsers() {
  const list = document.getElementById("usersList");
  list.innerHTML = '<p class="text-muted">loading users...</p>';

  try {
    const res = await fetch(`${API}/users`, {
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
      throw new Error(data.message || "failed to load users");
    }

    users = data.data; // keep the list for the edit form
    list.innerHTML = "";

    users.forEach(u => {
      // badge for the user's role
      let role = '<span class="badge bg-secondary">student</span>';
      if (u.ROLE === "organisation") {
        role = '<span class="badge category-badge">organisation</span>';
      } else if (u.ROLE === "admin") {
        role = '<span class="badge bg-dark">admin</span>';
      }

      // edit for everyone, delete for everyone except yourself
      let buttons = `<button class="btn btn-outline-secondary btn-sm" onclick="openEdit(${esc(u.ID)})">edit</button>`;
      if (u.ID !== currentUserId) {
        buttons += ` <button class="btn btn-danger btn-sm" onclick="deleteUser(${esc(u.ID)})">delete</button>`;
      }

      // one row per user: details on the left, buttons on the right (flexbox)
      const row = document.createElement("div");
      row.className = "d-flex justify-content-between align-items-center border-bottom py-2";
      row.innerHTML = `
        <div>
          <strong>${esc(u.USERNAME)}</strong> ${role}<br />
          <span class="text-muted small">${esc(u.EMAIL)}</span>
        </div>
        <div>${buttons}</div>
      `;
      list.appendChild(row);
    });

  } catch (err) {
    const msg = err instanceof TypeError
      ? "cannot connect to server. is the backend running?"
      : err.message;
    list.innerHTML = `<p class="text-orange">${esc(msg)}</p>`;
    console.error("error loading users:", err);
  }
}

// create a new user when the create form is submitted
document.getElementById("createForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const username = document.getElementById("newUsername").value.trim();
  const email = document.getElementById("newEmail").value.trim();
  const password = document.getElementById("newPassword").value; // never trim passwords
  const role = document.getElementById("newRole").value;

  const usernameErr = document.getElementById("newUsernameErr");
  const emailErr = document.getElementById("newEmailErr");
  const passwordErr = document.getElementById("newPasswordErr");
  const roleErr = document.getElementById("newRoleErr");
  const message = document.getElementById("message");
  let valid = true;

  if (username.length < 2) {
    usernameErr.innerText = "name too short";
    valid = false;
  } else usernameErr.innerText = "";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    emailErr.innerText = "invalid email";
    valid = false;
  } else if (!email.toLowerCase().endsWith("@tkh.edu.eg")) {
    // same rule as the backend: university emails only
    emailErr.innerText = "email must end in @tkh.edu.eg";
    valid = false;
  } else emailErr.innerText = "";

  // same rule as the backend: 8+ chars, upper, lower, number, special
  const strong = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
  if (!strong.test(password)) {
    passwordErr.innerText = "8+ chars with upper, lower, number and special character";
    valid = false;
  } else passwordErr.innerText = "";

  if (!role) {
    roleErr.innerText = "please choose a role";
    valid = false;
  } else roleErr.innerText = "";

  if (!valid) return;

  try {
    const res = await fetch(`${API}/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username, email, password, role })
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      // green success message, clear the form, refresh the list
      message.className = "alert alert-success";
      message.textContent = data.message;
      document.getElementById("newUsername").value = "";
      document.getElementById("newEmail").value = "";
      document.getElementById("newPassword").value = "";
      document.getElementById("newRole").value = "";
      loadUsers();
    } else {
      // red error message (e.g. email already exists)
      message.className = "alert alert-danger";
      message.textContent = data.message || "could not create the user";
    }

    message.style.display = "block";

  } catch (err) {
    console.error(err);
    message.className = "alert alert-danger";
    message.textContent = "could not connect to server. is the backend running?";
    message.style.display = "block";
  }
});

// opens the edit panel filled in with one user's details
function openEdit(userId) {
  // find the user with this ID in the list
  let user = null;
  for (const u of users) {
    if (u.ID === userId) {
      user = u;
    }
  }
  if (!user) return;

  editingUserId = userId;
  document.getElementById("editTitle").textContent = "edit " + user.USERNAME;
  document.getElementById("editUsername").value = user.USERNAME;
  document.getElementById("editEmail").value = user.EMAIL;
  document.getElementById("editPassword").value = "";
  document.getElementById("editForm").style.display = "block";
}

// closes the edit panel
function closeEdit() {
  editingUserId = null;
  document.getElementById("editForm").style.display = "none";
}

// save the edited user when the edit form is submitted
document.getElementById("editForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const username = document.getElementById("editUsername").value.trim();
  const email = document.getElementById("editEmail").value.trim();
  const password = document.getElementById("editPassword").value; // never trim passwords

  const usernameErr = document.getElementById("editUsernameErr");
  const emailErr = document.getElementById("editEmailErr");
  const passwordErr = document.getElementById("editPasswordErr");
  const message = document.getElementById("message");
  let valid = true;

  if (username.length < 2) {
    usernameErr.innerText = "name too short";
    valid = false;
  } else usernameErr.innerText = "";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    emailErr.innerText = "invalid email";
    valid = false;
  } else if (!email.toLowerCase().endsWith("@tkh.edu.eg")) {
    // same rule as the backend: university emails only
    emailErr.innerText = "email must end in @tkh.edu.eg";
    valid = false;
  } else emailErr.innerText = "";

  // the password is optional here, but if one is typed it must be strong
  const strong = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
  if (password && !strong.test(password)) {
    passwordErr.innerText = "8+ chars with upper, lower, number and special character";
    valid = false;
  } else passwordErr.innerText = "";

  if (!valid) return;

  try {
    // save the name and email
    const res = await fetch(`${API}/users/${editingUserId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username, email })
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      message.className = "alert alert-danger";
      message.textContent = data.message || "could not update the user";
      message.style.display = "block";
      return;
    }

    // if a new password was typed, reset it as well
    if (password) {
      const passRes = await fetch(`${API}/users/${editingUserId}/password`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ password })
      });

      const passData = await passRes.json().catch(() => ({}));

      if (!passRes.ok) {
        message.className = "alert alert-danger";
        message.textContent = passData.message || "could not reset the password";
        message.style.display = "block";
        return;
      }
    }

    // both worked: green message, close the panel, refresh the list
    message.className = "alert alert-success";
    message.textContent = password ? "user updated and password reset :)" : data.message;
    message.style.display = "block";
    closeEdit();
    loadUsers();

  } catch (err) {
    console.error(err);
    message.className = "alert alert-danger";
    message.textContent = "could not connect to server. is the backend running?";
    message.style.display = "block";
  }
});

// deletes a user after the admin confirms
async function deleteUser(userId) {
  if (!confirm("are you sure you want to delete this user? their events, reservations and ratings will also be deleted.")) return;

  const message = document.getElementById("message");

  try {
    const res = await fetch(`${API}/users/${userId}`, {
      method: "DELETE",
      credentials: "include"
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      // green success message
      message.className = "alert alert-success";
      message.textContent = data.message;
      loadUsers(); // refresh the list
    } else {
      // red error message
      message.className = "alert alert-danger";
      message.textContent = data.message || "could not delete the user";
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
  const user = await checkLogin("admin");
  if (!user) return; // already sent to another page

  currentUserId = user.ID; // remember who is logged in
  loadUsers();
}

loadPage();