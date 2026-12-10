const API = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://localhost:5000/api"
    : `${window.location.origin}/api`;

async function apiRequest(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    const adminKey = sessionStorage.getItem("adminKey");
    if (adminKey) headers["x-admin-key"] = adminKey;

    const response = await fetch(`${API}${path}`, { ...options, headers });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`);
    return data;
}

async function login() {
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const rollno = document.getElementById("rollno").value.trim();

    if (!name || !email || !rollno) {
        alert("Please enter name, email and roll number");
        return;
    }

    try {
        const data = await apiRequest("/students/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, rollno })
        });

        sessionStorage.setItem("studentId", data._id);
        sessionStorage.setItem("name", data.name);
        sessionStorage.setItem("email", data.email);
        sessionStorage.setItem("rollno", data.rollno);
        window.location.assign(new URL("Dashboard.html", window.location.href));
    } catch (error) {
        alert(`Login failed: ${error.message}. Check that the API and database are running.`);
    }
}

async function loadEvents() {
    try {
        const events = await apiRequest("/students/events");
        const container = document.getElementById("events");
        container.replaceChildren();
        events.forEach(event => {
            const card = document.createElement("div");
            card.className = "event-card";
            const title = document.createElement("h3");
            title.textContent = event.name;
            const details = document.createElement("p");
            details.textContent = `${event.date} | ${event.venue}`;
            const description = document.createElement("p");
            description.textContent = event.description;
            const button = document.createElement("button");
            button.textContent = "Register";
            button.addEventListener("click", () => goRegister(event._id));
            card.append(title, details, description, button);
            container.appendChild(card);
        });
    } catch (error) {
        alert(`Unable to load events: ${error.message}`);
    }
}

function goRegister(id) {
    sessionStorage.setItem("eventId", id);
    window.location.assign(new URL("register.html", window.location.href));
}

async function registerEvent() {
    const dept = document.getElementById("dept").value.trim();
    const msg = document.getElementById("msg");
    if (!dept) {
        msg.textContent = "Please enter department";
        msg.style.color = "red";
        return;
    }
    if (!sessionStorage.getItem("studentId") || !sessionStorage.getItem("eventId")) {
        msg.textContent = "Student or event session is missing. Please login again.";
        msg.style.color = "red";
        return;
    }

    try {
        await apiRequest("/students/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                studentId: sessionStorage.getItem("studentId"),
                eventId: sessionStorage.getItem("eventId"),
                department: dept
            })
        });
        msg.textContent = "Successfully Registered!";
        msg.style.color = "green";
        setTimeout(() => window.location.assign(new URL("Dashboard.html", window.location.href)), 1500);
    } catch (error) {
        msg.textContent = error.message;
        msg.style.color = "red";
    }
}

async function adminLogin() {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    if (!username || !password) {
        alert("Please enter username and password");
        return;
    }

    try {
        const data = await apiRequest("/admin/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });
        sessionStorage.setItem("adminKey", data.adminKey);
        window.location.assign(new URL("admin_dashboard.html", window.location.href));
    } catch (error) {
        alert(`Admin login failed: ${error.message}`);
    }
}

async function addEvent() {
    const name = document.getElementById("ename").value.trim();
    const date = document.getElementById("date").value.trim();
    const venue = document.getElementById("venue").value.trim();
    const description = document.getElementById("desc").value.trim();
    if (!name || !date || !venue) {
        alert("Event name, date and venue are required");
        return;
    }
    try {
        await apiRequest("/admin/addEvent", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, date, venue, description })
        });
        alert("Event Added Successfully");
        document.getElementById("ename").value = "";
        document.getElementById("date").value = "";
        document.getElementById("venue").value = "";
        document.getElementById("desc").value = "";
        await loadAdminEvents();
        await getStudentCount();
    } catch (error) {
        alert(error.message);
    }
}

async function loadAdminEvents() {
    if (!sessionStorage.getItem("adminKey")) {
        window.location.assign(new URL("admin.html", window.location.href));
        return;
    }
    try {
        const events = await apiRequest("/admin/events");
        const container = document.getElementById("adminEvents");
        container.replaceChildren();
        events.forEach(event => {
            const card = document.createElement("div");
            card.className = "event-card";
            const title = document.createElement("h3");
            title.textContent = event.name;
            const details = document.createElement("p");
            details.textContent = `${event.date} | ${event.venue}`;
            const count = document.createElement("p");
            count.textContent = `Registered: ${event.participants.length}`;
            const viewButton = document.createElement("button");
            viewButton.textContent = "View Details";
            viewButton.addEventListener("click", () => showEventDetails(event));
            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.addEventListener("click", () => deleteEvent(event._id));
            card.append(title, details, count, viewButton, deleteButton);
            container.appendChild(card);
        });
    } catch (error) {
        if (error.message === "Unauthorized") sessionStorage.removeItem("adminKey");
        alert(error.message);
    }
}

async function deleteEvent(id) {
    if (!confirm("Delete this event?")) return;
    try {
        await apiRequest(`/admin/deleteEvent/${encodeURIComponent(id)}`, { method: "DELETE" });
        await loadAdminEvents();
        await getStudentCount();
    } catch (error) {
        alert(error.message);
    }
}

function adminPage() {
    window.location.assign(new URL("admin.html", window.location.href));
}

async function getStudentCount() {
    if (!sessionStorage.getItem("adminKey")) return;
    try {
        const data = await apiRequest("/admin/studentsCount");
        document.getElementById("count").textContent = `Total Students: ${data.count}`;
    } catch (error) {
        alert(error.message);
    }
}

function showEventDetails(event) {
    const container = document.getElementById("eventDetails");
    container.replaceChildren();
    const title = document.createElement("h3");
    title.textContent = event.name;
    const date = document.createElement("p");
    date.textContent = `Date: ${event.date}`;
    const venue = document.createElement("p");
    venue.textContent = `Venue: ${event.venue}`;
    const total = document.createElement("h4");
    total.textContent = `Total Students Registered: ${event.participants.length}`;
    container.append(title, date, venue, total);
    if (event.participants.length === 0) {
        const empty = document.createElement("p");
        empty.textContent = "No students registered yet";
        container.appendChild(empty);
        return;
    }
    const table = document.createElement("table");
    table.border = "1";
    const row = table.insertRow();
    ["S.No", "Name", "Roll No"].forEach(text => row.insertCell().textContent = text);
    event.participants.forEach((student, index) => {
        const participantRow = table.insertRow();
        participantRow.insertCell().textContent = index + 1;
        participantRow.insertCell().textContent = student.name;
        participantRow.insertCell().textContent = student.rollno;
    });
    container.appendChild(table);
}
