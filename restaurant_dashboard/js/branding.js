let currentLogoBase64 = null;
let currentCoverBase64 = null;

$("branding-logo-file")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      currentLogoBase64 = evt.target?.result;
      if ($("branding-logo-preview")) {
        $("branding-logo-preview").src = currentLogoBase64;
        $("branding-logo-preview").style.display = "block";
      }
      if ($("branding-logo-fallback")) $("branding-logo-fallback").style.display = "none";
      if ($("sidebar-logo-img")) {
        $("sidebar-logo-img").src = currentLogoBase64;
        $("sidebar-logo-img").style.display = "block";
      }
      if ($("sidebar-logo-initial")) $("sidebar-logo-initial").style.display = "none";
    };
    reader.readAsDataURL(file);
});

function applyBannerPreview(src) {
  const hasBanner = Boolean(src);
  if ($("branding-cover-preview")) {
    $("branding-cover-preview").src = src || "";
    $("branding-cover-preview").style.display = hasBanner ? "block" : "none";
  }
  if ($("branding-cover-overlay")) {
    $("branding-cover-overlay").style.display = hasBanner ? "flex" : "none";
  }
  if ($("branding-cover-placeholder")) {
    $("branding-cover-placeholder").style.display = hasBanner ? "none" : "inline";
  }
  if ($("mockup-banner-img")) {
    $("mockup-banner-img").src = src || "";
    $("mockup-banner-img").style.display = hasBanner ? "block" : "none";
  }
  if ($("sidebar-cover-img")) {
    $("sidebar-cover-img").src = src || "";
    $("sidebar-cover-img").style.display = hasBanner ? "block" : "none";
  }
  if ($("sidebar-cover-fallback")) {
    $("sidebar-cover-fallback").style.display = hasBanner ? "none" : "block";
  }
  if ($("prof-card-cover")) {
    $("prof-card-cover").src = src || "";
    $("prof-card-cover").style.display = hasBanner ? "block" : "none";
  }
  if ($("prof-card-cover-fallback")) {
    $("prof-card-cover-fallback").style.display = hasBanner ? "none" : "block";
  }
  const titleVal = $("branding-title")?.value.trim() || $("prof-card-name")?.textContent || "RESTAURANT NAME";
  if ($("branding-cover-overlay-name")) {
    $("branding-cover-overlay-name").textContent = titleVal.toUpperCase();
  }
}

$("branding-cover-file")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      currentCoverBase64 = evt.target?.result;
      applyBannerPreview(currentCoverBase64);
    };
    reader.readAsDataURL(file);
});

$("branding-cover-url")?.addEventListener("input", (e) => {
    currentCoverBase64 = null;
    applyBannerPreview(e.target.value.trim());
});

$("branding-title")?.addEventListener("input", (e) => {
    const upperTitle = (e.target.value || "RESTAURANT NAME").toUpperCase();
    if ($("mockup-banner-title")) $("mockup-banner-title").textContent = upperTitle;
    if ($("branding-cover-overlay-name")) $("branding-cover-overlay-name").textContent = upperTitle;
});
$("branding-subtitle")?.addEventListener("input", (e) => {
    if ($("mockup-banner-sub")) {
      $("mockup-banner-sub").textContent = e.target.value || "Scan · Visit · Win";
    }
});

$("branding-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("branding-msg");
    const btn = $("branding-save-btn");
    if (msg) {
      msg.style.color = "";
      msg.textContent = "";
    }
    if (btn) btn.disabled = true;

    const payload = {
      logo: currentLogoBase64 || $("branding-logo-url")?.value.trim() || undefined,
      bannerUrl: currentCoverBase64 || $("branding-cover-url")?.value.trim() || undefined,
      bannerTitle: $("branding-title")?.value.trim(),
      bannerSubtitle: $("branding-subtitle")?.value.trim(),
      instagramUrl: $("branding-insta")?.value.trim(),
      facebookUrl: $("branding-fb")?.value.trim(),
      googleReviewUrl: $("branding-google")?.value.trim()
    };

    try {
      const res = await fetch("/admin/branding" + (selectedRestaurantId ? `?restaurantId=${selectedRestaurantId}` : ""), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        if (msg) {
          msg.style.color = "#c34b4b";
          msg.textContent = data.error || "Failed to save branding.";
        }
      } else {
        if (msg) {
          msg.style.color = "#10b981";
          msg.textContent = "✓ Customer page branding & banners saved successfully!";
        }
        setTimeout(() => { if (msg) msg.textContent = ""; }, 4000);
        load();
      }
    } catch (err) {
      if (msg) {
        msg.style.color = "#c34b4b";
        msg.textContent = "Connection error saving branding.";
      }
    } finally {
      if (btn) btn.disabled = false;
    }
});

$("branding-remove-banner-btn")?.addEventListener("click", async () => {
    if (!confirm("Are you sure you want to remove the cover banner image?")) return;
    try {
      const res = await fetch("/admin/remove-banner" + (selectedRestaurantId ? `?restaurantId=${selectedRestaurantId}` : ""), {
          method: "POST"
      });
      const d = await res.json();
      if (d.ok) {
        currentCoverBase64 = null;
        if ($("branding-cover-url")) $("branding-cover-url").value = "";
        applyBannerPreview("");
        if ($("branding-remove-banner-btn")) $("branding-remove-banner-btn").style.display = "none";
        alert("Banner image removed successfully!");
        load();
      } else {
        alert(d.error || "Failed to remove banner.");
      }
    } catch (err) {
      alert("Error removing banner: " + err.message);
    }
});
