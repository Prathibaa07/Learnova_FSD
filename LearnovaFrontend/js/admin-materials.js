
const API_URL = "https://learnova-backend-yx0a.onrender.com/api";

const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

// Check Admin Login
if (!token || role !== "ADMIN") {
    window.location.replace("login.html");
}

// Common API headers
function getHeaders() {
    return {
        "Authorization": `Bearer ${token}`
    };
}

// Read response safely
async function readResponse(response) {
    const text = await response.text();

    if (!text.trim()) {
        return {};
    }

    try {
        return JSON.parse(text);
    } catch {
        return { message: text };
    }
}

// Load Subjects into Dropdown
async function loadSubjectDropdown() {
    const dropdown = document.getElementById("subjectId");

    try {
        const response = await fetch(`${API_URL}/subjects`, {
            headers: getHeaders()
        });

        const subjects = await readResponse(response);

        if (!response.ok) {
            throw new Error(subjects.message || "Unable to load subjects.");
        }

        dropdown.innerHTML = '<option value="">Select Subject</option>';

        subjects.forEach(subject => {
            const option = document.createElement("option");
            option.value = subject.id;
            option.textContent = `${subject.id} - ${subject.subjectName}`;
            dropdown.appendChild(option);
        });

    } catch (error) {
        console.error("Subject dropdown error:", error);
        dropdown.innerHTML =
            '<option value="">Failed to load subjects</option>';
    }
}

// Upload Study Material
async function uploadMaterial(event) {
    event.preventDefault();

    const message = document.getElementById("uploadMessage");
    const form = document.getElementById("materialForm");

    const file = document.getElementById("materialFile").files[0];
    const subjectId = document.getElementById("subjectId").value;
    const title = document.getElementById("title").value.trim();

    if (!title) {
        message.textContent = "Please enter material title.";
        message.style.color = "red";
        return;
    }

    if (!subjectId) {
        message.textContent = "Please select a subject.";
        message.style.color = "red";
        return;
    }

    if (!file) {
        message.textContent = "Please select a document.";
        message.style.color = "red";
        return;
    }

    const formData = new FormData();

    formData.append("title", title);
    formData.append(
        "description",
        document.getElementById("description").value
    );
    formData.append(
        "materialType",
        document.getElementById("materialType").value
    );
    formData.append("subjectId", subjectId);
    formData.append("file", file);

    try {
        message.textContent = "Uploading material...";
        message.style.color = "blue";

        const response = await fetch(`${API_URL}/materials/upload`, {
            method: "POST",
            headers: getHeaders(),
            body: formData
        });

        const result = await readResponse(response);

        if (!response.ok) {
            throw new Error(
                result.message || result.error || "Upload failed."
            );
        }

        message.textContent = "Material uploaded successfully!";
        message.style.color = "green";

        form.reset();

        await loadMaterials();

    } catch (error) {
        console.error("Upload error:", error);
        message.textContent = error.message;
        message.style.color = "red";
    }
}

// Load Uploaded Materials
async function loadMaterials() {
    const table = document.getElementById("materialsTable");

    try {
        const response = await fetch(`${API_URL}/materials`, {
            headers: getHeaders()
        });

        const materials = await readResponse(response);

        if (!response.ok) {
            throw new Error(
                materials.message || "Unable to load materials."
            );
        }

        table.innerHTML = "";

        if (!Array.isArray(materials) || materials.length === 0) {
            table.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center">
                        No materials uploaded yet.
                    </td>
                </tr>`;
            return;
        }

        materials.forEach(material => {
            const row = document.createElement("tr");

            const values = [
                material.id,
                material.title,
                material.materialType,
                material.subjectName || material.subjectId || "-",
                material.uploadedAt
                    ? new Date(material.uploadedAt).toLocaleDateString()
                    : "-"
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value ?? "-";
                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");

            const downloadButton = document.createElement("button");
            downloadButton.textContent = "Download";
            downloadButton.className = "btn btn-sm btn-success me-2";
            downloadButton.addEventListener("click", () => {
                downloadMaterial(material.id);
            });

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.className = "btn btn-sm btn-danger";
            deleteButton.addEventListener("click", () => {
                deleteMaterial(material.id);
            });

            actionCell.append(downloadButton, deleteButton);
            row.appendChild(actionCell);

            table.appendChild(row);
        });

    } catch (error) {
        console.error("Load materials error:", error);

        table.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger">
                    ${error.message}
                </td>
            </tr>`;
    }
}

// Download Material
async function downloadMaterial(id) {
    try {
        const response = await fetch(
            `${API_URL}/materials/download/${id}`,
            {
                headers: getHeaders()
            }
        );

        if (!response.ok) {
            const result = await readResponse(response);
            throw new Error(result.message || "Download failed.");
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = `material-${id}`;
        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);

    } catch (error) {
        alert(error.message);
    }
}

// Delete Material
async function deleteMaterial(id) {
    if (!confirm("Are you sure you want to delete this material?")) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/materials/${id}`, {
            method: "DELETE",
            headers: getHeaders()
        });

        const result = await readResponse(response);

        if (!response.ok) {
            throw new Error(result.message || "Unable to delete material.");
        }

        alert("Material deleted successfully!");

        await loadMaterials();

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

    document.getElementById("materialForm")
        .addEventListener("submit", uploadMaterial);

    const logoutLink = document.getElementById("logoutLink");

    if (logoutLink) {
        logoutLink.addEventListener("click", logout);
    }

    await loadSubjectDropdown();
    await loadMaterials();
});
