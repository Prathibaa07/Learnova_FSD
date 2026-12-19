const API_URL = "https://learnova-backend-yx0a.onrender.com/api";

const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

let notifications = [];

const notificationList = document.getElementById("notificationList");

if (!token || role !== "STUDENT") {
    alert("Please login as Student.");
    window.location.href = "login.html";
}

// API request
async function apiRequest(url) {
    const response = await fetch(API_URL + url, {
        method: "GET",
        headers: {
            "Authorization": "Bearer " + token
        }
    });

    if (response.status === 401) {
        sessionStorage.clear();
        window.location.href = "login.html";
        throw new Error("Session expired. Please login again.");
    }

    if (!response.ok) {
        throw new Error("Unable to load notifications.");
    }

    return await response.json();
}

// Escape HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Load student profile
async function loadStudentProfile() {
    try {
        const student = await apiRequest("/student/dashboard");

        document.getElementById("studentName").textContent =
            student.fullName || "Student";

    } catch (error) {
        console.error(error);
    }
}

// Load notifications
async function loadNotifications() {
    try {
        notifications = await apiRequest("/student/notifications");

        updateSummary();
        displayNotifications();

    } catch (error) {
        notificationList.innerHTML = `
            <div class="empty-state">
                <i class="bi bi-exclamation-circle"></i>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;
    }
}

// Update summary
function updateSummary() {
    const total = notifications.length;

    const unread = notifications.filter(
        notification => notification.isRead !== true
    ).length;

    document.getElementById("totalCount").textContent = total;
    document.getElementById("unreadCount").textContent = unread;
}

// Display notifications
function displayNotifications() {
    const filter = document.getElementById("notificationFilter").value;

    const filtered = notifications.filter(notification => {
        if (filter === "UNREAD") {
            return notification.isRead !== true;
        }

        if (filter === "READ") {
            return notification.isRead === true;
        }

        return true;
    });

    if (filtered.length === 0) {
        notificationList.innerHTML = `
            <div class="empty-state">
                <i class="bi bi-bell-slash"></i>
                <p>No notifications available.</p>
            </div>
        `;
        return;
    }

    notificationList.innerHTML = filtered.map(notification => {
        const isRead = notification.isRead === true;

        return `
            <div class="notification-card ${isRead ? "" : "unread"}">

                <div class="notification-icon">
                    <i class="bi bi-bell-fill"></i>
                </div>

                <div class="notification-content">

                    <h5>${escapeHTML(notification.title)}</h5>

                    <p>${escapeHTML(notification.message)}</p>

                    <div class="notification-meta">
                        <span>
                            <i class="bi bi-clock"></i>
                            ${formatDate(notification.createdAt)}
                        </span>

                        <span class="${isRead ? "read-badge" : "unread-badge"}">
                            ${isRead ? "READ" : "UNREAD"}
                        </span>
                    </div>

                </div>

            </div>
        `;
    }).join("");
}

// Format date
function formatDate(date) {
    if (!date) return "Date unavailable";

    const parsed = new Date(date);

    if (isNaN(parsed.getTime())) return "Date unavailable";

    return parsed.toLocaleString();
}

// Filter notifications
document.getElementById("notificationFilter")
    .addEventListener("change", displayNotifications);

// Initialize page
async function initializePage() {
    await loadStudentProfile();
    await loadNotifications();
}

initializePage();
