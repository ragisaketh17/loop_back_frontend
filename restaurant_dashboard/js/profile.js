$("sidebar-restaurant-card")?.addEventListener("click", () => {
    switchDashPage("page-profile");
});
$("prof-manage-branding-btn")?.addEventListener("click", () => {
    switchDashPage("page-branding");
});
$("prof-change-banner-btn")?.addEventListener("click", () => {
    switchDashPage("page-branding");
});
$("prof-change-banner-link-btn")?.addEventListener("click", () => {
    switchDashPage("page-branding");
});

$("restaurant-profile-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("prof-msg");
    const btn = $("prof-save-btn");
    if (msg) {
      msg.style.color = "";
      msg.textContent = "";
    }
    if (btn) btn.disabled = true;

    const payload = {
      business_name: $("prof-business-name")?.value.trim(),
      owner_name: $("prof-owner-name")?.value.trim(),
      email: $("prof-email")?.value.trim(),
      phone: $("prof-phone")?.value.trim(),
      address: $("prof-address")?.value.trim(),
      maps_url: $("prof-maps-url")?.value.trim(),
      opening_hours: $("prof-opening-hours")?.value.trim(),
      password: $("prof-password")?.value.trim() || undefined
    };

    try {
      const res = await fetch("/admin/profile" + (selectedRestaurantId ? `?restaurantId=${selectedRestaurantId}` : ""), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        if (msg) {
          msg.style.color = "#c34b4b";
          msg.textContent = data.error || "Failed to update profile.";
        }
      } else {
        if (msg) {
          msg.style.color = "#10b981";
          msg.textContent = "✓ Restaurant profile updated successfully!";
        }
        setTimeout(() => { if (msg) msg.textContent = ""; }, 4000);
        load();
      }
    } catch (err) {
      if (msg) {
        msg.style.color = "#c34b4b";
        msg.textContent = "Network error updating profile.";
      }
    } finally {
      if (btn) btn.disabled = false;
    }
});
