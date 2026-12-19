
const API_URL = "https://learnova-backend-yx0a.onrender.com/api/students";

let departmentChart = null;
let editingStudentId = null;


// =====================================
// 1. LOAD STUDENTS AND DASHBOARD
// =====================================

async function loadStudents() {

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Failed to fetch students");
        }

        const students = await response.json();

        const table = document.getElementById("studentTable");

        table.innerHTML = "";

        const departments = {};

        let first = 0;
        let second = 0;
        let third = 0;

        // Display students in table

        students.forEach(student => {

            const row = document.createElement("tr");

            [
                student.id,
                student.fullName,
                student.email,
                student.department,
                student.yearOfStudy
            ].forEach(value => {

                const cell = document.createElement("td");
                cell.textContent = value ?? "";
                row.appendChild(cell);

            });

            const actionCell = document.createElement("td");

            const editButton = document.createElement("button");
            editButton.textContent = "Edit";
            editButton.onclick = () => editStudent(student.id);

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.onclick = () => deleteStudent(student.id);

            actionCell.appendChild(editButton);
            actionCell.appendChild(deleteButton);

            row.appendChild(actionCell);

            table.appendChild(row);

            // Department count

            const department = student.department;

            departments[department] =
                (departments[department] || 0) + 1;

            // Year count

            if (Number(student.yearOfStudy) === 1) first++;
            if (Number(student.yearOfStudy) === 2) second++;
            if (Number(student.yearOfStudy) === 3) third++;

        });


        // Dashboard statistics

        document.getElementById("totalStudents").textContent =
            students.length;

        document.getElementById("totalDepartments").textContent =
            Object.keys(departments).length;

        document.getElementById("firstYear").textContent = first;
        document.getElementById("secondYear").textContent = second;
        document.getElementById("thirdYear").textContent = third;


        // Department-wise statistics

        const departmentStats =
            document.getElementById("departmentStats");

        departmentStats.innerHTML = "";

        for (const department in departments) {

            const paragraph = document.createElement("p");

            paragraph.textContent =
                department + " : " + departments[department] + " Students";

            departmentStats.appendChild(paragraph);

        }


        // Department-wise Chart

        const chartCanvas =
            document.getElementById("departmentChart");

        if (chartCanvas && typeof Chart !== "undefined") {

            const labels = Object.keys(departments);
            const values = Object.values(departments);

            if (departmentChart !== null) {
                departmentChart.destroy();
            }

            departmentChart = new Chart(chartCanvas, {

                type: "bar",

                data: {

                    labels: labels,

                    datasets: [{

                        label: "Number of Students",

                        data: values,

                        backgroundColor: [
                            "#4936a5",
                            "#8069d8",
                            "#a99bea",
                            "#c7b9f5",
                            "#e0d9fa"
                        ],

                        borderRadius: 6

                    }]

                },

                options: {

                    responsive: true,

                    plugins: {
                        legend: {
                            display: true
                        }
                    },

                    scales: {

                        y: {
                            beginAtZero: true,

                            ticks: {
                                stepSize: 1
                            }
                        }

                    }

                }

            });

        }

        // Apply current search after refreshing table

        filterStudents();

    } catch (error) {

        console.error("Loading error:", error);

    }

}


// =====================================
// 2. ADD OR UPDATE STUDENT
// =====================================

document.getElementById("studentForm")
.addEventListener("submit", async function(event) {

    event.preventDefault();

    const student = {

        fullName: document.getElementById("fullName").value,

        email: document.getElementById("email").value,

        department: document.getElementById("department").value,

        yearOfStudy: Number(
            document.getElementById("yearOfStudy").value
        )

    };

    try {

        let response;

        if (editingStudentId === null) {

            // Add student

            response = await fetch(API_URL, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(student)

            });

        } else {

            // Update student

            response = await fetch(
                `${API_URL}/${editingStudentId}`,
                {

                    method: "PUT",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify(student)

                }
            );

        }

        if (!response.ok) {

            const errorMessage = await response.text();

            throw new Error(errorMessage || "Operation failed");

        }

        if (editingStudentId === null) {

            alert("Student added successfully!");

        } else {

            alert("Student updated successfully!");

        }

        editingStudentId = null;

        document.getElementById("studentForm").reset();

        document.querySelector(
            "#studentForm button[type='submit']"
        ).textContent = "Add Student";

        await loadStudents();

    } catch (error) {

        console.error("Save error:", error);

        alert("Unable to save student: " + error.message);

    }

});


// =====================================
// 3. EDIT STUDENT
// =====================================

async function editStudent(id) {

    try {

        const response = await fetch(`${API_URL}/${id}`);

        if (!response.ok) {
            throw new Error("Student not found");
        }

        const student = await response.json();

        document.getElementById("fullName").value =
            student.fullName;

        document.getElementById("email").value =
            student.email;

        document.getElementById("department").value =
            student.department;

        document.getElementById("yearOfStudy").value =
            student.yearOfStudy;

        editingStudentId = id;

        document.querySelector(
            "#studentForm button[type='submit']"
        ).textContent = "Update Student";

        document.getElementById("studentForm").scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {

        console.error("Edit error:", error);

        alert("Unable to load student details.");

    }

}


// =====================================
// 4. DELETE STUDENT
// =====================================

async function deleteStudent(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this student?"
    );

    if (!confirmDelete) {
        return;
    }

    try {

        const response = await fetch(`${API_URL}/${id}`, {

            method: "DELETE"

        });

        if (!response.ok) {
            throw new Error("Delete failed");
        }

        alert("Student deleted successfully!");

        await loadStudents();

    } catch (error) {

        console.error("Delete error:", error);

        alert("Unable to delete student.");

    }

}


// =====================================
// 5. SEARCH STUDENTS
// =====================================

function filterStudents() {

    const searchInput = document.getElementById("searchInput");

    if (!searchInput) return;

    const searchValue = searchInput.value.toLowerCase();

    const rows = document.querySelectorAll("#studentTable tr");

    rows.forEach(row => {

        const studentDetails = row.innerText.toLowerCase();

        row.style.display =
            studentDetails.includes(searchValue) ? "" : "none";

    });

}

document.getElementById("searchInput")
.addEventListener("input", filterStudents);


// =====================================
// 6. INITIAL LOAD
// =====================================

loadStudents();
