
const API_URL = "https://learnova-backend-yx0a.onrender.com/api";

const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

if (!token || role !== "STUDENT") {
    window.location.href = "login.html";
}

let assignments = [];
let mySubmissions = [];

const modalElement = document.getElementById("submissionModal");
const submissionModal = new bootstrap.Modal(modalElement);

// API helper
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

// Load assignments
async function loadAssignments() {
    const container = document.getElementById("assignmentsContainer");

    container.innerHTML = `
        <div class="col-12 text-center">Loading assignments...</div>
    `;

    try {
        const response = await apiRequest(`${API_URL}/student/assignments`);
        assignments = await response.json();

        if (!Array.isArray(assignments)) {
            assignments = [];
        }

        try {
            await loadMySubmissions();
        } catch (submissionError) {
            console.error("Submission loading error:", submissionError);
            mySubmissions = [];

            document.getElementById("submissionsTable").innerHTML = `
                <tr>
                    <td colspan="6" class="text-danger text-center">
                        Unable to load submission history.
                    </td>
                </tr>
            `;
        }

        displayAssignments();
        updateSummary();

    } catch (error) {
        console.error("Assignment loading error:", error);

        container.innerHTML = `
            <div class="col-12 text-center text-danger">
                Unable to load assignments: ${error.message}
            </div>
        `;
    }
}

// Load my submissions
async function loadMySubmissions() {
    const response = await apiRequest(
        `${API_URL}/student/assignments/my-submissions`
    );

    mySubmissions = await response.json();

    if (!Array.isArray(mySubmissions)) {
        mySubmissions = [];
    }

    displaySubmissions();
    updateSummary();
}

// Update summary cards
function updateSummary() {
    const submittedIds = new Set(
        mySubmissions.map(item => Number(item.assignmentId))
    );

    document.getElementById("totalAssignments").textContent =
        assignments.length;

    document.getElementById("submittedAssignments").textContent =
        mySubmissions.length;

    document.getElementById("pendingAssignments").textContent =
        assignments.filter(item => !submittedIds.has(Number(item.id))).length;
}

// Display assignments
function displayAssignments() {
    const container = document.getElementById("assignmentsContainer");
    container.innerHTML = "";

    const submittedIds = new Set(
        mySubmissions.map(item => Number(item.assignmentId))
    );

    if (assignments.length === 0) {
        container.innerHTML = `
            <div class="col-12 text-center">
                No assignments available.
            </div>
        `;
        return;
    }

    assignments.forEach(assignment => {
        const isSubmitted = submittedIds.has(Number(assignment.id));

        const deadline = assignment.deadline
            ? new Date(assignment.deadline)
            : null;

        const isOverdue = deadline && deadline < new Date();

        const column = document.createElement("div");
        column.className = "col-md-6 col-lg-4 mb-4";

        const card = document.createElement("div");
        card.className = "assignment-card";

        const title = document.createElement("h5");
        title.textContent = assignment.title || "Untitled Assignment";

        const status = document.createElement("span");
        status.className = "status-badge";
        status.textContent = isSubmitted
            ? "Submitted"
            : (isOverdue ? "Deadline Passed" : "Pending");

        const description = document.createElement("p");
        description.textContent =
            assignment.description || "No instructions provided.";

        const subject = document.createElement("p");
        subject.textContent = "Subject: " +
            (assignment.subjectName || assignment.subjectId || "-");

        const deadlineText = document.createElement("p");
        deadlineText.className = "deadline-text";
        deadlineText.textContent = "Deadline: " +
            (deadline ? deadline.toLocaleString() : "Not specified");

        card.append(title, status, description, subject, deadlineText);

        if (assignment.referenceFileName) {
            const referenceButton = document.createElement("button");
            referenceButton.className = "btn btn-outline-secondary w-100 mb-2";
            referenceButton.textContent = "Download Reference Document";

            referenceButton.addEventListener("click", () => {
                downloadReference(assignment.id, assignment.referenceFileName);
            });

            card.appendChild(referenceButton);
        }

        if (!isSubmitted) {
            const submitButton = document.createElement("button");
            submitButton.className = "btn btn-primary w-100";
            submitButton.textContent = "Submit Assignment";

            submitButton.addEventListener("click", () => {
                openSubmissionModal(assignment.id);
            });

            card.appendChild(submitButton);
        }

        column.appendChild(card);
        container.appendChild(column);
    });
}

// Open submission modal
function openSubmissionModal(assignmentId) {
    document.getElementById("selectedAssignmentId").value = assignmentId;
    document.getElementById("submissionType").value = "DOCUMENT";
    document.getElementById("submissionFile").value = "";
    document.getElementById("submissionLink").value = "";
    document.getElementById("submissionMessage").textContent = "";

    updateSubmissionFields();
    submissionModal.show();
}

// Change document/link fields
function updateSubmissionFields() {
    const type = document.getElementById("submissionType").value;

    document.getElementById("documentSection").style.display =
        type === "DOCUMENT" ? "block" : "none";

    document.getElementById("linkSection").style.display =
        type === "LINK" ? "block" : "none";
}

document.getElementById("submissionType")
    .addEventListener("change", updateSubmissionFields);

// Submit assignment
async function submitAssignment() {
    const assignmentId =
        document.getElementById("selectedAssignmentId").value;

    const type = document.getElementById("submissionType").value;
    const message = document.getElementById("submissionMessage");

    let url;
    let formData = new FormData();

    if (type === "DOCUMENT") {
        const file = document.getElementById("submissionFile").files[0];

        if (!file) {
            message.textContent = "Please select a document.";
            message.style.color = "red";
            return;
        }

        formData.append("file", file);

        url = `${API_URL}/student/assignments/${assignmentId}/submit-document`;

    } else {
        const link = document.getElementById("submissionLink").value.trim();

        if (!link || !/^https?:\/\/\S+$/i.test(link)) {
            message.textContent = "Please enter a valid HTTP or HTTPS link.";
            message.style.color = "red";
            return;
        }

        formData.append("link", link);

        url = `${API_URL}/student/assignments/${assignmentId}/submit-link`;
    }

    try {
        const response = await apiRequest(url, {
            method: "POST",
            body: formData
        });

        message.textContent = "Assignment submitted successfully!";
        message.style.color = "green";

        await response.json().catch(() => null);

        setTimeout(async () => {
            submissionModal.hide();
            await loadAssignments();
        }, 800);

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "red";
    }
}

// Download reference document
async function downloadReference(assignmentId, fileName) {
    try {
        const response = await apiRequest(
            `${API_URL}/student/assignments/${assignmentId}/reference-file`
        );

        const blob = await response.blob();
        downloadBlob(blob, fileName || "reference-document");

    } catch (error) {
        alert(error.message);
    }
}

// Download helper
function downloadBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Display submission history
function displaySubmissions() {
    const table = document.getElementById("submissionsTable");
    table.innerHTML = "";

    if (mySubmissions.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    No submissions yet.
                </td>
            </tr>
        `;
        return;
    }

    mySubmissions.forEach(submission => {
        const row = document.createElement("tr");

        const values = [
            submission.assignmentTitle || "-",
            submission.submissionType || "-",
            submission.submittedAt
                ? new Date(submission.submittedAt).toLocaleString()
                : "-",
            submission.status || "-",
            submission.marksObtained ?? "-",
            submission.feedback || "-"
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        table.appendChild(row);
    });
}

// Logout
async function logout() {
    try {
        await fetch(`${API_URL}/student/logout`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });
    } catch (error) {
        console.error("Logout error:", error);
    } finally {
        sessionStorage.clear();
        window.location.replace("login.html");
    }
}

// Initial loading
document.addEventListener("DOMContentLoaded", loadAssignments);
