
const API_URL = "https://learnova-backend-yx0a.onrender.com/api";

let studentMarksChart = null;
let studentProfile = null;

const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

async function fetchAPI(endpoint) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        headers: {
            "Authorization": "Bearer " + token
        }
    });

    if (response.status === 401) {
        sessionStorage.clear();
        window.location.href = "login.html";
        throw new Error("Session expired. Please login again.");
    }

    if (!response.ok) {
        throw new Error("API error: " + response.status + " - " + endpoint);
    }

    return await response.json();
}

// Load student profile
async function loadStudentProfile() {
    studentProfile = await fetchAPI("/student/dashboard");

    document.getElementById("studentName").textContent =
        studentProfile.fullName || "Student";

    document.getElementById("profileName").textContent =
        studentProfile.fullName || "-";

    document.getElementById("profileEmail").textContent =
        studentProfile.email || "-";

    document.getElementById("profileDepartment").textContent =
        studentProfile.department || "-";

    document.getElementById("profileYear").textContent =
        studentProfile.yearOfStudy || "-";

    return studentProfile;
}

// Display marks chart and highest mark
function displayMarksChart(marks) {
    const highestElement = document.getElementById("highestMark");
    const examElement = document.getElementById("highestMarkExam");

    if (!marks || marks.length === 0) {
        highestElement.textContent = "Highest Mark: No marks available";
        examElement.textContent = "";
        return;
    }

    const validMarks = marks.filter(mark =>
        Number(mark.totalMarks) > 0
    );

    if (validMarks.length === 0) {
        highestElement.textContent = "Highest Mark: No valid marks";
        examElement.textContent = "";
        return;
    }

    const highest = validMarks.reduce((best, current) => {
        const currentPercentage =
            Number(current.obtainedMarks) / Number(current.totalMarks);

        const bestPercentage =
            Number(best.obtainedMarks) / Number(best.totalMarks);

        return currentPercentage > bestPercentage ? current : best;
    });

    highestElement.textContent =
        `Highest Mark: ${highest.obtainedMarks} / ${highest.totalMarks}`;

    examElement.textContent =
        `Exam: ${highest.examName} | Subject: ${highest.subjectName || "N/A"}`;

    const labels = validMarks.map(mark => mark.examName);

    const percentages = validMarks.map(mark =>
        Number((
            Number(mark.obtainedMarks) /
            Number(mark.totalMarks) * 100
        ).toFixed(2))
    );

    const canvas = document.getElementById("studentMarksChart");

    if (!canvas || typeof Chart === "undefined") {
        console.error("Chart.js or chart canvas is missing.");
        return;
    }

    if (studentMarksChart) {
        studentMarksChart.destroy();
    }

    studentMarksChart = new Chart(canvas, {
        type: "bar",
        data: {
            labels: labels,
            datasets: [{
                label: "Exam Percentage",
                data: percentages,
                backgroundColor: percentages.map(value =>
                    value === Math.max(...percentages)
                        ? "#7044c5"
                        : "#b9a5e8"
                ),
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    title: {
                        display: true,
                        text: "Percentage"
                    }
                }
            },
            plugins: {
                legend: {
                    display: true
                }
            }
        }
    });
}

// Load dashboard information
async function loadStudentStatistics() {
    const attendanceElement =
        document.getElementById("attendancePercentage");

    const subjectsElement =
        document.getElementById("subjectCount");

    const marksElement =
        document.getElementById("marksCount");

    try {
        const results = await Promise.allSettled([
            fetchAPI("/student/attendance"),
            fetchAPI("/student/subjects"),
            fetchAPI("/student/marks")
        ]);

        // Attendance
        if (results[0].status === "fulfilled") {
            const attendance = results[0].value;

            const present = attendance.filter(item =>
                String(item.status).toUpperCase() === "PRESENT"
            ).length;

            const percentage = attendance.length > 0
                ? Math.round((present / attendance.length) * 100)
                : 0;

            attendanceElement.textContent = percentage + "%";
        } else {
            attendanceElement.textContent = "--";
            console.error("Attendance error:", results[0].reason);
        }

        // Subjects
        if (results[1].status === "fulfilled") {
            subjectsElement.textContent = results[1].value.length;
        } else {
            subjectsElement.textContent = "--";
            console.error("Subjects error:", results[1].reason);
        }

        // Marks
        if (results[2].status === "fulfilled") {
            const marks = results[2].value;

            marksElement.textContent = marks.length;
            displayMarksChart(marks);
        } else {
            marksElement.textContent = "--";
            console.error("Marks error:", results[2].reason);
        }

    } catch (error) {
        console.error("Dashboard loading error:", error);
    }
}

// Student navigation
async function showStudentSection(section) {
    const content = document.getElementById("contentSection");
    const dashboard = document.getElementById("dashboardSection");

    const titles = {
        profile: "My Profile",
        attendance: "My Attendance",
        marks: "My Marks and Grades",
        subjects: "My Subjects"
    };

    if (section === "dashboard") {
        dashboard.style.display = "block";
        content.innerHTML = "";
        return;
    }

    dashboard.style.display = "none";

    content.innerHTML =
        `<div class="section-card"><h4>${titles[section] || "Student Section"}</h4><p>Loading...</p></div>`;

    try {
        if (section === "profile") {
            const student = await loadStudentProfile();

            content.innerHTML = `
                <div class="section-card">
                    <h4>My Profile</h4>
                    <hr>
                    <p><strong>Full Name:</strong> ${student.fullName || "-"}</p>
                    <p><strong>Email:</strong> ${student.email || "-"}</p>
                    <p><strong>Department:</strong> ${student.department || "-"}</p>
                    <p><strong>Year of Study:</strong> ${student.yearOfStudy || "-"}</p>
                </div>`;
        }

        else if (section === "attendance") {
            const attendance = await fetchAPI("/student/attendance");

            content.innerHTML = `
                <div class="section-card">
                    <h4>My Attendance</h4>
                    <div class="table-responsive">
                    <table class="table table-bordered">
                        <thead>
                            <tr><th>Date</th><th>Subject</th><th>Status</th></tr>
                        </thead>
                        <tbody>
                            ${attendance.map(item => `
                                <tr>
                                    <td>${item.attendanceDate || "-"}</td>
                                    <td>${item.subject?.subjectName || item.subjectName || "-"}</td>
                                    <td>${item.status || "-"}</td>
                                </tr>`).join("")}
                        </tbody>
                    </table>
                    </div>
                </div>`;
        }

        else if (section === "marks") {
            const marks = await fetchAPI("/student/marks");

            content.innerHTML = `
                <div class="section-card">
                    <h4>My Marks</h4>
                    <div class="table-responsive">
                    <table class="table table-bordered">
                        <thead>
                            <tr>
                                <th>Exam</th>
                                <th>Subject</th>
                                <th>Total</th>
                                <th>Obtained</th>
                                <th>Percentage</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${marks.map(item => `
                                <tr>
                                    <td>${item.examName || "-"}</td>
                                    <td>${item.subjectName || "-"}</td>
                                    <td>${item.totalMarks ?? "-"}</td>
                                    <td>${item.obtainedMarks ?? "-"}</td>
                                    <td>${item.percentage ?? "-"}%</td>
                                </tr>`).join("")}
                        </tbody>
                    </table>
                    </div>
                </div>`;
        }

        else if (section === "subjects") {
            const subjects = await fetchAPI("/student/subjects");

            content.innerHTML = `
                <div class="section-card">
                    <h4>My Subjects</h4>
                    <div class="table-responsive">
                    <table class="table table-bordered">
                        <thead>
                            <tr>
                                <th>Subject Code</th>
                                <th>Subject Name</th>
                                <th>Department</th>
                                <th>Semester</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${subjects.map(item => `
                                <tr>
                                    <td>${item.subjectCode || "-"}</td>
                                    <td>${item.subjectName || "-"}</td>
                                    <td>${item.department || "-"}</td>
                                    <td>${item.semester || "-"}</td>
                                </tr>`).join("")}
                        </tbody>
                    </table>
                    </div>
                </div>`;
        }

    } catch (error) {
        console.error("Student section error:", error);

        content.innerHTML = `
            <div class="section-card">
                <h4>${titles[section] || "Student Section"}</h4>
                <p class="text-danger">${error.message}</p>
            </div>`;
    }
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
        console.error("Logout tracking failed:", error);
    }

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("role");
    sessionStorage.removeItem("username");

    window.location.replace("login.html");
}



// Student activity heartbeat
async function sendStudentHeartbeat() {
    try {
        await fetch(`${API_URL}/student/heartbeat`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });
    } catch (error) {
        console.error("Heartbeat failed:", error);
    }
}


// Initial dashboard loading
document.addEventListener("DOMContentLoaded", async function () {
    if (!token || role !== "STUDENT") {
        sessionStorage.clear();
        window.location.replace("login.html");
        return;
    }
        // Start student activity tracking
    sendStudentHeartbeat();
    setInterval(sendStudentHeartbeat, 30000);
    try {
        await loadStudentProfile();
    } catch (error) {
        console.error("Profile loading error:", error);
    }

    await loadStudentStatistics();

    const params = new URLSearchParams(window.location.search);
    const requestedSection = params.get("section");

    if (requestedSection) {
        await showStudentSection(requestedSection);
    }
});

