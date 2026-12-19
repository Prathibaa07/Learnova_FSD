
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

let marksRecords = [];
let students = [];
let subjects = [];

const form = document.getElementById("marksForm");
const table = document.getElementById("marksTable");
const message = document.getElementById("message");

// API helper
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
        const error = await response.text();
        throw new Error(error || "Request failed.");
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
        showMessage("Student loading failed: " + error.message, "danger");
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
        showMessage("Subject loading failed: " + error.message, "danger");
    }
}

// Load marks
async function loadMarks() {
    try {
        marksRecords = await fetchAPI("/marks");

        displayMarks(marksRecords);
        updateStatistics();

    } catch (error) {
        table.innerHTML = `
            <tr>
                <td colspan="9" class="text-center text-danger">
                    ${error.message}
                </td>
            </tr>
        `;
    }
}

// Calculate percentage
function calculatePercentage(obtained, total) {
    if (!total || Number(total) <= 0) return 0;

    return (Number(obtained) / Number(total)) * 100;
}

// Display marks
function displayMarks(records) {
    if (!records || records.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="9" class="text-center">
                    No marks records found.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = "";

    records.forEach(record => {
        const studentName = record.student?.fullName || "Student " + record.student?.id;
        const subjectName = record.subject?.subjectName || "Subject " + record.subject?.id;

        const percentage = calculatePercentage(
            record.obtainedMarks,
            record.totalMarks
        );

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${record.id}</td>
            <td>${studentName}</td>
            <td>${subjectName}</td>
            <td>${record.examName}</td>
            <td>${record.examDate || "-"}</td>
            <td>${record.obtainedMarks}</td>
            <td>${record.totalMarks}</td>
            <td><strong>${percentage.toFixed(2)}%</strong></td>
            <td>
                <button class="action-btn edit-btn"
                    onclick="editMarks(${record.id})">
                    <i class="bi bi-pencil"></i>
                </button>

                <button class="action-btn delete-btn"
                    onclick="deleteMarks(${record.id})">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        `;

        table.appendChild(row);
    });
}

// Update statistics
function updateStatistics() {
    document.getElementById("totalRecords").textContent =
        marksRecords.length;

    if (marksRecords.length === 0) {
        document.getElementById("averagePercentage").textContent = "0%";
        document.getElementById("highestPercentage").textContent = "0%";
        return;
    }

    const percentages = marksRecords.map(record =>
        calculatePercentage(record.obtainedMarks, record.totalMarks)
    );

    const average = percentages.reduce((sum, value) => sum + value, 0)
        / percentages.length;

    const highest = Math.max(...percentages);

    document.getElementById("averagePercentage").textContent =
        average.toFixed(2) + "%";

    document.getElementById("highestPercentage").textContent =
        highest.toFixed(2) + "%";
}

// Live percentage preview
function updatePercentagePreview() {
    const obtained = document.getElementById("obtainedMarks").value;
    const total = document.getElementById("totalMarks").value;

    const percentage = calculatePercentage(obtained, total);

    document.getElementById("percentagePreview").textContent =
        percentage.toFixed(2) + "%";
}

document.getElementById("obtainedMarks")
    .addEventListener("input", updatePercentagePreview);

document.getElementById("totalMarks")
    .addEventListener("input", updatePercentagePreview);

// Add or update marks
form.addEventListener("submit", async function(event) {
    event.preventDefault();

    const id = document.getElementById("marksId").value;

    const total = Number(document.getElementById("totalMarks").value);
    const obtained = Number(document.getElementById("obtainedMarks").value);

    if (total <= 0 || obtained < 0 || obtained > total) {
        showMessage(
            "Obtained marks must be between 0 and total marks.",
            "danger"
        );
        return;
    }

    const marks = {
        student: {
            id: Number(document.getElementById("studentId").value)
        },
        subject: {
            id: Number(document.getElementById("subjectId").value)
        },
        examName: document.getElementById("examName").value.trim(),
        examDate: document.getElementById("examDate").value || null,
        totalMarks: total,
        obtainedMarks: obtained
    };

    try {
        if (id) {
            await fetchAPI("/marks/" + id, {
                method: "PUT",
                body: JSON.stringify(marks)
            });

            showMessage("Marks updated successfully!", "success");

        } else {
            await fetchAPI("/marks", {
                method: "POST",
                body: JSON.stringify(marks)
            });

            showMessage("Marks added successfully!", "success");
        }

        resetForm();
        await loadMarks();

    } catch (error) {
        showMessage(error.message, "danger");
    }
});

// Edit marks
function editMarks(id) {
    const record = marksRecords.find(r => r.id === id);

    if (!record) return;

    document.getElementById("marksId").value = record.id;
    document.getElementById("studentId").value = record.student?.id || "";
    document.getElementById("subjectId").value = record.subject?.id || "";
    document.getElementById("examName").value = record.examName;
    document.getElementById("examDate").value = record.examDate || "";
    document.getElementById("totalMarks").value = record.totalMarks;
    document.getElementById("obtainedMarks").value = record.obtainedMarks;

    updatePercentagePreview();

    document.getElementById("formHeading").textContent = "Edit Student Marks";

    document.getElementById("saveButton").innerHTML =
        '<i class="bi bi-pencil"></i> Update Marks';

    document.getElementById("cancelButton").hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });
}

// Delete marks
async function deleteMarks(id) {
    if (!confirm("Are you sure you want to delete this marks record?")) {
        return;
    }

    try {
        await fetchAPI("/marks/" + id, {
            method: "DELETE"
        });

        showMessage("Marks deleted successfully!", "success");
        await loadMarks();

    } catch (error) {
        showMessage(error.message, "danger");
    }
}

// Reset form
function resetForm() {
    form.reset();

    document.getElementById("marksId").value = "";
    document.getElementById("formHeading").textContent = "Add Student Marks";

    document.getElementById("saveButton").innerHTML =
        '<i class="bi bi-check-circle"></i> Save Marks';

    document.getElementById("cancelButton").hidden = true;
    document.getElementById("percentagePreview").textContent = "0%";
}

// Cancel edit
document.getElementById("cancelButton")
    .addEventListener("click", resetForm);

// Search
document.getElementById("searchInput").addEventListener("input", function() {
    const search = this.value.toLowerCase();

    const filtered = marksRecords.filter(record => {
        const studentName = record.student?.fullName || "";
        const subjectName = record.subject?.subjectName || "";
        const examName = record.examName || "";

        return studentName.toLowerCase().includes(search) ||
               subjectName.toLowerCase().includes(search) ||
               examName.toLowerCase().includes(search);
    });

    displayMarks(filtered);
});

// Message
function showMessage(text, type) {
    message.innerHTML = `
        <div class="alert alert-${type} alert-dismissible fade show">
            ${text}
            <button type="button" class="btn-close"
                data-bs-dismiss="alert"></button>
        </div>
    `;
}

// Initialize
async function initializePage() {
    await Promise.all([
        loadStudents(),
        loadSubjects()
    ]);

    await loadMarks();
}

initializePage();
