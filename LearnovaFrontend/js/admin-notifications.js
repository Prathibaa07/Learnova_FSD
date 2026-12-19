
const API_URL = "https://learnova-backend-yx0a.onrender.com/api";

const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

let notifications = [];
let students = [];
let editingNotificationId = null;

const form = document.getElementById("notificationForm");
const messageBox = document.getElementById("messageBox");
const tableBody = document.getElementById("notificationTableBody");

if (!token || role !== "ADMIN") {
    alert("Please login as Admin.");
    window.location.href = "login.html";
}

// API helper
async function apiRequest(url, options = {}) {
    const response = await fetch(API_URL + url, {
        ...options,
        headers: {
            Authorization: "Bearer " + token,
            ...(options.headers || {})
        }
    });

    if (response.status === 401) {
        sessionStorage.clear();
        window.location.href = "login.html";
        throw new Error("Session expired. Please login again.");
    }

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Request failed.");
    }

    if (response.status === 204) return null;

    const text = await response.text();
    return text ? JSON.parse(text) : null;
}

// Display messages
function showMessage(message, type = "success") {
    messageBox.innerHTML = `
        <div class="alert alert-${type} alert-dismissible fade show">
            ${escapeHTML(message)}
            <button type="button" class="btn-close"
                data-bs-dismiss="alert"></button>
        </div>
    `;
}

// Prevent HTML injection
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Load students
async function loadStudents() {
    try {
        students = await apiRequest("/students") || [];

        const studentSelect = document.getElementById("studentId");

        studentSelect.innerHTML = '<option value="">Select Student</option>';

        students.forEach(student => {
            const option = document.createElement("option");

            // Student profile ID is different from User ID.
            const userId = student.user?.id;

            option.value = userId || "";
            option.textContent =
                `${student.fullName} (${student.email})`;

            if (!userId) {
                option.disabled = true;
            }

            studentSelect.appendChild(option);
        });

    } catch (error) {
        showMessage("Could not load students: " + error.message, "danger");
    }
}

// Load notifications
async function loadNotifications() {
    try {
        notifications = await apiRequest("/notifications") || [];
        displayNotifications();
        updateStatistics();

    } catch (error) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-danger">
                    ${escapeHTML(error.message)}
                </td>
            </tr>
        `;
    }
}

// Display notification table
function displayNotifications() {
    const search = document.getElementById("searchNotification")
        .value.toLowerCase();

    const status = document.getElementById("statusFilter").value;

    const filtered = notifications.filter(notification => {
        const recipient = notification.targetUser?.username || "Student";

        const matchesSearch =
            (notification.title || "").toLowerCase().includes(search) ||
            (notification.message || "").toLowerCase().includes(search) ||
            recipient.toLowerCase().includes(search);

        const matchesStatus =
            status === "ALL" ||
            (status === "READ" && notification.isRead === true) ||
            (status === "UNREAD" && notification.isRead !== true);

        return matchesSearch && matchesStatus;
    });

    if (filtered.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-muted">
                    No notifications found.
                </td>
            </tr>
        `;
        return;
    }

    tableBody.innerHTML = filtered.map(notification => {
        const recipient = notification.targetUser
            ? notification.targetUser.username || notification.targetUser.email || "Student"
            : "All / General";

        const isRead = notification.isRead === true;

        return `
            <tr>
                <td>${notification.id}</td>
                <td>${escapeHTML(notification.title)}</td>
                <td>${escapeHTML(notification.message)}</td>
                <td>${escapeHTML(recipient)}</td>
                <td>
                    <span class="status-badge ${isRead ? "status-read" : "status-unread"}">
                        ${isRead ? "Read" : "Unread"}
                    </span>
                </td>
                <td>${formatDate(notification.createdAt)}</td>
                <td>
                    <button class="action-btn edit-btn"
                        onclick="editNotification(${notification.id})">
                        <i class="bi bi-pencil"></i>
                    </button>

                    <button class="action-btn delete-btn"
                        onclick="deleteNotification(${notification.id})">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}

// Update statistics
function updateStatistics() {
    const total = notifications.length;
    const read = notifications.filter(n => n.isRead === true).length;
    const unread = total - read;

    document.getElementById("totalNotifications").textContent = total;
    document.getElementById("readNotifications").textContent = read;
    document.getElementById("unreadNotifications").textContent = unread;
}

// Date formatting
function formatDate(date) {
    if (!date) return "-";

    const parsed = new Date(date);

    if (isNaN(parsed.getTime())) return "-";

    return parsed.toLocaleString();
}

// Show or hide student selection
document.getElementById("targetType").addEventListener("change", function () {
    const studentField = document.getElementById("studentField");

    studentField.style.display =
        this.value === "SINGLE" ? "block" : "none";
});

// Create or update notification
form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const title = document.getElementById("title").value.trim();
    const message = document.getElementById("message").value.trim();
    const targetType = document.getElementById("targetType").value;
    const userId = document.getElementById("studentId").value;

    if (!title || !message) {
        showMessage("Please enter title and message.", "warning");
        return;
    }

    if (!editingNotificationId && targetType === "SINGLE" && !userId) {
        showMessage("Please select a student.", "warning");
        return;
    }

    try {
        const button = document.getElementById("submitBtn");
        button.disabled = true;

        if (editingNotificationId) {
            const existing = notifications.find(
                n => n.id === editingNotificationId
            );

            const payload = {
                title,
                message,
                isRead: existing?.isRead ?? false
            };

            await apiRequest(`/notifications/${editingNotificationId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            showMessage("Notification updated successfully.");

        } else {
            const recipients = targetType === "ALL"
                ? students.map(student => student.user?.id).filter(Boolean)
                : [Number(userId)];

            if (recipients.length === 0) {
                throw new Error("No linked student user accounts were found.");
            }

            // Create one notification for each selected student.
            for (const recipientId of recipients) {
                const payload = {
                    title,
                    message,
                    isRead: false,
                    targetUser: { id: recipientId }
                };

                await apiRequest("/notifications", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });
            }

            showMessage(
                targetType === "ALL"
                    ? "Notification sent to all linked students."
                    : "Notification sent successfully."
            );
        }

        resetForm();
        await loadNotifications();

    } catch (error) {
        showMessage(error.message, "danger");
    } finally {
        document.getElementById("submitBtn").disabled = false;
    }
});

// Edit notification
function editNotification(id) {
    const notification = notifications.find(n => n.id === id);

    if (!notification) return;

    editingNotificationId = id;

    document.getElementById("notificationId").value = id;
    document.getElementById("title").value = notification.title || "";
    document.getElementById("message").value = notification.message || "";

    document.getElementById("targetType").value = "SINGLE";
    document.getElementById("targetType").disabled = true;
    document.getElementById("studentField").style.display = "none";

    document.getElementById("submitBtn").innerHTML =
        '<i class="bi bi-check-circle"></i> Update Notification';

    document.getElementById("cancelEditBtn").style.display = "inline-block";

    form.scrollIntoView({ behavior: "smooth" });
}

// Delete notification
async function deleteNotification(id) {
    if (!confirm("Are you sure you want to delete this notification?")) {
        return;
    }

    try {
        await apiRequest(`/notifications/${id}`, {
            method: "DELETE"
        });

        showMessage("Notification deleted successfully.");
        await loadNotifications();

    } catch (error) {
        showMessage(error.message, "danger");
    }
}

// Reset form
function resetForm() {
    form.reset();

    editingNotificationId = null;

    document.getElementById("notificationId").value = "";
    document.getElementById("targetType").disabled = false;
    document.getElementById("studentField").style.display = "none";

    document.getElementById("submitBtn").innerHTML =
        '<i class="bi bi-send"></i> Send Notification';

    document.getElementById("cancelEditBtn").style.display = "none";
}

// Cancel edit
document.getElementById("cancelEditBtn").addEventListener("click", resetForm);

// Search
document.getElementById("searchNotification")
    .addEventListener("input", displayNotifications);

// Filter
document.getElementById("statusFilter")
    .addEventListener("change", displayNotifications);

// Initial loading
async function initializePage() {
    await loadStudents();
    await loadNotifications();
}

initializePage();
