async function initSettingsPage() {
  const form = document.getElementById("platformSettingsForm");
  const profileForm = document.getElementById("adminProfileForm");
  const adminNameInput = document.getElementById("adminNameInput");
  const adminEmailInput = document.getElementById("adminEmailInput");
  const profileMsg = document.getElementById("profileMsg");
  const profileSaveBtn = document.getElementById("profileSaveBtn");

  if (form) {
    async function loadSettings() {
      try {
        const res = await window.adminFetch(window.LOOPBACK_ADMIN_API.settings);
        if (!res.ok) return;
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          json.data.forEach(item => {
              const input = form.elements[item.setting_key];
              if (input) {
                input.value = item.setting_value;
              }
          });
        }
      } catch (e) {
        console.warn("Load settings error:", e.message);
      }
    }

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const settings = {
          platform_name: form.elements.platform_name?.value.trim(),
          support_email: form.elements.support_email?.value.trim(),
          auto_approve_venues: form.elements.auto_approve_venues?.value
        };
        if (form.elements.scan_cooldown_minutes) {
          settings.scan_cooldown_minutes = form.elements.scan_cooldown_minutes.value.trim();
        }

        try {
          const res = await window.adminFetch(window.LOOPBACK_ADMIN_API.settings, {
              method: "POST",
              body: JSON.stringify({ settings })
          });
          const json = await res.json();
          if (json.success) {
            window.showToast("Platform configuration saved successfully!");
          } else {
            window.showToast(json.message || "Failed to save settings", "danger");
          }
        } catch (err) {
          window.showToast("Connection error saving settings", "danger");
        }
    });

    loadSettings();
  }

  if (adminNameInput || adminEmailInput) {
    try {
      const meRes = await window.adminFetch("/api/super-admin/me");
      if (meRes.ok) {
        const meJson = await meRes.json();
        if (meJson.success && meJson.admin) {
          if (adminNameInput) adminNameInput.value = meJson.admin.name || "";
          if (adminEmailInput) adminEmailInput.value = meJson.admin.email || "";
        }
      }
    } catch (e) {
      console.warn("Could not load admin profile:", e.message);
    }
  }

  if (profileForm) {
    profileForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (profileMsg) profileMsg.style.display = "none";

        const name = profileForm.elements.name?.value.trim();
        const email = profileForm.elements.email?.value.trim();
        const currentPassword = profileForm.elements.currentPassword?.value;
        const newPassword = profileForm.elements.newPassword?.value;
        const confirmPassword = profileForm.elements.confirmPassword?.value;

        if (newPassword && newPassword !== confirmPassword) {
          showProfileMsg("New password and confirm password do not match.", "danger");
          return;
        }
        if (newPassword && newPassword.length < 6) {
          showProfileMsg("New password must be at least 6 characters.", "danger");
          return;
        }

        if (profileSaveBtn) {
          profileSaveBtn.disabled = true;
          profileSaveBtn.textContent = "Saving...";
        }

        try {
          const res = await window.adminFetch("/api/super-admin/profile", {
              method: "PATCH",
              body: JSON.stringify({ name, email, currentPassword, newPassword, confirmPassword })
          });
          const data = await res.json();

          if (data.success) {
            showProfileMsg(data.message, "success");
            window.showToast(data.message);

            profileForm.elements.currentPassword.value = "";
            if (profileForm.elements.newPassword) profileForm.elements.newPassword.value = "";
            if (profileForm.elements.confirmPassword) profileForm.elements.confirmPassword.value = "";

            if (data.passwordChanged) {
              setTimeout(() => {
                  localStorage.removeItem("superAdminToken");
                  window.location.href = "/super-admin/pages/login.html";
              }, 2000);
            }
          } else {
            showProfileMsg(data.message || "Failed to update profile.", "danger");
          }
        } catch (err) {
          showProfileMsg("Server connection error. Please try again.", "danger");
        } finally {
          if (profileSaveBtn) {
            profileSaveBtn.disabled = false;
            profileSaveBtn.textContent = "Update Account";
          }
        }
    });
  }

  function showProfileMsg(text, type) {
    if (!profileMsg) return;
    profileMsg.textContent = text;
    profileMsg.style.display = "block";
    profileMsg.style.background = type === "success" ? "rgba(72,187,120,0.15)" : "rgba(229,62,62,0.12)";
    profileMsg.style.color = type === "success" ? "#276749" : "#c53030";
    profileMsg.style.border = `1px solid ${type === "success" ? "#9ae6b4" : "#feb2b2"}`;
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initSettingsPage);
} else {
  initSettingsPage();
}
