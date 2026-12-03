(function loadCustomerFonts() {
    const fontLink = document.createElement("link");
    fontLink.rel = "stylesheet";
    fontLink.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700&display=swap";
    document.head.appendChild(fontLink);
})();

(async function loadCustomerSections() {
    const viewFiles = ["home.html", "history.html", "explore.html", "profile.html"];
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
    try {
      const [loginHtml, modalsHtml, ...viewHtmls] = await Promise.all([
          fetchHtml("/customer_page/pages/login.html"),
          fetchHtml("/customer_page/pages/modals.html"),
            ...viewFiles.map((f) => fetchHtml("/customer_page/pages/" + f))
      ]);
      document.getElementById("customer-login-slot").outerHTML = loginHtml;
      document.querySelector(".app-scroll-body").innerHTML = viewHtmls.join("\n");
      document.getElementById("customer-modals-slot").outerHTML = modalsHtml;
      await loadScript("/customer_page/js/scanner.js");
      await loadScript("/customer_page/js/script.js");
    } catch (err) {
      console.error("Customer section load error:", err);
    }
})();
