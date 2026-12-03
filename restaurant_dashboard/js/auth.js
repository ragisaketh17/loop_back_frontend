function showLogin() {
  offersLoaded = false;
  selectedRestaurantId = null;
  $("dashboard").hidden = true;
  $("login-panel").hidden = false;
  clearInterval(timer);
  timer = null;
}

function showDashboard(user) {
  $("login-panel").hidden = true;
  $("dashboard").hidden = false;
  if (user) $("admin-user-display").textContent = "👤 " + user;
  if (!$("dashboard").dataset.routeSynced) {
    $("dashboard").dataset.routeSynced = "1";
    const initialPage = resolveDashPageFromPath(window.location.pathname);
    switchDashPage(initialPage, false);
    const baseClean = DASH_PAGE_ROUTES[initialPage] || "/restaurant/home.html";
    if (window.location.pathname !== baseClean) {
      window.history.replaceState({ pageId: initialPage }, "", baseClean + window.location.search);
    }
  }
  if (!timer) timer = setInterval(load, 30000);
}

async function load(force) {
  try {
    let url = "/admin/data?";
    if (selectedRestaurantId) url += "restaurantId=" + selectedRestaurantId + "&";
    if (force === true) url += "refreshReviews=1";

    const res = await fetch(url, { credentials: "include" });
    if (res.status === 401) return showLogin();
    if (!res.ok) throw new Error("Server error " + res.status);
    const data = await res.json();
    customers = data.customers;

    if (data.restaurant) {
      const rest = data.restaurant;
      if ($("header-title")) $("header-title").textContent = "🍽️ " + (rest.name || "Restaurant Dashboard");
      if ($("qr-section-title")) $("qr-section-title").textContent = (rest.name || "Restaurant") + " — Billing QR Standee";
      if ($("qr-standee-venue-name")) $("qr-standee-venue-name").textContent = (rest.name || "LOOP BACK COUNTER").toUpperCase();
      if ($("sidebar-venue-title")) $("sidebar-venue-title").textContent = rest.name || "Restaurant";
      if ($("sidebar-user-display")) $("sidebar-user-display").textContent = rest.name || "Manager";

      if ($("sidebar-venue-name")) $("sidebar-venue-name").textContent = rest.name || "Restaurant";
      if ($("sidebar-owner-name")) $("sidebar-owner-name").textContent = `Owner: ${rest.owner || "Manager"}`;
      if ($("sidebar-email-text")) $("sidebar-email-text").textContent = rest.email || "";

      if ($("prof-business-name")) $("prof-business-name").value = rest.name || "";
      if ($("prof-owner-name")) $("prof-owner-name").value = rest.owner || "";
      if ($("prof-email")) $("prof-email").value = rest.email || "";
      if ($("prof-phone")) $("prof-phone").value = rest.phone || "";
      if ($("prof-address")) $("prof-address").value = rest.address || "";
      if ($("prof-maps-url")) $("prof-maps-url").value = rest.mapsUrl || "";
      if ($("prof-opening-hours")) $("prof-opening-hours").value = rest.openingHours || "";
      if ($("prof-password")) $("prof-password").value = "";
      if ($("prof-card-name")) $("prof-card-name").textContent = rest.name || "Restaurant";
      if ($("prof-card-owner")) $("prof-card-owner").textContent = `Owner: ${rest.owner || "Manager"}`;
      if ($("prof-card-id")) $("prof-card-id").textContent = `#${rest.id || 1}`;
      if ($("prof-card-scan-url") && rest.customerScanUrl) $("prof-card-scan-url").value = rest.customerScanUrl;
      if ($("prof-card-maps-link")) {
        const fallbackMap = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([rest.name, rest.address].filter(Boolean).join(", "))}`;
        $("prof-card-maps-link").href = rest.mapsNavigateUrl || rest.mapsUrl || fallbackMap;
      }
      window.__currentRestaurantInfo = rest;
      populateMailPage(rest, customers);

      const bannerHeading = (rest.bannerTitle || rest.name || "RESTAURANT").toUpperCase();
      if ($("prof-card-banner-title")) $("prof-card-banner-title").textContent = (rest.name || rest.bannerTitle || "Restaurant").toUpperCase();
      if ($("branding-cover-overlay-name")) $("branding-cover-overlay-name").textContent = bannerHeading;

      if (rest.logo) {
        if ($("prof-card-logo")) {
          $("prof-card-logo").src = rest.logo;
          $("prof-card-logo").style.display = "block";
        }
        if ($("prof-card-logo-fallback")) $("prof-card-logo-fallback").style.display = "none";
      } else {
        if ($("prof-card-logo")) $("prof-card-logo").style.display = "none";
        if ($("prof-card-logo-fallback")) $("prof-card-logo-fallback").style.display = "inline";
      }

      if ($("branding-remove-banner-btn")) {
        $("branding-remove-banner-btn").style.display = rest.bannerUrl ? "inline-block" : "none";
      }

      if (rest.logo) {
        if ($("sidebar-logo-img")) {
          $("sidebar-logo-img").src = rest.logo;
          $("sidebar-logo-img").style.display = "block";
        }
        if ($("sidebar-logo-initial")) $("sidebar-logo-initial").style.display = "none";
      } else {
        if ($("sidebar-logo-img")) $("sidebar-logo-img").style.display = "none";
        if ($("sidebar-logo-initial")) $("sidebar-logo-initial").style.display = "inline";
      }

      if ($("branding-title")) $("branding-title").value = rest.bannerTitle || rest.name || "";
      if ($("branding-subtitle")) $("branding-subtitle").value = rest.bannerSubtitle || "";
      if ($("branding-logo-url")) $("branding-logo-url").value = rest.logo || "";
      if ($("branding-cover-url")) $("branding-cover-url").value = rest.bannerUrl || "";
      if ($("branding-insta")) $("branding-insta").value = rest.instagramUrl || "";
      if ($("branding-fb")) $("branding-fb").value = rest.facebookUrl || "";
      if ($("branding-google")) $("branding-google").value = rest.googleReviewUrl || "";

      if ($("branding-preview-btn") && rest.customerScanUrl) {
        $("branding-preview-btn").href = rest.customerScanUrl;
      }

      if ($("mockup-banner-title")) $("mockup-banner-title").textContent = bannerHeading;
      if ($("mockup-banner-sub")) $("mockup-banner-sub").textContent = rest.bannerSubtitle || "Scan · Visit · Win";
      applyBannerPreview(rest.bannerUrl || "");
      if (rest.logo && $("branding-logo-preview")) {
        $("branding-logo-preview").src = rest.logo;
        $("branding-logo-preview").style.display = "block";
        if ($("branding-logo-fallback")) $("branding-logo-fallback").style.display = "none";
      }

      if (rest.qrCodeDataUrl) {
        if ($("counter-qr-image")) $("counter-qr-image").src = rest.qrCodeDataUrl;
        const btnDl = $("btn-download-qr");
        if (btnDl) {
          btnDl.href = "javascript:void(0)";
          btnDl.onclick = (e) => {
            e.preventDefault();
            downloadStandeeWithDetails(rest);
          };
        }
      }

      if (rest.customerScanUrl) {
        if ($("counter-url-text")) $("counter-url-text").textContent = rest.customerScanUrl;
        if ($("btn-preview-scan")) $("btn-preview-scan").href = rest.customerScanUrl;
      }

      if ($("csv-export-link")) {
        $("csv-export-link").href = "/admin/export.csv" + (rest.id ? `?restaurantId=${rest.id}` : "");
      }
    }

    const switcher = $("restaurant-switcher");
    if (data.isMaster && Array.isArray(data.allRestaurants) && data.allRestaurants.length > 0) {
      switcher.style.display = "inline-block";
      switcher.replaceChildren();
      data.allRestaurants.forEach((r) => {
          const opt = document.createElement("option");
          opt.value = r.id;
          opt.textContent = `${r.id}: ${r.business_name} (${r.status})`;
          if (data.restaurant && r.id === data.restaurant.id) opt.selected = true;
          switcher.append(opt);
      });
      switcher.onchange = () => {
        selectedRestaurantId = switcher.value;
        load();
      };
    } else {
      switcher.style.display = "none";
    }

    try { showCards(data.summary, data.google); } catch (err) { console.warn("showCards err:", err); }
    try { showReviews(data.google); } catch (err) { console.warn("showReviews err:", err); }
    try { showOffers(data.offers); } catch (err) { console.warn("showOffers err:", err); }
    try { showCustomers(); } catch (err) { console.warn("showCustomers err:", err); }
    try { showClaims(data.recentClaims); } catch (err) { console.warn("showClaims err:", err); }

    $("updated").textContent = "Updated " + new Date().toLocaleTimeString("en-IN") + " · page v3";
    showDashboard(data.adminUser);

    if (!offersLoaded) {
      offersLoaded = true;
      loadOffers();
    }
  } catch (e) {
    console.error("Dashboard load failed:", e);
    $("updated").textContent = "Could not refresh. Check the server connection.";
  }
}

$("login-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    $("login-error").textContent = "";
    const btn = $("login-submit");
    btn.disabled = true;

    try {
      const res = await fetch("/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
              username: $("username").value.trim(),
              password: $("password").value,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        $("password").value = "";
        load();
      } else {
        $("login-error").textContent = body.error || "Could not sign in.";
      }
    } catch (err) {
      $("login-error").textContent = "Network error. Please try again.";
    } finally {
      btn.disabled = false;
    }
});

$("logout")?.addEventListener("click", async () => {
    await fetch("/admin/logout", { method: "POST" });
    showLogin();
});

$("refresh")?.addEventListener("click", () => load());
$("g-refresh")?.addEventListener("click", () => load(true));
$("search")?.addEventListener("input", showCustomers);

async function initDashboard() {
  try {
    const res = await fetch("/admin/session", { credentials: "include" });
    if (res.ok) {
      const sess = await res.json();
      if (!sess.authenticated) {
        return showLogin();
      }
    }
  } catch (_) {}
  load();
}

initDashboard();
