const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");

loginForm.addEventListener("submit", async function(event) {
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
            
            // Redirect to home/dashboard after a brief moment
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