(async function loadRestaurantSections() {
    const sectionFiles = [
      "overview.html",
      "qr-standee.html",
      "offers.html",
      "customers.html",
      "claims.html",
      "reviews.html",
      "branding.html",
      "profile.html",
      "mail.html"
    ];
    const fetchHtml = (url) => fetch(url).then((r) => {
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
    const scripts = [
      "/restaurant/js/core.js",
      "/restaurant/js/overview.js",
      "/restaurant/js/qr-standee.js",
      "/restaurant/js/offers.js",
      "/restaurant/js/branding.js",
      "/restaurant/js/profile.js",
      "/restaurant/js/mail.js",
      "/restaurant/js/auth.js"
    ];
    try {
      const [loginHtml, sidebarHtml, headerHtml, modalsHtml, ...pageHtmls] = await Promise.all([
          fetchHtml("/restaurant/pages/login.html"),
          fetchHtml("/restaurant/pages/sidebar.html"),
          fetchHtml("/restaurant/pages/header.html"),
          fetchHtml("/restaurant/pages/modals.html"),
            ...sectionFiles.map((f) => fetchHtml("/restaurant/pages/" + f))
      ]);
      document.getElementById("login-slot").outerHTML = loginHtml;
      document.getElementById("sidebar-slot").outerHTML = sidebarHtml;
      document.getElementById("header-slot").outerHTML = headerHtml;
      document.getElementById("dash-pages-container").innerHTML = pageHtmls.join("\n");
      document.getElementById("modals-slot").outerHTML = modalsHtml;
      for (const src of scripts) {
        await loadScript(src);
      }
    } catch (err) {
      console.error("Section load error:", err);
    }
})();
