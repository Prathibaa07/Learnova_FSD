
const API_URL = "https://learnova-backend-yx0a.onrender.com/api";

const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");
const username = sessionStorage.getItem("username");

let highestMarksChart = null;

// ADMIN AUTHENTICATION
if (!token || role !== "ADMIN") {
    sessionStorage.clear();
    window.location.replace("login.html");
}

// API REQUEST
async function fetchAPI(endpoint) {
    const response = await fetch(API_URL + endpoint, {
        method: "GET",
        headers: {
            "Authorization": "Bearer " + token
        }
    });

    if (!response.ok) {
        throw new Error(endpoint + " failed (HTTP " + response.status + ")");
    }

    return response.json();
}

// SAFE TEXT
function setText(id, value) {
    const element = document.getElementById(id);
    if (element) {
        element.textContent = value ?? "-";
    }
}

function getValue(object, keys, fallback = "-") {
    for (const key of keys) {
        if (object && object[key] !== null && object[key] !== undefined) {
            return object[key];
        }
    }
    return fallback;
}

// LOAD REPORTS
async function loadReports() {

    setText("adminName", username || "Admin");

    const errorBox = document.getElementById("reportError");
    errorBox.style.display = "none";

    const results = await Promise.allSettled([
        fetchAPI("/students"),
        fetchAPI("/subjects"),
        fetchAPI("/attendance"),
        fetchAPI("/marks")
    ]);

    const names = [
        "Students",
        "Subjects",
        "Attendance",
        "Marks"
    ];

    const errors = [];

    results.forEach((result, index) => {
        if (result.status === "rejected") {
            errors.push(names[index] + ": " + result.reason.message);
        }
    });

    const students = results[0].status === "fulfilled"
        ? results[0].value : [];

    const subjects = results[1].status === "fulfilled"
        ? results[1].value : [];

    const attendance = results[2].status === "fulfilled"
        ? results[2].value : [];

    const marks = results[3].status === "fulfilled"
        ? results[3].value : [];

    setText("totalStudents", Array.isArray(students) ? students.length : 0);
    setText("totalSubjects", Array.isArray(subjects) ? subjects.length : 0);
    setText("totalAttendance", Array.isArray(attendance) ? attendance.length : 0);
    setText("totalMarks", Array.isArray(marks) ? marks.length : 0);

    if (Array.isArray(students)) {
        displayStudentReport(students);
    }

    if (Array.isArray(marks) && Array.isArray(subjects)) {
        displaySubjectReport(marks, subjects);
    }

    if (errors.length > 0) {
        errorBox.style.display = "block";
        errorBox.textContent =
            "Some reports could not be loaded: " + errors.join(" | ");
    }
}

// STUDENT REPORT
function displayStudentReport(students) {

    const table = document.getElementById("studentReportTable");

    if (!students.length) {
        table.innerHTML = `
            <tr>
                <td colspan="5" class="text-center">
                    No student records found.
                </td>
            </tr>`;
        return;
    }

    table.replaceChildren();

    students.forEach(student => {

        const row = document.createElement("tr");

        const values = [
            getValue(student, ["id", "studentId"]),
            getValue(student, ["fullName", "name"]),
            getValue(student, ["email"]),
            getValue(student, ["department"]),
            getValue(student, ["yearOfStudy", "year"])
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        table.appendChild(row);
    });
}

// SUBJECT-WISE HIGHEST MARKS
function displaySubjectReport(marks, subjects) {

    const table = document.getElementById("subjectReportTable");

    const highestBySubject = new Map();

    marks.forEach(mark => {

        const subjectId =
            mark.subject?.id ??
            mark.subjectId;

        const subjectName =
            mark.subject?.subjectName ??
            mark.subjectName ??
            subjects.find(s => String(s.id) === String(subjectId))?.subjectName ??
            "Unknown Subject";

        const obtained = Number(
            getValue(mark, ["obtainedMarks", "marksObtained"], 0)
        );

        const total = Number(
            getValue(mark, ["totalMarks"], 0)
        );

        const studentName =
            mark.student?.fullName ??
            mark.studentName ??
            mark.student?.name ??
            "Unknown Student";

        const key = subjectId ?? subjectName;

        const existing = highestBySubject.get(key);

        if (!existing || obtained > existing.obtained) {
            highestBySubject.set(key, {
                subjectName,
                studentName,
                obtained,
                total
            });
        }
    });

    const highestRecords = Array.from(highestBySubject.values());

    if (!highestRecords.length) {
        table.innerHTML = `
            <tr>
                <td colspan="4" class="text-center">
                    No marks records found.
                </td>
            </tr>`;
        createHighestMarksChart([]);
        return;
    }

    table.replaceChildren();

    highestRecords.forEach(record => {

        const row = document.createElement("tr");

        [
            record.subjectName,
            record.studentName,
            record.obtained,
            record.total
        ].forEach(value => {

            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);

        });

        table.appendChild(row);
    });

    createHighestMarksChart(highestRecords);
}

// CHART
function createHighestMarksChart(records) {

    const canvas = document.getElementById("highestMarksChart");

    if (!canvas) return;

    if (highestMarksChart) {
        highestMarksChart.destroy();
    }

    highestMarksChart = new Chart(canvas, {
        type: "bar",

        data: {
            labels: records.map(item => item.subjectName),

            datasets: [{
                label: "Highest Obtained Marks",

                data: records.map(item => item.obtained),

                backgroundColor: "#6956d9",
                borderRadius: 7
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: "Obtained Marks"
                    }
                }
            },

            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}

// LOGOUT
function logout(event) {

    if (event) {
        event.preventDefault();
    }

    sessionStorage.clear();
    window.location.replace("login.html");
}

// PAGE START
document.addEventListener("DOMContentLoaded", function () {
    if (token && role === "ADMIN") {
        loadReports().catch(error => {
            console.error("Reports loading error:", error);

            const errorBox = document.getElementById("reportError");
            errorBox.style.display = "block";
            errorBox.textContent = error.message;
        });
    }
});
