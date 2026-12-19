
const API_URL = "https://learnova-backend-yx0a.onrender.com/api";

const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

if (!token || role !== "STUDENT") {
    window.location.href = "login.html";
}

let allMaterials = [];

// Load materials from backend
async function loadMaterials() {
    const container = document.getElementById("materialsContainer");

    container.innerHTML = `
        <div class="col-12 text-center">Loading materials...</div>
    `;

    try {
        const response = await fetch(`${API_URL}/student/materials`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error("Unable to load study materials.");
        }

        allMaterials = await response.json();

        displayMaterials();

    } catch (error) {
        container.innerHTML = `
            <div class="col-12 text-center text-danger">
                ${error.message}
            </div>
        `;
    }
}

// Display materials
function displayMaterials() {
    const container = document.getElementById("materialsContainer");

    const searchText = document.getElementById("searchMaterial")
        .value.trim().toLowerCase();

    const selectedType = document.getElementById("typeFilter").value;

    const filteredMaterials = allMaterials.filter(material => {
        const matchesSearch = (material.title || "")
            .toLowerCase()
            .includes(searchText);

        const matchesType = !selectedType ||
            material.materialType === selectedType;

        return matchesSearch && matchesType;
    });

    container.innerHTML = "";

    if (filteredMaterials.length === 0) {
        container.innerHTML = `
            <div class="col-12 text-center">
                <p>No study materials found.</p>
            </div>
        `;
        return;
    }

    filteredMaterials.forEach(material => {
        const cardColumn = document.createElement("div");
        cardColumn.className = "col-md-4 mb-4";

        const card = document.createElement("div");
        card.className = "material-card";

        const type = document.createElement("span");
        type.className = "material-type";
        type.textContent = material.materialType || "MATERIAL";

        const title = document.createElement("h5");
        title.textContent = material.title || "Untitled";

        const description = document.createElement("p");
        description.className = "material-description";
        description.textContent = material.description || "No description available.";

        const subject = document.createElement("p");
        subject.textContent = "Subject: " +
            (material.subjectName || material.subjectId || "-");

        const downloadButton = document.createElement("button");
        downloadButton.className = "btn btn-primary w-100";
        downloadButton.textContent = "Download Material";

        downloadButton.addEventListener("click", () => {
            downloadMaterial(material.id, material.fileName);
        });

        card.append(type, title, description, subject, downloadButton);
        cardColumn.appendChild(card);
        container.appendChild(cardColumn);
    });
}

// Download material
async function downloadMaterial(id, fileName) {
    try {
        const response = await fetch(
            `${API_URL}/student/materials/download/${id}`,
            {
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        if (!response.ok) {
            throw new Error("Unable to download this material.");
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = fileName || `material-${id}`;
        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);

    } catch (error) {
        alert(error.message);
    }
}

// Search materials
document.getElementById("searchMaterial")
    .addEventListener("input", displayMaterials);

// Filter materials
document.getElementById("typeFilter")
    .addEventListener("change", displayMaterials);

// Logout
function logout() {
    sessionStorage.clear();
}

// Initial loading
document.addEventListener("DOMContentLoaded", loadMaterials);
