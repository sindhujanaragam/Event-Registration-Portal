// Same-origin when served by the backend (http://localhost:5000), otherwise fall back to localhost:5000
const API = location.protocol.startsWith("http") ? "/api" : "http://localhost:5000/api";

/* ---------------- helpers ---------------- */

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
}

function formatDate(d) {
    const dt = new Date(d);
    return isNaN(dt) ? "" : dt.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function getToken(role) {
    return role === "admin" ? sessionStorage.getItem("adminToken") : localStorage.getItem("studentToken");
}

// fetch wrapper: adds the token, parses JSON, throws Error(message) on any non-2xx
async function api(path, { method = "GET", body, role } = {}) {
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const token = role ? getToken(role) : null;
    if (token) headers["Authorization"] = "Bearer " + token;

    let res;
    try {
        res = await fetch(API + path, {
            method,
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined
        });
    } catch (e) {
        throw new Error("Cannot reach the server. Is it running?");
    }

    let data = {};
    try { data = await res.json(); } catch (e) { /* empty body */ }

    if (res.status === 401 && role) {
        role === "admin" ? adminLogout() : logout();
        throw new Error(data.error || "Please log in again");
    }
    if (!res.ok) throw new Error(data.error || "Request failed (" + res.status + ")");
    return data;
}

function requireStudent() {
    if (!getToken("student")) { window.location.href = "login.html"; return false; }
    return true;
}
function requireAdmin() {
    if (!getToken("admin")) { window.location.href = "admin.html"; return false; }
    return true;
}

function logout() {
    ["studentToken", "studentId", "name", "email", "rollno", "eventId"].forEach((k) => localStorage.removeItem(k));
    window.location.href = "login.html";
}
function adminLogout() {
    sessionStorage.removeItem("adminToken");
    window.location.href = "admin.html";
}

/* ---------------- student ---------------- */

async function login() {
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const rollno = document.getElementById("rollno").value.trim();

    if (!email || !rollno) { alert("Please enter your email and roll number"); return; }

    try {
        const data = await api("/students/login", { method: "POST", body: { name, email, rollno } });
        localStorage.setItem("studentToken", data.token);
        localStorage.setItem("studentId", data.student._id);
        localStorage.setItem("name", data.student.name);
        localStorage.setItem("email", data.student.email);
        localStorage.setItem("rollno", data.student.rollno);
        window.location.href = "Dashboard.html";
    } catch (err) {
        alert(err.message);
    }
}

async function loadEvents() {
    if (!requireStudent()) return;
    const box = document.getElementById("events");

    try {
        const events = await api("/students/events", { role: "student" });

        if (events.length === 0) { box.innerHTML = "<p style='text-align:center'>No events yet.</p>"; return; }

        box.innerHTML = events.map((e) => `
            <div class="event-card">
                <h3>${escapeHtml(e.name)}</h3>
                <p>${escapeHtml(formatDate(e.date))} | ${escapeHtml(e.venue)}</p>
                <p>${escapeHtml(e.description)}</p>
                <p>👥 ${e.participantCount} registered</p>
                ${e.registered
                    ? `<button data-action="unregister" data-id="${escapeHtml(e._id)}">✅ Registered (tap to cancel)</button>`
                    : `<button data-action="register" data-id="${escapeHtml(e._id)}">Register</button>`}
            </div>`).join("");
    } catch (err) {
        box.innerHTML = "<p style='text-align:center;color:red'>" + escapeHtml(err.message) + "</p>";
    }
}

function setupDashboardClicks() {
    document.getElementById("events").addEventListener("click", async (ev) => {
        const btn = ev.target.closest("button[data-action]");
        if (!btn) return;
        const id = btn.dataset.id;

        if (btn.dataset.action === "register") {
            localStorage.setItem("eventId", id);
            window.location.href = "register.html";
        } else if (btn.dataset.action === "unregister") {
            if (!confirm("Cancel your registration for this event?")) return;
            try {
                await api("/students/register/" + encodeURIComponent(id), { method: "DELETE", role: "student" });
                loadEvents();
            } catch (err) { alert(err.message); }
        }
    });
}

function initRegisterPage() {
    if (!requireStudent()) return;
    if (!localStorage.getItem("eventId")) { window.location.href = "Dashboard.html"; return; }
    document.getElementById("name").value = localStorage.getItem("name") || "";
    document.getElementById("rollno").value = localStorage.getItem("rollno") || "";
    document.getElementById("email").value = localStorage.getItem("email") || "";
}

async function registerEvent() {
    const dept = document.getElementById("dept").value.trim();
    const msg = document.getElementById("msg");

    if (!dept) { alert("Please enter department ❗"); return; }

    try {
        await api("/students/register", {
            method: "POST",
            role: "student",
            body: { eventId: localStorage.getItem("eventId"), department: dept }
        });

        msg.innerText = "✅ Successfully Registered!";
        msg.style.color = "green";
        localStorage.removeItem("eventId");
        setTimeout(() => { window.location.href = "Dashboard.html"; }, 1500);
    } catch (err) {
        msg.innerText = "❌ " + err.message;
        msg.style.color = "red";
    }
}

/* ---------------- admin ---------------- */

function adminPage() { window.location = "admin.html"; }

async function adminLogin() {
    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;

    try {
        const data = await api("/admin/login", { method: "POST", body: { username, password } });
        sessionStorage.setItem("adminToken", data.token);
        window.location.href = "admin_dashboard.html";
    } catch (err) {
        alert(err.message);
    }
}

let adminEvents = [];     // cached list, so buttons only need an id
let editingId = null;

async function loadAdminEvents() {
    if (!requireAdmin()) return;
    const box = document.getElementById("adminEvents");

    try {
        adminEvents = await api("/admin/events", { role: "admin" });

        box.innerHTML = adminEvents.map((e) => `
            <div class="event-card">
                <h3>${escapeHtml(e.name)}</h3>
                <p>${escapeHtml(formatDate(e.date))} | ${escapeHtml(e.venue)}</p>
                <p>👥 Registered: ${e.participants.length}</p>
                <button data-action="details" data-id="${escapeHtml(e._id)}">View Details</button>
                <button data-action="edit" data-id="${escapeHtml(e._id)}">Edit</button>
                <button data-action="delete" data-id="${escapeHtml(e._id)}">Delete</button>
            </div>`).join("") || "<p style='text-align:center'>No events yet.</p>";
    } catch (err) {
        box.innerHTML = "<p style='text-align:center;color:red'>" + escapeHtml(err.message) + "</p>";
    }
}

function setupAdminClicks() {
    document.getElementById("adminEvents").addEventListener("click", (ev) => {
        const btn = ev.target.closest("button[data-action]");
        if (!btn) return;
        const id = btn.dataset.id;
        const action = btn.dataset.action;
        if (action === "details") showEventDetails(id);
        else if (action === "edit") startEdit(id);
        else if (action === "delete") deleteEvent(id);
    });
}

function readEventForm() {
    return {
        name: document.getElementById("ename").value.trim(),
        date: document.getElementById("date").value,
        venue: document.getElementById("venue").value.trim(),
        description: document.getElementById("desc").value.trim()
    };
}

function resetEventForm() {
    editingId = null;
    ["ename", "date", "venue", "desc"].forEach((id) => (document.getElementById(id).value = ""));
    document.getElementById("formTitle").innerText = "Add New Event ✨";
    document.getElementById("saveBtn").innerText = "Add Event";
    document.getElementById("cancelBtn").style.display = "none";
}

async function addEvent() {
    const body = readEventForm();
    if (!body.name || !body.date || !body.venue) { alert("Name, date and venue are required"); return; }

    try {
        if (editingId) {
            await api("/admin/updateEvent/" + encodeURIComponent(editingId), { method: "PUT", role: "admin", body });
            alert("Event updated");
        } else {
            await api("/admin/addEvent", { method: "POST", role: "admin", body });
            alert("Event added");
        }
        resetEventForm();
        loadAdminEvents();
    } catch (err) {
        alert(err.message);
    }
}

function startEdit(id) {
    const e = adminEvents.find((x) => x._id === id);
    if (!e) return;
    editingId = id;
    document.getElementById("ename").value = e.name;
    document.getElementById("date").value = String(e.date).slice(0, 10);
    document.getElementById("venue").value = e.venue;
    document.getElementById("desc").value = e.description || "";
    document.getElementById("formTitle").innerText = "Edit Event ✏️";
    document.getElementById("saveBtn").innerText = "Save Changes";
    document.getElementById("cancelBtn").style.display = "inline-block";
    window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteEvent(id) {
    if (!confirm("Delete this event? Registrations for it will be removed.")) return;
    try {
        await api("/admin/deleteEvent/" + encodeURIComponent(id), { method: "DELETE", role: "admin" });
        document.getElementById("eventDetails").innerHTML = "";
        loadAdminEvents();
    } catch (err) {
        alert(err.message);
    }
}

async function getStudentCount() {
    if (!getToken("admin")) return;
    try {
        const data = await api("/admin/studentsCount", { role: "admin" });
        document.getElementById("count").innerText = "Total Students: " + data.totalStudents;
    } catch (err) {
        document.getElementById("count").innerText = "";
    }
}

function showEventDetails(id) {
    const event = adminEvents.find((x) => x._id === id);
    if (!event) return;

    let html = `
        <h3>${escapeHtml(event.name)}</h3>
        <p>📅 ${escapeHtml(formatDate(event.date))}</p>
        <p>📍 ${escapeHtml(event.venue)}</p>
        <h4>👥 Total Students Registered: ${event.participants.length}</h4>`;

    if (event.participants.length === 0) {
        html += "<p>No students registered yet</p>";
    } else {
        html += `
        <table border="1" style="width:100%; margin-top:15px; border-collapse: collapse;">
            <tr style="background:#ffd6e8;">
                <th>S.No</th><th>Name</th><th>Roll No</th><th>Dept</th>
            </tr>
            ${event.participants.map((s, i) => `
            <tr>
                <td>${i + 1}</td>
                <td>${escapeHtml(s.name)}</td>
                <td>${escapeHtml(s.rollno)}</td>
                <td>${escapeHtml(s.department || "-")}</td>
            </tr>`).join("")}
        </table>`;
    }

    document.getElementById("eventDetails").innerHTML = html;
}
