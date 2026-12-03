const $ = (id) => document.getElementById(id);

let customers = [];
let timer = null;
let openEmail = null;
let offersLoaded = false;
let offerRows = [];
let currentOfferLimit = 4;
let selectedRestaurantId = null;

function el(tag, text, cls) {
  const n = document.createElement(tag);
  n.textContent = text;
  if (cls) n.className = cls;
  return n;
}

const fmtTime = (iso) =>
  iso
  ? new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
})
  : "-";

const fmtDay = (iso) =>
  iso
  ? new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
})
  : "-";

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

const starText = (n) => "★".repeat(n || 0) + "☆".repeat(5 - (n || 0));

const DASH_PAGE_ROUTES = {
  "page-overview": "/restaurant/home.html",
  "page-qr": "/restaurant/qr-standee.html",
  "page-offers": "/restaurant/offers.html",
  "page-customers": "/restaurant/customers.html",
  "page-claims": "/restaurant/claims.html",
  "page-reviews": "/restaurant/reviews.html",
  "page-branding": "/restaurant/branding.html",
  "page-mail": "/restaurant/mail.html",
  "page-profile": "/restaurant/profile.html",
};

function resolveDashPageFromPath(pathname) {
  const clean = String(pathname || "").toLowerCase();
  for (const [pageId, route] of Object.entries(DASH_PAGE_ROUTES)) {
    if (clean === route || clean.endsWith("/" + route.split("/").pop())) {
      return pageId;
    }
  }
  if (clean.endsWith("/overview.html")) return "page-overview";
  return "page-overview";
}

function switchDashPage(pageId, pushUrl = true) {
  document.querySelectorAll(".dash-page-view").forEach((p) => p.classList.remove("active"));
  const target = document.getElementById(pageId);
  if (target) target.classList.add("active");

  document.querySelectorAll(".sidebar-item[data-page]").forEach((l) => {
      l.classList.toggle("active", l.getAttribute("data-page") === pageId);
  });

  if (pushUrl && DASH_PAGE_ROUTES[pageId]) {
    const nextUrl = DASH_PAGE_ROUTES[pageId] + window.location.search;
    if (window.location.pathname !== DASH_PAGE_ROUTES[pageId]) {
      window.history.pushState({ pageId }, "", nextUrl);
    }
  }

  $("dashSidebar")?.classList.remove("open");
  $("sidebarBackdrop")?.classList.remove("open");
}

window.addEventListener("popstate", () => {
    if (!$("dashboard")?.hidden) {
      switchDashPage(resolveDashPageFromPath(window.location.pathname), false);
    }
});

document.querySelectorAll(".sidebar-item[data-page]").forEach((link) => {
    link.addEventListener("click", (e) => {
        e.preventDefault();
        const pageId = link.getAttribute("data-page");
        if (pageId) switchDashPage(pageId, true);
    });
});

$("sidebarToggleBtn")?.addEventListener("click", () => {
    $("dashSidebar")?.classList.toggle("open");
    $("sidebarBackdrop")?.classList.toggle("open");
});

$("sidebarBackdrop")?.addEventListener("click", () => {
    $("dashSidebar")?.classList.remove("open");
    $("sidebarBackdrop")?.classList.remove("open");
});

if (typeof openEdit === "function") $("sidebar-open-links")?.addEventListener("click", openEdit);
$("sidebar-logout-btn")?.addEventListener("click", async () => {
    await fetch("/admin/logout", { method: "POST" });
    showLogin();
});
