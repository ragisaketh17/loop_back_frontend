(async function loadLandingSections() {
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
    const sectionFiles = [
      "hero.html",
      "portals.html",
      "features.html",
      "how-it-works.html",
      "testimonials.html",
      "faq.html",
      "register.html"
    ];
    try {
      const [headerHtml, footerHtml, ...htmlParts] = await Promise.all([
          fetchHtml("/landing_page/pages/header.html"),
          fetchHtml("/landing_page/pages/footer.html"),
            ...sectionFiles.map((f) => fetchHtml("/landing_page/pages/" + f))
      ]);
      document.getElementById("landing-header-slot").outerHTML = headerHtml;
      document.getElementById("landing-footer-slot").outerHTML = footerHtml;
      const regHtml = htmlParts.pop();
      const modalSplitIdx = regHtml.indexOf('<div class="modal-backdrop"');
      if (modalSplitIdx !== -1) {
        htmlParts.push(regHtml.slice(0, modalSplitIdx));
        document.getElementById("landing-modals-slot").innerHTML = regHtml.slice(modalSplitIdx);
      } else {
        htmlParts.push(regHtml);
      }
      document.getElementById("top").innerHTML = htmlParts.join("\n");
      await loadScript("/landing_page/js/navigation.js");
      await loadScript("/landing_page/js/register.js");
      if (location.hash) {
        const target = document.querySelector(location.hash);
        if (target) target.scrollIntoView();
      }
    } catch (err) {
      console.error("Landing section load error:", err);
    }
})();
