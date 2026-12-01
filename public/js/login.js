/**
 * Client-side form handler for submitting user login credentials and displaying authentication feedback.
 *
 * Responsibilities:
 * - Intercepts `#loginForm` submission and sends `{ email, password }` as JSON via `POST /login`.
 * - Displays success feedback with the returned `username` and redirects to `/` after a 1-second delay.
 * - Surfaces server validation/authentication errors or network failures in `#message`.
 *
 * Dependencies: Browser DOM/Fetch APIs, POST /login endpoint
 * Used by: ../views/login.ejs
 */
const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    try {
        const response = await fetch("/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        const data = await response.json();

        if (response.ok) {
            message.style.color = "green";
            message.textContent = `Login successful! Welcome ${data.username}`;

            setTimeout(() => {
                window.location.href = "/";
            }, 1000);
        } else {
            message.style.color = "red";
            message.textContent = data.message || "Invalid email or password.";
        }

    } catch (error) {
        console.error("Login error:", error);
        message.style.color = "red";
        message.textContent = "Unable to connect to the server.";
    }
});