
const API_URL = "https://learnova-backend-yx0a.onrender.com/api";

const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

// Check Admin Login
if (!token || role !== "ADMIN") {
    window.location.href = "login.html";
}

// Common API Helper
async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            "Authorization": `Bearer ${token}`,
            ...(options.headers || {})
        }
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Request failed.");
    }

    if (response.status === 204) {
        return null;
    }

    return response;
}

// Load Subjects Dropdown
async function loadSubjectDropdown() {
    const dropdown = document.getElementById("subjectId");

    try {
        const response = await apiRequest(`${API_URL}/subjects`);
        const subjects = await response.json();

        dropdown.innerHTML = '<option value="">Select Subject</option>';

        subjects.forEach(subject => {
            const option = document.createElement("option");

            option.value = subject.id;
            option.textContent =
                `${subject.id} - ${subject.subjectName}`;

            dropdown.appendChild(option);
        });

    } catch (error) {
        console.error("Subject dropdown error:", error);

        dropdown.innerHTML =
            '<option value="">Failed to load subjects</option>';
    }
}

// Assign to All Students
document.getElementById("assignedToAll").addEventListener("change", function () {
    const studentSelection = document.getElementById("studentSelection");

    studentSelection.style.display = this.checked ? "none" : "block";
});

// Create Assignment
document.getElementById("assignmentForm").addEventListener("submit", async function (event) {
    event.preventDefault();

    const message = document.getElementById("assignmentMessage");
    const assignedToAll = document.getElementById("assignedToAll").checked;
    const deadline = document.getElementById("deadline").value;
    const subjectId = document.getElementById("subjectId").value;

    if (!subjectId) {
        message.textContent = "Please select a subject.";
        message.style.color = "red";
        return;
    }

    if (!assignedToAll && !document.getElementById("studentIds").value.trim()) {
        message.textContent = "Enter at least one student ID.";
        message.style.color = "red";
        return;
    }

    if (!deadline || new Date(deadline) <= new Date()) {
        message.textContent = "Please select a future deadline.";
        message.style.color = "red";
        return;
    }

    const formData = new FormData();

    formData.append("title", document.getElementById("title").value);
    formData.append("description", document.getElementById("description").value);
    formData.append("subjectId", subjectId);
    formData.append("deadline", deadline + ":00");
    formData.append("assignedToAll", assignedToAll);

    if (!assignedToAll) {
        const ids = document.getElementById("studentIds").value
            .split(",")
            .map(id => id.trim())
            .filter(id => id !== "");

        ids.forEach(id => {
            formData.append("studentIds", id);
        });
    }

    const referenceFile =
        document.getElementById("referenceFile").files[0];

    if (referenceFile) {
        formData.append("referenceFile", referenceFile);
    }

    try {
        const response = await apiRequest(
            `${API_URL}/assignments/create`,
            {
                method: "POST",
                body: formData
            }
        );

        await response.json();

        message.textContent = "Assignment created successfully!";
        message.style.color = "green";

        document.getElementById("assignmentForm").reset();
        document.getElementById("studentSelection").style.display = "block";

        await loadAssignments();

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "red";
    }
});

// Load Assignments
async function loadAssignments() {
    const table = document.getElementById("assignmentsTable");

    try {
        const response = await apiRequest(`${API_URL}/assignments`);
        const assignments = await response.json();

        table.innerHTML = "";

        if (!Array.isArray(assignments) || assignments.length === 0) {
            table.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center">
                        No assignments created yet.
                    </td>
                </tr>`;
            return;
        }

        assignments.forEach(assignment => {
            const row = document.createElement("tr");

            const values = [
                assignment.id,
                assignment.title,
                assignment.subjectName || assignment.subjectId || "-",
                assignment.deadline
                    ? new Date(assignment.deadline).toLocaleString()
                    : "-",
                assignment.assignedToAll ? "Yes" : "No"
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");

            const viewButton = document.createElement("button");
            viewButton.textContent = "View Submissions";
            viewButton.className = "btn btn-sm btn-primary";

            viewButton.addEventListener("click", () => {
                loadSubmissions(assignment.id);
            });

            actionCell.appendChild(viewButton);
            row.appendChild(actionCell);

            table.appendChild(row);
        });

    } catch (error) {
        table.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger">
                    ${error.message}
                </td>
            </tr>`;
    }
}

// Load Submissions
async function loadSubmissions(assignmentId) {
    const table = document.getElementById("submissionsTable");

    table.innerHTML = `
        <tr>
            <td colspan="6" class="text-center">
                Loading submissions...
            </td>
        </tr>`;

    try {
        const response = await apiRequest(
            `${API_URL}/assignments/${assignmentId}/submissions`
        );

        const submissions = await response.json();

        table.innerHTML = "";

        if (!Array.isArray(submissions) || submissions.length === 0) {
            table.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center">
                        No submissions received yet.
                    </td>
                </tr>`;
            return;
        }

        submissions.forEach(submission => {
            const row = document.createElement("tr");

            const values = [
                submission.studentName || "-",
                submission.submissionType || "-",
                submission.submittedAt
                    ? new Date(submission.submittedAt).toLocaleString()
                    : "-",
                submission.status || "-"
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            // Submission Link or Document
            const submissionCell = document.createElement("td");

            if (submission.submissionType === "LINK" &&
                submission.submissionLink) {

                const link = document.createElement("a");
                link.href = submission.submissionLink;
                link.target = "_blank";
                link.rel = "noopener noreferrer";
                link.textContent = "Open Link";

                submissionCell.appendChild(link);

            } else if (submission.submissionType === "DOCUMENT") {

                const downloadButton = document.createElement("button");
                downloadButton.textContent = "Download";
                downloadButton.className = "btn btn-sm btn-success";

                downloadButton.addEventListener("click", () => {
                    downloadSubmission(submission.id);
                });

                submissionCell.appendChild(downloadButton);

            } else {
                submissionCell.textContent = "-";
            }

            row.appendChild(submissionCell);

            // Review Button
            const reviewCell = document.createElement("td");

            const reviewButton = document.createElement("button");
            reviewButton.textContent = "Review";
            reviewButton.className = "btn btn-sm btn-primary";

            reviewButton.addEventListener("click", () => {
                reviewSubmission(submission.id, assignmentId);
            });

            reviewCell.appendChild(reviewButton);
            row.appendChild(reviewCell);

            table.appendChild(row);
        });

    } catch (error) {
        table.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger">
                    ${error.message}
                </td>
            </tr>`;
    }
}

// Download Student Submission
async function downloadSubmission(submissionId) {
    try {
        const response = await apiRequest(
            `${API_URL}/assignments/submissions/${submissionId}/file`
        );

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = `submission-${submissionId}`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);

    } catch (error) {
        alert(error.message);
    }
}

// Review Student Submission
async function reviewSubmission(submissionId, assignmentId) {
    const marks = prompt("Enter marks obtained:");

    if (marks === null) return;

    const marksValue = Number(marks);

    if (marks.trim() === "" ||
        !Number.isFinite(marksValue) ||
        marksValue < 0 ||
        marksValue > 100) {

        alert("Enter valid marks between 0 and 100.");
        return;
    }

    const feedback = prompt("Enter feedback for the student:");

    if (feedback === null) return;

    try {
        await apiRequest(
            `${API_URL}/assignments/submissions/${submissionId}/review`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    marks: marksValue,
                    feedback: feedback
                })
            }
        );

        alert("Submission reviewed successfully!");

        await loadSubmissions(assignmentId);

    } catch (error) {
        alert(error.message);
    }
}

// Logout
function logout(event) {
    if (event) {
        event.preventDefault();
    }

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("role");
    sessionStorage.removeItem("username");

    window.location.replace("login.html");
}

// Initialize Page
document.addEventListener("DOMContentLoaded", async function () {
    if (!token || role !== "ADMIN") {
        return;
    }

    // Logout click event
    document.getElementById("logoutLink")
        .addEventListener("click", logout);

    await loadSubjectDropdown();
    await loadAssignments();
});
