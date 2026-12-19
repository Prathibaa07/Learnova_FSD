
const API_URL = "https://learnova-backend-yx0a.onrender.com/api";

const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

if (!token || role !== "ADMIN") {
    alert("Please login as Admin.");
    window.location.href = "login.html";
}

// API request function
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
        alert("Session expired. Please login again.");
        sessionStorage.clear();
        window.location.href = "login.html";
        throw new Error("Session expired");
    }

    if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Request failed");
    }

    if (response.status === 204) return null;

    const text = await response.text();
    return text ? JSON.parse(text) : null;
}

// Load all subjects
async function loadSubjects() {
    const table = document.getElementById("subjectTableBody");

    try {
        const subjects = await apiRequest("/subjects");

        document.getElementById("totalSubjects").textContent =
            subjects.length;

        if (subjects.length === 0) {
            table.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center">
                        No subjects found.
                    </td>
                </tr>`;
            return;
        }

        table.innerHTML = subjects.map(subject => `
            <tr>
                <td>${subject.id}</td>
                <td>${escapeHTML(subject.subjectCode)}</td>
                <td>${escapeHTML(subject.subjectName)}</td>
                <td>${escapeHTML(subject.department || "-")}</td>
                <td>${subject.semester ?? "-"}</td>
                <td>
                    <button class="btn btn-sm btn-warning"
                        onclick="editSubject(${subject.id})">
                        <i class="bi bi-pencil"></i> Edit
                    </button>

                    <button class="btn btn-sm btn-danger"
                        onclick="deleteSubject(${subject.id})">
                        <i class="bi bi-trash"></i> Delete
                    </button>
                </td>
            </tr>
        `).join("");

    } catch (error) {
        console.error(error);
        table.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger">
                    Failed to load subjects: ${escapeHTML(error.message)}
                </td>
            </tr>`;
    }
}

// Prevent HTML injection in displayed values
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// Add or update subject
document.getElementById("subjectForm").addEventListener("submit",
    async function(event) {
        event.preventDefault();

        const id = document.getElementById("subjectId").value;

        const subject = {
            subjectCode: document.getElementById("subjectCode").value.trim(),
            subjectName: document.getElementById("subjectName").value.trim(),
            department: document.getElementById("department").value.trim(),
            semester: Number(document.getElementById("semester").value)
        };

        try {
            if (id) {
                await apiRequest("/subjects/" + id, {
                    method: "PUT",
                    body: JSON.stringify(subject)
                });

                alert("Subject updated successfully!");
            } else {
                await apiRequest("/subjects", {
                    method: "POST",
                    body: JSON.stringify(subject)
                });

                alert("Subject added successfully!");
            }

            resetForm();
            loadSubjects();

        } catch (error) {
            alert("Error: " + error.message);
        }
    }
);

// Edit subject
async function editSubject(id) {
    try {
        const subject = await apiRequest("/subjects/" + id);

        document.getElementById("subjectId").value = subject.id;
        document.getElementById("subjectCode").value = subject.subjectCode;
        document.getElementById("subjectName").value = subject.subjectName;
        document.getElementById("department").value = subject.department || "";
        document.getElementById("semester").value = subject.semester || "";

        document.getElementById("saveButton").innerHTML =
            '<i class="bi bi-check-lg"></i> Update Subject';

        document.getElementById("cancelButton").style.display = "inline-block";

        window.scrollTo({ top: 0, behavior: "smooth" });

    } catch (error) {
        alert("Unable to load subject: " + error.message);
    }
}

// Delete subject
async function deleteSubject(id) {
    if (!confirm("Are you sure you want to delete this subject?")) {
        return;
    }

    try {
        await apiRequest("/subjects/" + id, {
            method: "DELETE"
        });

        alert("Subject deleted successfully!");
        resetForm();
        loadSubjects();

    } catch (error) {
        alert("Unable to delete subject: " + error.message);
    }
}

// Reset form
function resetForm() {
    document.getElementById("subjectForm").reset();
    document.getElementById("subjectId").value = "";

    document.getElementById("saveButton").innerHTML =
        '<i class="bi bi-plus-lg"></i> Add Subject';

    document.getElementById("cancelButton").style.display = "none";
}

document.getElementById("cancelButton").addEventListener("click", resetForm);

// Initial loading
loadSubjects();
