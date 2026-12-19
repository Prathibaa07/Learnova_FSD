
const API_URL = "https://learnova-backend-yx0a.onrender.com/api";

// Safely read JSON or plain-text responses
async function readResponse(response) {
    const text = await response.text();

    try {
        return text ? JSON.parse(text) : {};
    } catch {
        return { message: text };
    }
}

// Switch to Registration
document.getElementById("showRegister").addEventListener("click", function(e) {
    e.preventDefault();
    document.getElementById("loginSection").classList.add("hidden");
    document.getElementById("registerSection").classList.remove("hidden");
    document.getElementById("message").innerText = "";
});

// Switch to Login
document.getElementById("showLogin").addEventListener("click", function(e) {
    e.preventDefault();
    document.getElementById("registerSection").classList.add("hidden");
    document.getElementById("loginSection").classList.remove("hidden");
    document.getElementById("message").innerText = "";
});

// Student Registration
document.getElementById("registerForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const message = document.getElementById("message");

    const body = {
        username: document.getElementById("registerUsername").value.trim(),
        email: document.getElementById("registerEmail").value.trim(),
        password: document.getElementById("registerPassword").value
    };

    try {
        const response = await fetch(`${API_URL}/auth/student/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });

        const data = await readResponse(response);

        if (!response.ok) {
            throw new Error(data.message || "Registration failed");
        }

        message.style.color = "green";
        message.innerText = data.message || "Student account created successfully!";

        document.getElementById("registerForm").reset();

    } catch (error) {
        message.style.color = "red";
        message.innerText = error.message;
    }
});

// Login
document.getElementById("loginForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const message = document.getElementById("message");

    const body = {
        username: document.getElementById("loginUsername").value.trim(),
        password: document.getElementById("loginPassword").value
    };

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });

        const data = await readResponse(response);

        if (!response.ok) {
            throw new Error(data.message || "Invalid username or password");
        }

        if (!data.token || !data.role) {
            throw new Error("Invalid login response from server");
        }

        sessionStorage.setItem("token", data.token);
        sessionStorage.setItem("username", data.username);
        sessionStorage.setItem("role", data.role);

        message.style.color = "green";
        message.innerText = "Login successful!";

        if (data.role === "ADMIN") {
            window.location.href = "admin-dashboard.html";
        } else if (data.role === "STUDENT") {
            window.location.href = "student-dashboard.html";
        } else {
            sessionStorage.clear();
            throw new Error("Unknown user role");
        }

    } catch (error) {
        message.style.color = "red";
        message.innerText = error.message;
    }
});
