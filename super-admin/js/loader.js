(async function loadSuperAdminSections() {
    const fetchHtml = (url) => fetch(url, { credentials: "include" }).then((r) => {
        if (!r.ok) throw new Error("Failed to load " + url);
        return r.text();
    }).then((html) => {
        const doc = new DOMParser().parseFromString(html, "text/html");
        return doc.body ? doc.body.innerHTML : html;
    });
    const loadScript = (src) => new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = src;
        s.onload = resolve;
        s.onerror = reject;
        document.body.appendChild(s);
    });
    try {
      if (document.getElementById("sa-overview-slot")) {
        const [sidebarHtml, overviewHtml] = await Promise.all([
            fetchHtml("/super-admin/pages/sidebar.html"),
            fetchHtml("/super-admin/pages/overview.html")
        ]);
        document.getElementById("sa-sidebar-slot").outerHTML = sidebarHtml;
        document.getElementById("sa-overview-slot").outerHTML = overviewHtml;
        await loadScript("/super-admin/js/config.js");
        await loadScript("/super-admin/js/common.js");
        await loadScript("/super-admin/js/dashboard.js");
        return;
      }
      if (document.getElementById("sa-restaurant-modals-slot")) {
        const modalsHtml = await fetchHtml("/super-admin/pages/restaurant-modals.html");
        document.getElementById("sa-restaurant-modals-slot").outerHTML = modalsHtml;
        await loadScript("/super-admin/js/config.js");
        await loadScript("/super-admin/js/common.js");
        await loadScript("/super-admin/js/restaurants.js");
      }
    } catch (err) {
      console.error("Super Admin load error:", err);
    }
})();
