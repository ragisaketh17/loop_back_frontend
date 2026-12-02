/**
 * ====================================================================
 * LOOP BACK RESTAURANT DASHBOARD - CONTROLLER SCRIPT (dashboard.js)
 * ====================================================================
 * Core JavaScript logic for managing the Restaurant Admin Dashboard:
 * 
 * TABLE OF CONTENTS:
 *   1. DOM QUERY HELPER & GLOBAL APPLICATION STATE
 *   2. FORMATTING HELPERS (Dates, Times, Durations, Stars)
 *   3. TABLE GENERATION UTILITIES
 *   4. OVERVIEW METRICS & STAT CARDS RENDERER
 *   5. REWARD OFFERS OVERVIEW TABLE
 *   6. CUSTOMERS DIRECTORY & SEARCH FILTER
 *   7. CUSTOMER VISIT HISTORY ACCORDION PANEL
 *   8. GOOGLE REVIEWS & RATING DISPLAY
 *   9. RECENT VOUCHER CLAIMS TABLE
 *  10. AUTHENTICATION & SESSION STATE (Login / Logout / Show Views)
 *  11. CORE DATA FETCHER & POLLING TIMER (load)
 *  12. QUICK ACTIONS (Copy Standee URL, CSV Export)
 *  13. SOCIAL MEDIA & GOOGLE REVIEW LINKS MODAL
 *  14. REWARD OFFERS CRUD EDITOR (Add, Edit, Save, Reset)
 *  15. OFFER LIMIT UPGRADE REQUEST MODAL (Apply for More Offers)
 *  16. SIDEBAR & SUB-PAGE NAVIGATION (switchDashPage)
 *  17. INITIALIZATION CALL
 * ====================================================================
 */

/* ====================================================================
   1. DOM QUERY HELPER & GLOBAL APPLICATION STATE
   ==================================================================== */

/**
 * Shorthand for document.getElementById
 * @param {string} id - The DOM element ID to retrieve
 * @returns {HTMLElement|null}
 */
const $ = (id) => document.getElementById(id);

// Application state variables
let customers = [];              // In-memory list of customer visit records
let timer = null;                  // Auto-refresh interval timer (polls every 30s)
let openEmail = null;              // Email of the customer whose visit accordion is currently open
let offersLoaded = false;          // Flag to prevent redundant offer API fetches
let offerRows = [];                // Editable array of reward offers in the Offers tab
let currentOfferLimit = 4;         // Max allowed offers for this restaurant (default 4)
let selectedRestaurantId = null;   // Active restaurant ID (used by Master Admin view)

/* ====================================================================
   2. FORMATTING HELPERS (Dates, Times, Durations, Stars)
   Format ISO date strings into readable locale strings.
   ==================================================================== */

/**
 * Creates an HTML element with text content and an optional CSS class.
 * @param {string} tag - Tag name (e.g. 'div', 'span', 'b')
 * @param {string|number} text - Text content to set
 * @param {string} [cls] - Optional CSS class name
 * @returns {HTMLElement}
 */
function el(tag, text, cls) {
  const n = document.createElement(tag);
  n.textContent = text;
  if (cls) n.className = cls;
  return n;
}

/** Format ISO to: "24 Nov, 03:45 pm" */
const fmtTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "-";

/** Format ISO to: "24 Nov 2026" */
const fmtDay = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "-";

/** Format ISO to full date and time: "24 Nov 2026, 03:45 pm" */
const fmtFull = (iso) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "-";

/** Converts rating integer (1-5) into star symbols: e.g. "★★★★☆" */
const starText = (n) => "★".repeat(n || 0) + "☆".repeat(5 - (n || 0));

/* ====================================================================
   3. TABLE GENERATION UTILITIES
   Populates table bodies with multi-column rows efficiently.
   ==================================================================== */

/**
 * Replaces the content of a tbody element with rows of cells.
 * @param {HTMLTableSectionElement} tbody - Target <tbody>
 * @param {Array<Array<string|number>>} rows - 2D array of cell values
 */
function fillRows(tbody, rows) {
  tbody.replaceChildren();
  for (const cells of rows) {
    const tr = document.createElement("tr");
    for (const v of cells) tr.append(el("td", String(v)));
    tbody.append(tr);
  }
}

/* ====================================================================
   4. OVERVIEW METRICS & STAT CARDS RENDERER
   Populates the 8 metric cards in the Overview & Stats tab.
   ==================================================================== */

/**
 * Builds and mounts stat cards for Google rating, customer count, visits, and claims.
 * @param {Object} s - Summary metrics object from backend /admin/data
 * @param {Object} g - Google Places rating data from backend
 */
function showCards(s, g) {
  const items = [
    ["Google rating", g && g.rating ? g.rating.toFixed(1) + " ★" : "-"],
    ["Customers", s.customers],
    ["Total visits", s.totalVisits],
    ["Visited today", s.visitedToday],
    ["Visited in last 7 days", s.visited7Days],
    ["New customers today", s.newToday],
    ["Rewards claimed", s.claimed],
    ["Claimed today", s.claimedToday],
  ];

  $("cards").replaceChildren(
    ...items.map(([label, n]) => {
      const c = document.createElement("div");
      c.className = "stat-card";
      c.append(el("div", n, "s-num"), el("div", label, "s-label"));
      return c;
    })
  );
}

/* ====================================================================
   5. REWARD OFFERS OVERVIEW TABLE
   Populates the summary table showing how many diners unlocked each perk.
   ==================================================================== */

/**
 * Renders offer unlock stats in the Overview & Stats page.
 * @param {Array<Object>} offers - List of active restaurant reward tiers
 */
function showOffers(offers) {
  fillRows(
    $("offers-body"),
    offers.map((o) => [
      o.headline,
      `${o.minVisits} visit${o.minVisits === 1 ? "" : "s"}`,
      o.unlocked,
      o.claimed,
      o.unlocked - o.claimed,
    ])
  );
}

/* ====================================================================
   6. CUSTOMERS DIRECTORY & SEARCH FILTER
   Renders customer rows with visit totals and accordion click triggers.
   ==================================================================== */

/**
 * Closes all open customer visit accordion rows.
 */
function closeAllDetails() {
  document.querySelectorAll("#customers-body .detail-row").forEach((r) => r.remove());
  document.querySelectorAll("#customers-body tr.open").forEach((r) => r.classList.remove("open"));
}

/**
 * Filters customer list based on search input and renders matching rows.
 */
function showCustomers() {
  const q = $("search").value.trim().toLowerCase();
  const list = customers.filter((c) => c.email.includes(q));
  const tbody = $("customers-body");
  tbody.replaceChildren();

  let reopen = null;
  for (const c of list) {
    const tr = document.createElement("tr");
    const first = document.createElement("td");
    first.append(el("span", "▾", "arrow"), document.createTextNode(c.email));
    tr.append(first);

    for (const v of [c.visits, c.claimed, fmtTime(c.lastVisit), fmtDay(c.joined)]) {
      tr.append(el("td", String(v)));
    }

    const actionTd = document.createElement("td");
    const mailBtn = document.createElement("button");
    mailBtn.type = "button";
    mailBtn.className = "btn light";
    mailBtn.style.cssText = "padding:4px 10px;font-size:11.5px;border:1px solid var(--line);";
    mailBtn.textContent = "📧 Mail";
    mailBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openCustomerMailComposer(c.email);
    });
    actionTd.append(mailBtn);
    tr.append(actionTd);

    // Toggle customer visit detail on click
    tr.addEventListener("click", () => toggleCustomer(tr, c.email));
    tbody.append(tr);

    // Maintain open accordion state if previously expanded
    if (c.email === openEmail) reopen = [tr, c.email];
  }

  $("customers-empty").hidden = list.length > 0;
  if (reopen) toggleCustomer(reopen[0], reopen[1]);
}

/* ====================================================================
   7. CUSTOMER VISIT HISTORY ACCORDION PANEL
   Fetches detailed timestamp history for a single customer.
   ==================================================================== */

/**
 * Expands or collapses a customer row to display their timestamped visits.
 * @param {HTMLTableRowElement} tr - Table row element clicked
 * @param {string} email - Customer email address
 */
async function toggleCustomer(tr, email) {
  const next = tr.nextElementSibling;
  const wasOpen = next && next.classList.contains("detail-row");
  closeAllDetails();

  if (wasOpen) {
    openEmail = null;
    return;
  }

  openEmail = email;
  tr.classList.add("open");

  // Insert loading state row
  const row = document.createElement("tr");
  row.className = "detail-row";
  const td = document.createElement("td");
  td.colSpan = 6;
  td.append(el("div", "Loading...", "panel muted"));
  row.append(td);
  tr.after(row);

  try {
    const res = await fetch("/admin/customer?email=" + encodeURIComponent(email));
    if (res.status === 401) return showLogin();
    if (!res.ok) throw new Error("Server replied " + res.status);
    renderPanel(td, await res.json());
  } catch (e) {
    console.error("Customer panel error:", e);
    td.replaceChildren(el("div", "Could not load this customer (" + e.message + ").", "panel muted"));
  }
}

/**
 * Generates the contents of the customer detail accordion card.
 * @param {HTMLTableCellElement} td - Table cell container
 * @param {Object} c - Detailed customer object with visits and claims
 */
function renderPanel(td, c) {
  const panel = document.createElement("div");
  panel.className = "panel";

  const hasLog = c.visits.length > 0;
  const firstIso = hasLog ? c.visits[0] : c.joined;
  const lastIso = hasLog ? c.visits[c.visits.length - 1] : c.lastVisit;

  // Key facts summary
  const facts = document.createElement("div");
  facts.className = "facts";
  for (const [label, value] of [
    ["First visit", fmtFull(firstIso)],
    ["Last visit", fmtFull(lastIso)],
    ["Total visits", c.totalVisits],
    ["Joined", fmtFull(c.joined)],
  ]) {
    const f = document.createElement("div");
    f.className = "fact";
    f.append(el("b", label), el("span", String(value)));
    facts.append(f);
  }
  panel.append(facts);

  // Visit timestamps
  panel.append(el("h3", "Visit history (1st to last)"));
  if (!hasLog) {
    panel.append(el("div", "Individual visits are recorded from the latest update onwards. Showing join date as first visit.", "muted"));
  }
  c.visits.forEach((iso, i) => {
    const row = document.createElement("div");
    row.className = "vrow";
    const gap =
      i === 0
        ? "First visit"
        : `${Math.round((new Date(iso) - new Date(c.visits[i - 1])) / 864e5)} day(s) after previous visit`;
    const box = document.createElement("div");
    box.append(el("div", fmtFull(iso)), el("div", gap, "muted"));
    row.append(el("span", i + 1, "vnum"), box);
    panel.append(row);
  });

  // Claimed rewards
  panel.append(el("h3", "Rewards claimed"));
  if (!c.claims.length) panel.append(el("div", "None yet.", "muted"));
  c.claims.forEach((x) => panel.append(el("div", `${x.reward} · ${fmtFull(x.claimedAt)}`)));

  td.replaceChildren(panel);
}

/* ====================================================================
   8. GOOGLE REVIEWS & RATING DISPLAY
   Displays ratings summary and recent diner reviews from Google Places.
   ==================================================================== */

/**
 * Renders Google Places reviews and star ratings.
 * @param {Object} g - Google Places data from backend
 */
function showReviews(g) {
  const sum = $("g-summary");
  sum.replaceChildren();
  if (g && g.rating) {
    sum.append(el("b", g.rating.toFixed(1)), document.createTextNode(` ★  from ${g.count} Google reviews`));
    if (g.updatedAt) sum.append(el("span", `  · updated ${fmtFull(g.updatedAt)}`, "muted"));
  }

  const list = $("g-list");
  list.replaceChildren();
  const reviews = (g && g.reviews) || [];
  for (const r of reviews) {
    const row = document.createElement("div");
    row.className = "rv";
    const top = document.createElement("div");
    top.className = "rv-top";
    top.append(el("strong", r.author || "Google user"), el("span", starText(r.stars), "stars"), el("span", fmtDay(r.publishedAt), "muted"));
    row.append(top);
    if (r.text) row.append(el("p", r.text));
    list.append(row);
  }

  const empty = $("g-empty");
  empty.textContent =
    g && g.rating
      ? 'Google reports ' + g.count + ' ratings but returned no review text for this listing. Click "Refresh reviews" to try again.'
      : "No rating saved yet. Add GOOGLE_PLACES_API_KEY and GOOGLE_PLACE_ID in your configuration, then refresh.";
  empty.hidden = reviews.length > 0;
}

/* ====================================================================
   9. RECENT VOUCHER CLAIMS TABLE
   Renders the audit trail of reward claims redeemed at billing.
   ==================================================================== */

/**
 * Fills the recent claims table with diner email, reward name, and claim time.
 * @param {Array<Object>} claims - List of recent claim records
 */
function showClaims(claims) {
  fillRows(
    $("claims-body"),
    claims.map((c) => [c.email, c.reward, fmtTime(c.claimedAt)])
  );
  $("claims-empty").hidden = claims.length > 0;
}

/* ====================================================================
   10. AUTHENTICATION & SESSION STATE (Login / Logout / Show Views)
   Toggles between the login screen and the admin dashboard.
   ==================================================================== */

/**
 * Switches UI to the logged-out login panel and clears poll timers.
 */
function showLogin() {
  offersLoaded = false;
  selectedRestaurantId = null;
  $("dashboard").hidden = true;
  $("login-panel").hidden = false;
  clearInterval(timer);
  timer = null;
}

/**
 * Switches UI to the active dashboard and starts background polling.
 * @param {string} user - Signed-in restaurant user / manager name
 */
function showDashboard(user) {
  $("login-panel").hidden = true;
  $("dashboard").hidden = false;
  if (user) $("admin-user-display").textContent = "👤 " + user;
  if (!timer) timer = setInterval(load, 30000); // 30-second background poll
}

/* ====================================================================
   11. CORE DATA FETCHER & POLLING TIMER (load)
   Fetches restaurant data, customer logs, claims, and standee URL.
   ==================================================================== */

/**
 * Main routine that fetches all live restaurant data from /admin/data.
 * @param {boolean} [force=false] - If true, forces Google Places refresh
 */
async function load(force) {
  try {
    let url = "/admin/data?";
    if (selectedRestaurantId) url += "restaurantId=" + selectedRestaurantId + "&";
    if (force === true) url += "refreshReviews=1";

    const res = await fetch(url);
    if (res.status === 401) return showLogin();
    if (!res.ok) throw new Error("Server error " + res.status);
    const data = await res.json();
    customers = data.customers;

    // Multi-tenant Restaurant & Standee info binding
    if (data.restaurant) {
      const rest = data.restaurant;
      if ($("header-title")) $("header-title").textContent = "🍽️ " + (rest.name || "Restaurant Dashboard");
      if ($("qr-section-title")) $("qr-section-title").textContent = (rest.name || "Restaurant") + " — Billing QR Standee";
      if ($("qr-standee-venue-name")) $("qr-standee-venue-name").textContent = (rest.name || "LOOP BACK COUNTER").toUpperCase();
      if ($("sidebar-venue-title")) $("sidebar-venue-title").textContent = rest.name || "Restaurant";
      if ($("sidebar-user-display")) $("sidebar-user-display").textContent = rest.name || "Manager";
      // Populate Restaurant Profile in Sidebar Footer (Logo, Cover, Name, Owner, Email)
      if ($("sidebar-venue-name")) $("sidebar-venue-name").textContent = rest.name || "Restaurant";
      if ($("sidebar-owner-name")) $("sidebar-owner-name").textContent = `Owner: ${rest.owner || "Manager"}`;
      if ($("sidebar-email-text")) $("sidebar-email-text").textContent = rest.email || "";

      // Populate Restaurant Profile Page Form & Cards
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

      // Populate Full-Screen Customer Page & Banners Management View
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

      // Update Live Mockup Card & Cover Preview Overlay
      if ($("mockup-banner-title")) $("mockup-banner-title").textContent = bannerHeading;
      if ($("mockup-banner-sub")) $("mockup-banner-sub").textContent = rest.bannerSubtitle || "Scan · Visit · Win";
      applyBannerPreview(rest.bannerUrl || "");
      if (rest.logo && $("branding-logo-preview")) {
        $("branding-logo-preview").src = rest.logo;
        $("branding-logo-preview").style.display = "block";
        if ($("branding-logo-fallback")) $("branding-logo-fallback").style.display = "none";
      }

      // QR Code image & download link with Restaurant Owner Standee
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

      // Customer scan URL display & preview button
      if (rest.customerScanUrl) {
        if ($("counter-url-text")) $("counter-url-text").textContent = rest.customerScanUrl;
        if ($("btn-preview-scan")) $("btn-preview-scan").href = rest.customerScanUrl;
      }

      // CSV export link
      if ($("csv-export-link")) {
        $("csv-export-link").href = "/admin/export.csv" + (rest.id ? `?restaurantId=${rest.id}` : "");
      }
    }

    // Master Admin restaurant dropdown switcher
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

    // Safely render sub-views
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

/* ====================================================================
   12. QUICK ACTIONS (Copy Standee URL, CSV Export)
   ==================================================================== */

// Copy Customer Standee URL to clipboard
$("btn-copy-link")?.addEventListener("click", async () => {
  const url = $("counter-url-text").textContent;
  if (url && url !== "Loading...") {
    try {
      await navigator.clipboard.writeText(url);
      const btn = $("btn-copy-link");
      btn.textContent = "✓ Copied!";
      setTimeout(() => { btn.textContent = "📋 Copy Link"; }, 2000);
    } catch (e) {
      alert("Counter URL: " + url);
    }
  }
});

// Restaurant Login Form Submission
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

// Logout button handlers
$("logout")?.addEventListener("click", async () => {
  await fetch("/admin/logout", { method: "POST" });
  showLogin();
});

// Manual refresh triggers
$("refresh")?.addEventListener("click", () => load());
$("g-refresh")?.addEventListener("click", () => load(true));
$("search")?.addEventListener("input", showCustomers);

/* ====================================================================
   13. CUSTOMER PAGE & BANNERS FULL-SCREEN MANAGEMENT
   Allows restaurant manager to edit their logo, cover banner, and social URLs.
   ==================================================================== */

let currentLogoBase64 = null;
let currentCoverBase64 = null;

// Handle logo file selection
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

// Handle cover banner file selection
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

// Handle cover banner URL paste/typing
$("branding-cover-url")?.addEventListener("input", (e) => {
  currentCoverBase64 = null;
  applyBannerPreview(e.target.value.trim());
});

// Live text update on mockup card & banner overlay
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

// Submit Branding Form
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

// Remove Banner Button Handler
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

// Profile Page navigation triggers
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

// Submit Restaurant Profile Form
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

/**
 * Downloads a complete printable QR Standee card with restaurant name, owner, and links.
 */
async function downloadStandeeWithDetails(rest) {
  const canvas = document.createElement("canvas");
  canvas.width = 1000;
  canvas.height = 1400;
  const ctx = canvas.getContext("2d");

  // Deep wine gradient background
  const grad = ctx.createLinearGradient(0, 0, 1000, 1400);
  grad.addColorStop(0, "#280016");
  grad.addColorStop(1, "#440026");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1000, 1400);

  // Border frame
  ctx.strokeStyle = "#FFD814";
  ctx.lineWidth = 14;
  ctx.strokeRect(30, 30, 940, 1340);

  // Gold header badge
  ctx.fillStyle = "#FFD814";
  ctx.font = "bold 26px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("↻ LOOP BACK LOYALTY BILLING COUNTER", 500, 110);

  // Restaurant Business Name
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 54px Impact, sans-serif";
  const rName = (rest.name || "RESTAURANT").toUpperCase();
  ctx.fillText(rName, 500, 185);

  // Restaurant Owner Name
  ctx.fillStyle = "#FFD814";
  ctx.font = "600 28px sans-serif";
  ctx.fillText(`Restaurant Owner: ${rest.owner || "Manager"}`, 500, 235);

  // White Card for QR code
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(160, 280, 680, 700, 28);
  } else {
    ctx.rect(160, 280, 680, 700);
  }
  ctx.fill();

  // Instruction inside QR card
  ctx.fillStyle = "#111111";
  ctx.font = "bold 25px sans-serif";
  ctx.fillText("SCAN WITH CAMERA TO COLLECT REWARDS", 500, 335);

  // Load and draw QR code image
  if (rest.qrCodeDataUrl) {
    const qrImg = new Image();
    qrImg.crossOrigin = "anonymous";
    await new Promise((resolve) => {
      qrImg.onload = resolve;
      qrImg.onerror = resolve;
      qrImg.src = rest.qrCodeDataUrl;
    });
    ctx.drawImage(qrImg, 210, 380, 580, 580);
  }

  ctx.fillStyle = "#666666";
  ctx.font = "500 22px sans-serif";
  ctx.fillText("Instant Visit Stamps · Zero App Download Required", 500, 1020);

  // Footer
  ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
  ctx.font = "600 22px sans-serif";
  ctx.fillText("Powered by Loop Back Loyalty Platform · Team Up!", 500, 1220);

  // Trigger download
  const dlLink = document.createElement("a");
  dlLink.download = `${(rest.name || "restaurant").toLowerCase().replace(/[^a-z0-9]/g, "-")}-standee-card.png`;
  dlLink.href = canvas.toDataURL("image/png");
  dlLink.click();
}

$("links-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("links-msg");
  const btn = $("links-save");
  msg.style.color = "";
  msg.textContent = "";
  btn.disabled = true;

  try {
    const res = await fetch("/admin/links", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        instagramUrl: $("l-insta").value,
        facebookUrl: $("l-fb").value,
        googleReviewUrl: $("l-google").value,
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.status === 401) return showLogin();
    if (!res.ok) throw new Error(body.error || "Could not save.");

    $("l-insta").value = body.instagramUrl || "";
    $("l-fb").value = body.facebookUrl || "";
    $("l-google").value = body.googleReviewUrl || "";
    msg.style.color = "#17803d";
    msg.textContent = "Saved. Customers see the new links next time they open the page.";
  } catch (err) {
    msg.textContent = err.message;
  } finally {
    btn.disabled = false;
  }
});

/* ====================================================================
   14. REWARD OFFERS CRUD EDITOR (Add, Edit, Save, Reset)
   ==================================================================== */

/**
 * Displays error or success feedback on the offers management view.
 * @param {string} text - Message text
 * @param {boolean} ok - True for success, false for error
 */
function oeMessage(text, ok) {
  const m = $("oe-msg");
  m.className = "err" + (ok ? " ok" : "");
  m.textContent = text;
}

/**
 * Builds the editable offer rows table in the Reward Offers tab.
 */
function renderOfferRows() {
  const list = $("oe-list");
  list.replaceChildren();

  offerRows.forEach((o, i) => {
    const row = document.createElement("div");
    row.className = "oe-row";

    const field = (cls, type, key, placeholder) => {
      const inp = document.createElement("input");
      inp.className = cls;
      inp.type = type;
      inp.value = o[key] ?? "";
      inp.placeholder = placeholder;
      inp.setAttribute("aria-label", placeholder);
      inp.addEventListener("input", () => { o[key] = inp.value; });
      return inp;
    };

    const del = document.createElement("button");
    del.type = "button";
    del.className = "btn light";
    del.style.border = "1px solid var(--line)";
    del.textContent = "Delete";
    del.addEventListener("click", () => {
      offerRows.splice(i, 1);
      updateOfferLimitUI();
      renderOfferRows();
    });

    row.append(
      field("oe-v", "number", "minVisits", "Visits"),
      field("oe-i", "text", "icon", "Icon"),
      field("oe-t", "text", "headline", "Title"),
      field("oe-m", "text", "text", "Message shown to diner"),
      del
    );
    list.append(row);
  });
}

const toRows = (offers) =>
  offers.map((o) => ({
    minVisits: o.minVisits,
    icon: o.icon,
    headline: o.headline,
    text: o.text,
  }));

/**
 * Updates UI badges showing the current offers count vs restaurant limit.
 */
function updateOfferLimitUI() {
  const count = offerRows.length;
  const curCountEl = $("current-offers-count");
  const maxLimitEl = $("max-offers-limit");
  const maxLimitTextEl = $("max-offers-limit-text");
  const sideBadgeEl = $("side-offers-badge");
  const applyLimitVal = $("apply-current-limit-val");

  if (curCountEl) curCountEl.textContent = count;
  if (maxLimitEl) maxLimitEl.textContent = currentOfferLimit;
  if (maxLimitTextEl) maxLimitTextEl.textContent = currentOfferLimit;
  if (sideBadgeEl) sideBadgeEl.textContent = `${count}/${currentOfferLimit} Max`;
  if (applyLimitVal) applyLimitVal.value = `${currentOfferLimit} offers (currently using ${count})`;

  const addBtn = $("oe-add");
  if (addBtn) {
    if (count >= currentOfferLimit) {
      addBtn.style.opacity = "0.6";
      addBtn.title = `You have reached your limit of ${currentOfferLimit} offers. Click 'Apply for More Offers' to request an increase.`;
    } else {
      addBtn.style.opacity = "1";
      addBtn.title = "";
    }
  }
}

/**
 * Fetches configured offers and max limit from /admin/offers.
 */
async function loadOffers() {
  try {
    const res = await fetch("/admin/offers");
    if (res.status === 401) return showLogin();
    if (!res.ok) throw new Error("Failed to load offers");
    const json = await res.json();
    offerRows = toRows(json.offers || []);
    if (json.rewardLimit) {
      currentOfferLimit = Number(json.rewardLimit);
    }
    updateOfferLimitUI();
    renderOfferRows();
  } catch (e) {
    oeMessage("Could not load the offers from server.", false);
  }
}

// Add new offer tier
$("oe-add")?.addEventListener("click", () => {
  if (offerRows.length >= currentOfferLimit) {
    oeMessage(
      `You have reached your limit of ${currentOfferLimit} offers. Please click 'Apply for More Offers' to request an increase from Super Admin.`,
      false
    );
    $("apply-more-offers-modal")?.showModal();
    return;
  }
  const max = offerRows.reduce((m, o) => Math.max(m, Number(o.minVisits) || 0), 0);
  offerRows.push({ minVisits: max + 1, icon: "🎁", headline: "", text: "" });
  updateOfferLimitUI();
  renderOfferRows();
});

// Save reward offers
$("oe-save")?.addEventListener("click", async () => {
  oeMessage("", false);
  const btn = $("oe-save");
  btn.disabled = true;

  try {
    const res = await fetch("/admin/offers", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        offers: offerRows.map((o) => ({
          minVisits: Number(o.minVisits),
          icon: o.icon,
          headline: o.headline,
          text: o.text,
        })),
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.status === 401) return showLogin();
    if (!res.ok) throw new Error(body.error || "Could not save the offers.");

    offerRows = toRows(body.offers);
    if (body.rewardLimit) currentOfferLimit = Number(body.rewardLimit);
    updateOfferLimitUI();
    renderOfferRows();
    oeMessage("Saved. Customers see the new offers next time they open the page.", true);
    load();
  } catch (err) {
    oeMessage(err.message, false);
  } finally {
    btn.disabled = false;
  }
});

// Reset reward offers to system defaults
$("oe-reset")?.addEventListener("click", async () => {
  if (!window.confirm("Reset all offers to the built-in defaults?")) return;
  try {
    const res = await fetch("/admin/offers/reset", { method: "POST" });
    const body = await res.json().catch(() => ({}));
    if (res.status === 401) return showLogin();
    if (!res.ok) throw new Error(body.error || "Could not reset.");

    offerRows = toRows(body.offers);
    updateOfferLimitUI();
    renderOfferRows();
    oeMessage("Offers reset to the defaults.", true);
    load();
  } catch (err) {
    oeMessage(err.message, false);
  }
});

/* ====================================================================
   15. OFFER LIMIT UPGRADE REQUEST MODAL (Apply for More Offers)
   Restaurants submit an application to Super Admin for higher reward tier limit.
   ==================================================================== */
$("btn-apply-more-offers")?.addEventListener("click", () => {
  const msg = $("apply-offers-msg");
  if (msg) msg.textContent = "";
  $("apply-more-offers-modal")?.showModal();
});
$("apply-close-btn")?.addEventListener("click", () => $("apply-more-offers-modal")?.close());
$("apply-close-x")?.addEventListener("click", () => $("apply-more-offers-modal")?.close());

$("apply-offers-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const reqLimit = Number($("apply-requested-limit").value);
  const reason = $("apply-reason").value.trim();
  const msg = $("apply-offers-msg");
  const btn = $("apply-submit-btn");
  msg.style.color = "var(--err)";
  msg.textContent = "";
  btn.disabled = true;

  try {
    const res = await fetch("/admin/apply-more-offers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requestedLimit: reqLimit,
        reason: reason,
        restaurant_id: selectedRestaurantId || 1,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to submit request.");
    alert("Your application for " + reqLimit + " offers has been submitted to Super Admin!");
    $("apply-more-offers-modal")?.close();
  } catch (err) {
    msg.textContent = err.message || "Failed to submit application.";
  } finally {
    btn.disabled = false;
  }
});

/* ====================================================================
   16. SIDEBAR & SUB-PAGE NAVIGATION (switchDashPage)
   Allows seamless tab switching between separate page sections.
   ==================================================================== */

/**
 * Activates a specific sub-page view and updates sidebar highlight.
 * @param {string} pageId - ID of the target page container (e.g. 'page-qr')
 */
function switchDashPage(pageId) {
  document.querySelectorAll(".dash-page-view").forEach((p) => p.classList.remove("active"));
  const target = document.getElementById(pageId);
  if (target) target.classList.add("active");

  document.querySelectorAll(".sidebar-item[data-page]").forEach((l) => {
    l.classList.toggle("active", l.getAttribute("data-page") === pageId);
  });

  // Close mobile drawer if open
  $("dashSidebar")?.classList.remove("open");
  $("sidebarBackdrop")?.classList.remove("open");
}

// Bind clicks on all sidebar navigation links
document.querySelectorAll(".sidebar-item[data-page]").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const pageId = link.getAttribute("data-page");
    if (pageId) switchDashPage(pageId);
  });
});

// Mobile drawer toggle buttons
$("sidebarToggleBtn")?.addEventListener("click", () => {
  $("dashSidebar")?.classList.toggle("open");
  $("sidebarBackdrop")?.classList.toggle("open");
});

$("sidebarBackdrop")?.addEventListener("click", () => {
  $("dashSidebar")?.classList.remove("open");
  $("sidebarBackdrop")?.classList.remove("open");
});

// Sidebar links modal & sign out triggers
$("sidebar-open-links")?.addEventListener("click", openEdit);
$("sidebar-logout-btn")?.addEventListener("click", async () => {
  await fetch("/admin/logout", { method: "POST" });
  showLogin();
});

/* ====================================================================
   17. CUSTOMER EMAIL TEMPLATES & COMPOSER
   ==================================================================== */

function getMailTemplates(venueName) {
  const name = venueName || "Our Restaurant";
  return {
    offer: {
      subject: `🎁 Special Loyalty Offer Waiting at ${name}!`,
      message: `Hi there!\n\nAs a valued Loop Back diner at ${name}, we have a special reward waiting for you on your next visit.\n\nJust scan our counter QR code when you dine in to collect your visit stamp and unlock your discount!`
    },
    miss_you: {
      subject: `👋 We Miss You at ${name} — Come Grab a Bite!`,
      message: `Hello!\n\nIt's been a little while since your last visit to ${name}. Stop by this week for your favorite dishes and add another visit stamp toward your next free reward!\n\nWe look forward to hosting you soon.`
    },
    weekend: {
      subject: `🎉 Weekend Special & Loyalty Perks at ${name}!`,
      message: `Happy Weekend!\n\nCelebrate with friends and family at ${name}. Dine with us this weekend and scan at the billing counter to keep progressing toward your VIP rewards!`
    },
    thank_you: {
      subject: `⭐ Thank You for Dining at ${name}!`,
      message: `Thank you for visiting ${name}!\n\nWe appreciate your support and hope you loved your meal. Your loyalty stamps are saved — see you again soon for your next reward!`
    },
    custom: {
      subject: `Update from ${name}`,
      message: ""
    }
  };
}

function updateMailPreview() {
  const venue = window.__currentRestaurantInfo?.name || "Restaurant";
  const addr = window.__currentRestaurantInfo?.address || "";
  if ($("mail-preview-venue")) $("mail-preview-venue").textContent = venue.toUpperCase();
  if ($("mail-preview-subject")) $("mail-preview-subject").textContent = $("mail-subject")?.value.trim() || "Email Subject";
  if ($("mail-preview-body")) $("mail-preview-body").textContent = $("mail-message")?.value || "Write your message...";
  if ($("mail-preview-address")) $("mail-preview-address").textContent = addr || venue;
  if ($("mail-preview-location-box")) {
    $("mail-preview-location-box").style.display = $("mail-include-location")?.checked ? "block" : "none";
  }
}

function applyMailTemplate(tplKey) {
  const venue = window.__currentRestaurantInfo?.name || "Restaurant";
  const tpls = getMailTemplates(venue);
  const tpl = tpls[tplKey] || tpls.offer;
  if ($("mail-subject")) $("mail-subject").value = tpl.subject;
  if ($("mail-message")) $("mail-message").value = tpl.message;
  document.querySelectorAll(".mail-tpl-btn").forEach((btn) => {
    const active = btn.getAttribute("data-tpl") === tplKey;
    btn.style.background = active ? "#FFD814" : "";
    btn.style.color = active ? "#111" : "";
    btn.style.fontWeight = active ? "700" : "";
  });
  updateMailPreview();
}

function populateMailPage(rest, customerList) {
  const sel = $("mail-customer-select");
  if (sel) {
    const prev = sel.value;
    sel.replaceChildren();
    const defaultOpt = document.createElement("option");
    defaultOpt.value = "";
    defaultOpt.textContent = `-- Choose a diner (${(customerList || []).length} total) --`;
    sel.append(defaultOpt);
    (customerList || []).forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.email || "";
      opt.textContent = `${c.email || ""} (${c.visits || 0} visits)`;
      sel.append(opt);
    });
    if (prev) sel.value = prev;
  }
  const targetSel = $("mail-target-type");
  if (targetSel && targetSel.options[1]) {
    targetSel.options[1].textContent = `All Customers of This Restaurant (${(customerList || []).length})`;
  }
  if ($("mail-subject") && !$("mail-subject").value) {
    applyMailTemplate("offer");
  } else {
    updateMailPreview();
  }
}

function openCustomerMailComposer(email) {
  switchDashPage("page-mail");
  if ($("mail-target-type")) $("mail-target-type").value = "single";
  if ($("mail-single-recipient-wrap")) $("mail-single-recipient-wrap").style.display = "block";
  if ($("mail-customer-select")) $("mail-customer-select").value = email || "";
  if ($("mail-recipient-email")) $("mail-recipient-email").value = email || "";
  if (!$("mail-subject")?.value) applyMailTemplate("offer");
  updateMailPreview();
}

document.querySelectorAll(".mail-tpl-btn").forEach((btn) => {
  btn.addEventListener("click", () => applyMailTemplate(btn.getAttribute("data-tpl")));
});

$("mail-target-type")?.addEventListener("change", (e) => {
  const isSingle = e.target.value === "single";
  if ($("mail-single-recipient-wrap")) $("mail-single-recipient-wrap").style.display = isSingle ? "block" : "none";
});

$("mail-customer-select")?.addEventListener("change", (e) => {
  if ($("mail-recipient-email") && e.target.value) {
    $("mail-recipient-email").value = e.target.value;
  }
});

["mail-subject", "mail-message"].forEach((id) => {
  $(id)?.addEventListener("input", updateMailPreview);
});
$("mail-include-location")?.addEventListener("change", updateMailPreview);

$("customer-mail-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("mail-status-msg");
  const btn = $("mail-send-btn");
  const targetType = $("mail-target-type")?.value || "single";
  const recipientEmail = $("mail-recipient-email")?.value.trim() || $("mail-customer-select")?.value || "";
  const subject = $("mail-subject")?.value.trim();
  const message = $("mail-message")?.value.trim();
  const includeLocation = Boolean($("mail-include-location")?.checked);

  if (msg) {
    msg.style.color = "";
    msg.textContent = "";
  }
  if (targetType === "single" && !recipientEmail) {
    if (msg) msg.textContent = "Please choose or enter a customer email address.";
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.textContent = "Sending email...";
  }

  try {
    const res = await fetch("/admin/mail-customers" + (selectedRestaurantId ? `?restaurantId=${selectedRestaurantId}` : ""), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType, recipientEmail, subject, message, includeLocation })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      if (msg) {
        msg.style.color = "#c34b4b";
        msg.textContent = data.error || "Failed to send email.";
      }
    } else {
      if (msg) {
        msg.style.color = "#10b981";
        msg.textContent = "✓ " + (data.message || "Email sent successfully!");
      }
      setTimeout(() => { if (msg) msg.textContent = ""; }, 5000);
    }
  } catch (err) {
    if (msg) {
      msg.style.color = "#c34b4b";
      msg.textContent = "Network error sending email.";
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "📤 Send Email to Customer";
    }
  }
});

/* ====================================================================
   18. INITIALIZATION CALL
   Triggers initial data load when the script is parsed and ready.
   ==================================================================== */
load();
