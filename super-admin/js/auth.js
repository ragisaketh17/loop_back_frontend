const form = document.getElementById("loginForm");
if (form) {
  form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const message = document.getElementById("loginMessage");
      message.className = "form-message";
      message.textContent = "";

      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value;
      const button = form.querySelector("button[type=submit]");
      button.disabled = true;
      button.textContent = "Checking credentials…";

      try {
        const response = await fetch(`${window.LOOPBACK_API_BASE}${window.LOOPBACK_ADMIN_API.login}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ email, password })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Invalid credentials.");
        }
        if (result.token) {
          localStorage.setItem("superAdminToken", result.token);
        }
        location.href = "/super-admin/index.html";
      } catch (error) {
        message.textContent = error.message || "Unable to connect to the server.";
      } finally {
        button.disabled = false;
        button.textContent = "Sign in to dashboard";
      }
  });
}
