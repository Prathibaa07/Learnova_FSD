const API_URL = "https://learnova-backend-yx0a.onrender.com/api";

const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

if (!token || role !== "ADMIN") {
    window.location.href = "login.html";
}

const headers = {
    "Authorization": "Bearer " + token,
    "Content-Type": "application/json"
};

let attendanceRecords = [];
let students = [];
let subjects = [];

const form = document.getElementById("attendanceForm");
const table = document.getElementById("attendanceTable");
const message = document.getElementById("message");

// API request helper
async function fetchAPI(url, options = {}) {
    const response = await fetch(API_URL + url, {
        ...options,
        headers: {
            ...headers,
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

    if (response.status === 204) {
        return null;
    }

    const text = await response.text();
    return text ? JSON.parse(text) : null;
}

// Load students
async function loadStudents() {
    try {
        students = await fetchAPI("/students");

        const dropdown = document.getElementById("studentId");
        dropdown.innerHTML = '<option value="">Select Student</option>';

        students.forEach(student => {
            dropdown.innerHTML += `
                <option value="${student.id}">
                    ${student.fullName} (ID: ${student.id})
                </option>
            `;
        });

    } catch (error) {
        showMessage("Unable to load students: " + error.message, "danger");
    }
}

// Load subjects
async function loadSubjects() {
    try {
        subjects = await fetchAPI("/subjects");

        const dropdown = document.getElementById("subjectId");
        dropdown.innerHTML = '<option value="">Select Subject</option>';

        subjects.forEach(subject => {
            dropdown.innerHTML += `
                <option value="${subject.id}">
                    ${subject.subjectCode} - ${subject.subjectName}
                </option>
            `;
        });

    } catch (error) {
        showMessage("Unable to load subjects: " + error.message, "danger");
    }
}

// Load attendance records
async function loadAttendance() {
    try {
        attendanceRecords = await fetchAPI("/attendance");
        displayAttendance(attendanceRecords);
        updateStatistics();

    } catch (error) {
        table.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger">
                    ${error.message}
                </td>
            </tr>
        `;
    }
}

// Display attendance records
function displayAttendance(records) {
    if (!records || records.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    No attendance records found.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = "";

    records.forEach(record => {
        const studentName = record.student?.fullName || "Student " + record.student?.id;
        const subjectName = record.subject?.subjectName || "Subject " + record.subject?.id;

        const statusClass = record.status === "PRESENT"
            ? "status-present"
            : record.status === "ABSENT"
                ? "status-absent"
                : "status-leave";

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${record.id}</td>
            <td>${studentName}</td>
            <td>${subjectName}</td>
            <td>${record.attendanceDate}</td>
            <td>
                <span class="status-badge ${statusClass}">
                    ${record.status}
                </span>
            </td>
            <td>
                <button class="action-btn edit-btn"
                    onclick="editAttendance(${record.id})">
                    <i class="bi bi-pencil"></i>
                </button>

                <button class="action-btn delete-btn"
                    onclick="deleteAttendance(${record.id})">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        `;

        table.appendChild(row);
    });
}

// Update statistics
function updateStatistics() {
    document.getElementById("presentCount").textContent =
        attendanceRecords.filter(r => r.status === "PRESENT").length;

    document.getElementById("absentCount").textContent =
        attendanceRecords.filter(r => r.status === "ABSENT").length;

    document.getElementById("leaveCount").textContent =
        attendanceRecords.filter(r => r.status === "LEAVE").length;

    document.getElementById("totalCount").textContent =
        attendanceRecords.length;
}

// Add or update attendance
form.addEventListener("submit", async function(event) {
    event.preventDefault();

    const id = document.getElementById("attendanceId").value;

    const attendance = {
        student: {
            id: Number(document.getElementById("studentId").value)
        },
        subject: {
            id: Number(document.getElementById("subjectId").value)
        },
        attendanceDate: document.getElementById("attendanceDate").value,
        status: document.getElementById("status").value
    };

    try {
        if (id) {
            await fetchAPI("/attendance/" + id, {
                method: "PUT",
                body: JSON.stringify(attendance)
            });

            showMessage("Attendance updated successfully!", "success");

        } else {
            await fetchAPI("/attendance", {
                method: "POST",
                body: JSON.stringify(attendance)
            });

            showMessage("Attendance added successfully!", "success");
        }

        resetForm();
        await loadAttendance();

    } catch (error) {
        showMessage(error.message, "danger");
    }
});

// Edit attendance
function editAttendance(id) {
    const record = attendanceRecords.find(r => r.id === id);

    if (!record) return;

    document.getElementById("attendanceId").value = record.id;
    document.getElementById("studentId").value = record.student?.id || "";
    document.getElementById("subjectId").value = record.subject?.id || "";
    document.getElementById("attendanceDate").value = record.attendanceDate;
    document.getElementById("status").value = record.status;

    document.getElementById("formHeading").textContent = "Edit Attendance";
    document.getElementById("saveButton").innerHTML =
        '<i class="bi bi-pencil"></i> Update Attendance';

    document.getElementById("cancelButton").hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });
}

// Delete attendance
async function deleteAttendance(id) {
    if (!confirm("Are you sure you want to delete this attendance record?")) {
        return;
    }

    try {
        await fetchAPI("/attendance/" + id, {
            method: "DELETE"
        });

        showMessage("Attendance deleted successfully!", "success");
        await loadAttendance();

    } catch (error) {
        showMessage(error.message, "danger");
    }
}

// Reset form
function resetForm() {
    form.reset();

    document.getElementById("attendanceId").value = "";
    document.getElementById("formHeading").textContent = "Add Attendance";

    document.getElementById("saveButton").innerHTML =
        '<i class="bi bi-check-circle"></i> Save Attendance';

    document.getElementById("cancelButton").hidden = true;
}

// Cancel edit
document.getElementById("cancelButton").addEventListener("click", resetForm);

// Search records
document.getElementById("searchInput").addEventListener("input", function() {
    const search = this.value.toLowerCase();

    const filtered = attendanceRecords.filter(record => {
        const studentName = record.student?.fullName || "";
        const subjectName = record.subject?.subjectName || "";

        return studentName.toLowerCase().includes(search) ||
               subjectName.toLowerCase().includes(search) ||
               String(record.id).includes(search);
    });

    displayAttendance(filtered);
});

// Display message
function showMessage(text, type) {
    message.innerHTML = `
        <div class="alert alert-${type} alert-dismissible fade show">
            ${text}
            <button type="button" class="btn-close"
                data-bs-dismiss="alert"></button>
        </div>
    `;
}

// Initial loading
async function initializePage() {
    await Promise.all([
        loadStudents(),
        loadSubjects()
    ]);

    await loadAttendance();
}

initializePage();
