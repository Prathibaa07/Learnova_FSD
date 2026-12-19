
const API_URL = "https://learnova-backend-yx0a.onrender.com/api";

const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");
const username = sessionStorage.getItem("username");

// Check Admin authentication
if (!token || role !== "ADMIN") {
    alert("Please login as Admin.");
    window.location.href = "login.html";
    throw new Error("Admin authentication required");
}

document.getElementById("adminName").innerText = username || "Admin";

// Common API function

async function fetchAPI(endpoint, options = {}) {
    const headers = {
        "Authorization": `Bearer ${token}`,
        ...options.headers
    };

    // Do not set Content-Type for FormData
    if (!(options.body instanceof FormData) && options.body) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers
    });

    const text = await response.text();

    let data = {};
    try {
        data = text ? JSON.parse(text) : {};
    } catch {
        data = { message: text };
    }

    if (response.status === 401) {
        sessionStorage.clear();
        window.location.replace("login.html");
        throw new Error("Session expired. Please login again.");
    }

    if (!response.ok) {
        throw new Error(data.message || `HTTP ${response.status}`);
    }

    return data;
}


// Load Dashboard

// Load Dashboard
async function loadDashboard() {

    const studentElement = document.getElementById("studentCount");
    const subjectElement = document.getElementById("subjectCount");
    const attendanceElement = document.getElementById("attendanceCount");
    const marksElement = document.getElementById("marksCount");
    const content = document.getElementById("contentSection");

    // Show loading
    studentElement.innerText = "Loading...";
    subjectElement.innerText = "Loading...";
    attendanceElement.innerText = "Loading...";
    marksElement.innerText = "Loading...";

    const endpoints = [
        { url: "/students", element: studentElement, name: "Students" },
        { url: "/subjects", element: subjectElement, name: "Subjects" },
        { url: "/attendance", element: attendanceElement, name: "Attendance" },
        { url: "/marks", element: marksElement, name: "Marks" }
    ];

    const results = await Promise.allSettled(
        endpoints.map(item => fetchAPI(item.url))
    );

    const errors = [];

    results.forEach((result, index) => {

        const item = endpoints[index];

        if (result.status === "fulfilled") {

            const records = result.value;

            if (Array.isArray(records)) {
                item.element.innerText = records.length;
            } else {
                item.element.innerText = "Error";
                errors.push(item.name + ": Unexpected API response");
            }

        } else {

            item.element.innerText = "Error";

            errors.push(
                item.name + ": " + result.reason.message
            );

            console.error(item.name + " API Error:", result.reason);
        }
    });

    if (content) {
        if (errors.length > 0) {
            content.innerHTML = `
                <div class="alert alert-warning">
                    <h5>Some dashboard data could not be loaded.</h5>
                    <ul>
                        ${errors.map(error => `<li>${error}</li>`).join("")}
                    </ul>
                </div>
            `;
        } else {
            content.innerHTML = "";
        }
    }
}


// Sidebar Navigation
async function showSection(section) {

    const content = document.getElementById("contentSection");
    const dashboard = document.getElementById("dashboardSection");

    if (section === "dashboard") {
        dashboard.style.display = "block";
        content.innerHTML = "";
        loadDashboard();
        return;
    }

    dashboard.style.display = "none";

    // REPORTS AND ANALYTICS
    if (section === "reports") {

        try {

            const [students, subjects, attendance, marks] =
                await Promise.all([
                    fetchAPI("/students"),
                    fetchAPI("/subjects"),
                    fetchAPI("/attendance"),
                    fetchAPI("/marks")
                ]);

            const present = attendance.filter(
                a => a.status === "PRESENT"
            ).length;

            const absent = attendance.filter(
                a => a.status === "ABSENT"
            ).length;

            const leave = attendance.filter(
                a => a.status === "LEAVE"
            ).length;

            const percentage = attendance.length > 0
                ? ((present / attendance.length) * 100).toFixed(2)
                : 0;

            const totalMarks = marks.reduce(
                (sum, m) => sum + Number(m.obtainedMarks || 0),
                0
            );

            content.innerHTML = `
                <h4 class="mb-4">Reports & Analytics</h4>

                <div class="row g-3">

                    <div class="col-md-3">
                        <div class="card shadow p-3">
                            <h6>Total Students</h6>
                            <h2>${students.length}</h2>
                        </div>
                    </div>

                    <div class="col-md-3">
                        <div class="card shadow p-3">
                            <h6>Total Subjects</h6>
                            <h2>${subjects.length}</h2>
                        </div>
                    </div>

                    <div class="col-md-3">
                        <div class="card shadow p-3">
                            <h6>Attendance Records</h6>
                            <h2>${attendance.length}</h2>
                        </div>
                    </div>

                    <div class="col-md-3">
                        <div class="card shadow p-3">
                            <h6>Marks Records</h6>
                            <h2>${marks.length}</h2>
                        </div>
                    </div>

                </div>

                <div class="card shadow p-4 mt-4">
                    <h5>Attendance Summary</h5>

                    <p class="text-success">
                        Present: ${present}
                    </p>

                    <p class="text-danger">
                        Absent: ${absent}
                    </p>

                    <p class="text-warning">
                        Leave: ${leave}
                    </p>

                    <h5>Attendance Percentage: ${percentage}%</h5>
                </div>

                <div class="card shadow p-4 mt-4">
                    <h5>Academic Performance</h5>
                    <h3>${totalMarks}</h3>
                    <p>Total Obtained Marks</p>
                </div>

                <div class="card shadow p-3 mt-4" style="max-width: 450px;">
                    <h5>Attendance Chart</h5>
                    <div style="height: 250px;">
                        <canvas id="attendanceChart"></canvas>
                    </div>
                </div>
            `;

            new Chart(document.getElementById("attendanceChart"), {
                type: "doughnut",

                data: {
                    labels: ["Present", "Absent", "Leave"],

                    datasets: [{
                        data: [present, absent, leave]
                    }]
                },

                options: {
                    responsive: true,
                    maintainAspectRatio: false
                }
            });

        } catch (error) {

            content.innerHTML = `
                <div class="alert alert-danger">
                    ${error.message}
                </div>
            `;
        }

        return;
    }

    // NOTIFICATIONS MANAGEMENT
    if (section === "notifications") {

        try {
            const notifications = await fetchAPI("/notifications");

            content.innerHTML = `
                <div class="d-flex justify-content-between mb-3">
                    <h4>Notifications Management</h4>

                    <button class="btn btn-primary"
                        onclick="showAddNotificationForm()">
                        + Send Notification
                    </button>
                </div>

                <div class="card shadow p-3">
                    <h5>All Notifications (${notifications.length})</h5>

                    <div class="table-responsive mt-3">
                        <table class="table table-bordered">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Title</th>
                                    <th>Message</th>
                                    <th>Created At</th>
                                </tr>
                            </thead>

                            <tbody>
                                ${notifications.map(n => `
                                    <tr>
                                        <td>${n.id}</td>
                                        <td>${n.title || ""}</td>
                                        <td>${n.message || ""}</td>
                                        <td>${n.createdAt || ""}</td>
                                    </tr>
                                `).join("")}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;

        } catch (error) {
            content.innerHTML =
                `<div class="alert alert-danger">${error.message}</div>`;
        }

        return;
    }

    // STUDENT MANAGEMENT
    if (section === "students") {

        try {
            const students = await fetchAPI("/students");

            content.innerHTML = `
                <h4 class="mb-3">Student Management</h4>

                <div class="card shadow p-3">

                    <div class="d-flex justify-content-between mb-3">
                        <h5>All Students</h5>

                        <button class="btn btn-primary"
                            onclick="showAddStudentForm()">
                            + Add Student
                        </button>
                    </div>

                    <div id="addStudentForm"></div>

                    <input type="text"
                        id="studentSearch"
                        class="form-control mb-3"
                        placeholder="Search students...">

                    <div class="table-responsive">
                        <table class="table table-bordered">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Department</th>
                                    <th>Year</th>
                                </tr>
                            </thead>
                            <tbody id="studentTable"></tbody>
                        </table>
                    </div>
                </div>
            `;

            function displayStudents(list) {

                document.getElementById("studentTable").innerHTML =
                    list.map(student => `
                        <tr>
                            <td>${student.id}</td>
                            <td>${student.fullName || ""}</td>
                            <td>${student.email || ""}</td>
                            <td>${student.department || ""}</td>
                            <td>${student.yearOfStudy || ""}</td>
                        </tr>
                    `).join("");
            }

            displayStudents(students);

            document.getElementById("studentSearch")
                .addEventListener("input", function() {

                    const search = this.value.toLowerCase();

                    const filtered = students.filter(student =>
                        (student.fullName || "").toLowerCase().includes(search)
                    );

                    displayStudents(filtered);
                });

        } catch (error) {
            content.innerHTML =
                `<div class="alert alert-danger">${error.message}</div>`;
        }

        return;
    }

    // ATTENDANCE MANAGEMENT
    if (section === "attendance") {

        try {
            const attendance = await fetchAPI("/attendance");

            content.innerHTML = `
                <h4 class="mb-3">Attendance Management</h4>

                <div class="card shadow p-3">
                    <h5>Total Attendance Records: ${attendance.length}</h5>

                    <div class="table-responsive mt-3">
                        <table class="table table-bordered">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Student ID</th>
                                    <th>Subject ID</th>
                                    <th>Date</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                ${attendance.map(record => `
                                    <tr>
                                        <td>${record.id}</td>
                                        <td>${record.studentId ?? ""}</td>
                                        <td>${record.subjectId ?? ""}</td>
                                        <td>${record.attendanceDate ?? ""}</td>
                                        <td>
                                            <span class="badge ${
                                                record.status === "PRESENT"
                                                ? "bg-success"
                                                : record.status === "ABSENT"
                                                ? "bg-danger"
                                                : "bg-warning"
                                            }">
                                                ${record.status}
                                            </span>
                                        </td>
                                    </tr>
                                `).join("")}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;

        } catch (error) {
            content.innerHTML =
                `<div class="alert alert-danger">${error.message}</div>`;
        }

        return;
    }
    
    
    // SUBJECT MANAGEMENT
    if (section === "subjects") {

        try {
            const subjects = await fetchAPI("/subjects");

            content.innerHTML = `
                <div class="d-flex justify-content-between mb-3">
                    <h4>Subject Management</h4>

                    <button class="btn btn-primary"
                        onclick="showAddSubjectForm()">
                        + Add Subject
                    </button>
                </div>

                <div class="card shadow p-3">
                    <h5>All Subjects (${subjects.length})</h5>

                    <div class="table-responsive mt-3">
                        <table class="table table-bordered">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Subject Code</th>
                                    <th>Subject Name</th>
                                    <th>Department</th>
                                    <th>Semester</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                ${subjects.map(subject => `
                                    <tr>
                                        <td>${subject.id}</td>
                                        <td>${subject.subjectCode}</td>
                                        <td>${subject.subjectName}</td>
                                        <td>${subject.department || ""}</td>
                                        <td>${subject.semester || ""}</td>
                                        <td>
                                            <button class="btn btn-warning btn-sm"
                                                onclick="editSubject(${subject.id})">
                                                Edit
                                            </button>

                                            <button class="btn btn-danger btn-sm"
                                                onclick="deleteSubject(${subject.id})">
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                `).join("")}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;

        } catch (error) {
            content.innerHTML =
                `<div class="alert alert-danger">${error.message}</div>`;
        }

        return;
    }


    // MARKS MANAGEMENT
    if (section === "marks") {

        try {
            const marks = await fetchAPI("/marks");

            content.innerHTML = `
                <h4 class="mb-3">Marks & Grades</h4>

                <div class="card shadow p-3">
                    <h5>Total Marks Records: ${marks.length}</h5>

                    <table class="table table-bordered mt-3">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Student ID</th>
                                <th>Subject ID</th>
                                <th>Exam</th>
                                <th>Total Marks</th>
                                <th>Obtained Marks</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${marks.map(mark => `
                                <tr>
                                    <td>${mark.id}</td>
                                    <td>${mark.studentId ?? ""}</td>
                                    <td>${mark.subjectId ?? ""}</td>
                                    <td>${mark.examName || ""}</td>
                                    <td>${mark.totalMarks}</td>
                                    <td>${mark.obtainedMarks}</td>
                                </tr>
                            `).join("")}
                        </tbody>
                    </table>
                </div>
            `;

        } catch (error) {
            content.innerHTML =
                `<div class="alert alert-danger">${error.message}</div>`;
        }

        return;
    }

    // OTHER MODULES
    const titles = {
        attendance: "Attendance Management",
        subjects: "Subject Management",
        notifications: "Notifications",
        reports: "Reports"
    };

    content.innerHTML = `
        <div class="card shadow p-3">
            <h4>${titles[section] || "Dashboard"}</h4>
            <p class="text-muted mt-3">
                This module will be connected next.
            </p>
        </div>
    `;
}

// ADD STUDENT FORM
function showAddStudentForm() {

    document.getElementById("addStudentForm").innerHTML = `
        <div class="card shadow p-3 mb-4">

            <h5>Add New Student</h5>

            <form id="newStudentForm">

                <input type="text" id="newFullName"
                    class="form-control mb-3"
                    placeholder="Full Name" required>

                <input type="email" id="newEmail"
                    class="form-control mb-3"
                    placeholder="Email" required>

                <input type="text" id="newDepartment"
                    class="form-control mb-3"
                    placeholder="Department" required>

                <input type="number" id="newYear"
                    class="form-control mb-3"
                    placeholder="Year of Study"
                    min="1" required>

                <button class="btn btn-success" type="submit">
                    Save Student
                </button>

                <button class="btn btn-secondary" type="button"
                    onclick="document.getElementById('addStudentForm').innerHTML=''">
                    Cancel
                </button>

            </form>
        </div>
    `;

    document.getElementById("newStudentForm")
        .addEventListener("submit", async function(e) {

            e.preventDefault();

            const student = {
                fullName: document.getElementById("newFullName").value,
                email: document.getElementById("newEmail").value,
                department: document.getElementById("newDepartment").value,
                yearOfStudy: Number(document.getElementById("newYear").value)
            };

            try {
                await fetchAPI("/students", {
                    method: "POST",
                    body: JSON.stringify(student)
                });

                alert("Student added successfully!");

                showSection("students");

            } catch (error) {
                alert("Error: " + error.message);
            }
        });
}

async function showAddSubjectForm() {

    const content = document.getElementById("contentSection");

    content.innerHTML = `
        <h4 class="mb-3">Add New Subject</h4>

        <div class="card shadow p-4">

            <form id="subjectForm">

                <div class="mb-3">
                    <label>Subject Code</label>
                    <input type="text" id="subjectCode"
                        class="form-control" required>
                </div>

                <div class="mb-3">
                    <label>Subject Name</label>
                    <input type="text" id="subjectName"
                        class="form-control" required>
                </div>

                <div class="mb-3">
                    <label>Department</label>
                    <input type="text" id="department"
                        class="form-control">
                </div>

                <div class="mb-3">
                    <label>Semester</label>
                    <input type="number" id="semester"
                        class="form-control" min="1" required>
                </div>

                <button type="submit" class="btn btn-success">
                    Save Subject
                </button>

                <button type="button" class="btn btn-secondary"
                    onclick="showSection('subjects')">
                    Cancel
                </button>

            </form>
        </div>
    `;

    document.getElementById("subjectForm")
        .addEventListener("submit", async function(e) {

            e.preventDefault();

            const subject = {
                subjectCode: document.getElementById("subjectCode").value,
                subjectName: document.getElementById("subjectName").value,
                department: document.getElementById("department").value,
                semester: parseInt(document.getElementById("semester").value)
            };

            try {
                await fetchAPI("/subjects", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(subject)
                });

                alert("Subject added successfully!");

                showSection("subjects");

            } catch (error) {
                alert(error.message);
            }
        });
}


async function editSubject(id) {

    try {
        const subject = await fetchAPI("/subjects/" + id);
        const content = document.getElementById("contentSection");

        content.innerHTML = `
            <h4>Edit Subject</h4>

            <div class="card shadow p-4">
                <form id="editSubjectForm">

                    <input type="text" id="editSubjectCode"
                        class="form-control mb-3"
                        value="${subject.subjectCode}" required>

                    <input type="text" id="editSubjectName"
                        class="form-control mb-3"
                        value="${subject.subjectName}" required>

                    <input type="text" id="editDepartment"
                        class="form-control mb-3"
                        value="${subject.department || ""}">

                    <input type="number" id="editSemester"
                        class="form-control mb-3"
                        value="${subject.semester || ""}"
                        min="1" required>

                    <button class="btn btn-success">
                        Update Subject
                    </button>

                    <button type="button" class="btn btn-secondary"
                        onclick="showSection('subjects')">
                        Cancel
                    </button>
                </form>
            </div>
        `;

        document.getElementById("editSubjectForm")
            .addEventListener("submit", async function(e) {

                e.preventDefault();

                const updatedSubject = {
                    subjectCode: document.getElementById("editSubjectCode").value,
                    subjectName: document.getElementById("editSubjectName").value,
                    department: document.getElementById("editDepartment").value,
                    semester: Number(document.getElementById("editSemester").value)
                };

                try {
                    await fetchAPI("/subjects/" + id, {
                        method: "PUT",
                        body: JSON.stringify(updatedSubject)
                    });

                    alert("Subject updated successfully!");
                    showSection("subjects");

                } catch (error) {
                    alert(error.message);
                }
            });

    } catch (error) {
        alert(error.message);
    }
}

async function deleteSubject(id) {

    if (!confirm("Are you sure you want to delete this subject?")) {
        return;
    }

    try {
        await fetchAPI("/subjects/" + id, {
            method: "DELETE"
        });

        alert("Subject deleted successfully!");
        showSection("subjects");

    } catch (error) {
        alert(error.message);
    }
}


async function showAddNotificationForm() {

    const content = document.getElementById("contentSection");

    content.innerHTML = `
        <h4 class="mb-3">Send Notification</h4>

        <div class="card shadow p-4">

            <form id="notificationForm">

                <div class="mb-3">
                    <label>Notification Title</label>
                    <input type="text" id="notificationTitle"
                        class="form-control" required>
                </div>

                <div class="mb-3">
                    <label>Message</label>
                    <textarea id="notificationMessage"
                        class="form-control" rows="4" required></textarea>
                </div>

                <button type="submit" class="btn btn-success">
                    Send Notification
                </button>

                <button type="button" class="btn btn-secondary"
                    onclick="showSection('notifications')">
                    Cancel
                </button>

            </form>
        </div>
    `;

    document.getElementById("notificationForm")
        .addEventListener("submit", async function(e) {

            e.preventDefault();

            const notification = {
                title: document.getElementById("notificationTitle").value,
                message: document.getElementById("notificationMessage").value
            };

            try {
                await fetchAPI("/notifications", {
                    method: "POST",
                    body: JSON.stringify(notification)
                });

                alert("Notification sent successfully!");

                showSection("notifications");

            } catch (error) {
                alert(error.message);
            }
        });
}

// LOGOUT
function logout(event) {
    if (event) {
        event.preventDefault();
    }

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("role");
    sessionStorage.removeItem("username");

    window.location.replace("login.html");
}


// STUDENT LOGIN ACTIVITY

function formatActivityTime(value) {
    if (!value) {
        return "-";
    }

    return new Date(value).toLocaleString();
}

async function loadStudentActivity() {

    const table = document.getElementById("studentActivityTable");

    if (!table) {
        return;
    }

    try {

        const activity = await fetchAPI("/admin/student-activity");

        if (!Array.isArray(activity) || activity.length === 0) {
            table.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center">
                        No student login history found.
                    </td>
                </tr>
            `;
            return;
        }

        table.innerHTML = activity.map(student => {

            const online = student.status === "ONLINE";

            return `
                <tr>
                    <td>
                        <span class="status-dot ${
                            online ? "status-online" : "status-offline"
                        }"></span>
                        ${online ? "Online" : "Offline"}
                    </td>

                    <td>${student.username || "-"}</td>

                    <td>${student.studentEmail || "-"}</td>

                    <td>${formatActivityTime(student.loginTime)}</td>

                    <td>${formatActivityTime(student.logoutTime)}</td>

                    <td>${formatActivityTime(student.lastSeen)}</td>
                </tr>
            `;

        }).join("");

    } catch (error) {

        console.error("Student activity error:", error);

        table.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger">
                    Unable to load student activity: ${error.message}
                </td>
            </tr>
        `;
    }
}


// START DASHBOARD

document.addEventListener("DOMContentLoaded", function () {

    loadDashboard();

    loadStudentActivity();

    // Refresh student activity every 30 seconds
    setInterval(loadStudentActivity, 30000);

});

