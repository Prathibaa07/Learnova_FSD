
const API_URL = "https://learnova-backend-yx0a.onrender.com/api";

const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

let students = [];

// Check Admin login
if (!token || role !== "ADMIN") {
    alert("Please login as Admin.");
    window.location.href = "login.html";
}

// API request
async function apiRequest(url, options = {}) {
    const response = await fetch(API_URL + url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + token,
            ...options.headers
        }
    });

    if (response.status === 401) {
        sessionStorage.clear();
        alert("Session expired. Please login again.");
        window.location.href = "login.html";
        throw new Error("Session expired");
    }

    if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Request failed");
    }

    if (response.status === 204) {
        return null;
    }

    const text = await response.text();
    return text ? JSON.parse(text) : null;
}

// Escape HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// Load students
async function loadStudents() {
    const table = document.getElementById("studentTableBody");

    try {
        students = await apiRequest("/students");

        document.getElementById("totalStudents").textContent =
            students.length;

        displayStudents(students);

    } catch (error) {
        console.error(error);

        table.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger">
                    Failed to load students: ${escapeHTML(error.message)}
                </td>
            </tr>`;
    }
}

// Display students
function displayStudents(studentList) {
    const table = document.getElementById("studentTableBody");

    if (!studentList || studentList.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    No students found.
                </td>
            </tr>`;
        return;
    }

    table.innerHTML = studentList.map(student => `
        <tr>
            <td>${student.id}</td>
            <td>${escapeHTML(student.fullName)}</td>
            <td>${escapeHTML(student.email)}</td>
            <td>${escapeHTML(student.department || "-")}</td>
            <td>${student.yearOfStudy ?? "-"}</td>

            <td>
                <button class="btn btn-sm btn-warning"
                    onclick="editStudent(${student.id})">
                    <i class="bi bi-pencil"></i> Edit
                </button>

                <button class="btn btn-sm btn-danger"
                    onclick="deleteStudent(${student.id})">
                    <i class="bi bi-trash"></i> Delete
                </button>
            </td>
        </tr>
    `).join("");
}

// Search students
document.getElementById("searchStudent")
    .addEventListener("input", function() {

        const searchText = this.value.toLowerCase();

        const filteredStudents = students.filter(student =>
            (student.fullName || "").toLowerCase().includes(searchText) ||
            (student.email || "").toLowerCase().includes(searchText) ||
            (student.department || "").toLowerCase().includes(searchText)
        );

        displayStudents(filteredStudents);
    });

// Add or update student
document.getElementById("studentForm")
    .addEventListener("submit", async function(event) {

        event.preventDefault();

        const id = document.getElementById("studentId").value;

        const student = {
            fullName: document.getElementById("fullName").value.trim(),
            email: document.getElementById("email").value.trim(),
            department: document.getElementById("department").value.trim(),
            yearOfStudy: Number(
                document.getElementById("yearOfStudy").value
            )
        };

        try {
            if (id) {
                await apiRequest("/students/" + id, {
                    method: "PUT",
                    body: JSON.stringify(student)
                });

                alert("Student updated successfully!");

            } else {
                await apiRequest("/students", {
                    method: "POST",
                    body: JSON.stringify(student)
                });

                alert("Student added successfully!");
            }

            resetForm();
            await loadStudents();

        } catch (error) {
            alert("Error: " + error.message);
        }
    });

// Edit student
async function editStudent(id) {
    try {
        const student = await apiRequest("/students/" + id);

        document.getElementById("studentId").value = student.id;
        document.getElementById("fullName").value = student.fullName || "";
        document.getElementById("email").value = student.email || "";
        document.getElementById("department").value =
            student.department || "";
        document.getElementById("yearOfStudy").value =
            student.yearOfStudy || "";

        document.getElementById("saveButton").innerHTML =
            '<i class="bi bi-check-lg"></i> Update Student';

        document.getElementById("cancelButton").style.display =
            "inline-block";

        window.scrollTo({ top: 0, behavior: "smooth" });

    } catch (error) {
        alert("Unable to load student: " + error.message);
    }
}

// Delete student
async function deleteStudent(id) {
    const confirmed = confirm(
        "Are you sure you want to delete this student?"
    );

    if (!confirmed) return;

    try {
        await apiRequest("/students/" + id, {
            method: "DELETE"
        });

        alert("Student deleted successfully!");

        resetForm();
        await loadStudents();

    } catch (error) {
        alert("Unable to delete student: " + error.message);
    }
}

// Reset form
function resetForm() {
    document.getElementById("studentForm").reset();
    document.getElementById("studentId").value = "";

    document.getElementById("saveButton").innerHTML =
        '<i class="bi bi-plus-lg"></i> Add Student';

    document.getElementById("cancelButton").style.display = "none";
}

// Cancel edit
document.getElementById("cancelButton")
    .addEventListener("click", resetForm);

// Initial loading
loadStudents();
