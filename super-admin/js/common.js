(() => {
    const links = [
      ["index.html","Overview","▦","dashboard"],
      ["pages/restaurants.html","Restaurants & Rewards","▣","restaurants"],
      ["pages/banners.html","Campaigns & Banners","📢","banners"],
      ["pages/reviews.html","Reviews","☆","reviews"],
      ["pages/analytics.html","Analytics","⌁","analytics"],
      ["pages/settings.html","Settings","⚙","settings"]
    ];
    const isNested = location.pathname.includes("/pages/");
    const prefix = isNested ? "../" : "";
    const current = document.body.dataset.page || "dashboard";
    const nav = document.getElementById("adminNav");
    if (nav) {
      nav.innerHTML = links.map(([href,label,icon,key]) =>
        `<a class="nav-link ${current===key?"active":""}" href="${prefix}${href}"><span class="nav-icon">${icon}</span><span>${label}</span></a>`
      ).join("");
    }

    const menu = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");
    if (menu && sidebar) menu.addEventListener("click", () => sidebar.classList.toggle("open"));

    const logout = document.getElementById("logoutBtn");
    if (logout) {
      logout.addEventListener("click", async () => {
          try {
            await fetch(`${window.LOOPBACK_API_BASE}${window.LOOPBACK_ADMIN_API.logout}`, {
                method: "POST",
                credentials: "include"
            });
          } catch (e) {

          }
          localStorage.removeItem("superAdminToken");
          sessionStorage.removeItem("loopback_admin_preview");
          location.href = "/super-admin/pages/login.html";
      });
    }

    document.querySelectorAll(".year").forEach(el => el.textContent = new Date().getFullYear());
    const year = document.getElementById("year");
    if (year) year.textContent = new Date().getFullYear();

    window.adminFetch = async (url, options = {}) => {
      const token = localStorage.getItem("superAdminToken");
      const headers = {
        "Content-Type": "application/json",
          ...(options.headers || {})
      };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const res = await fetch(`${window.LOOPBACK_API_BASE}${url}`, {
            ...options,
          credentials: "include",
          headers
      });

      if (res.status === 401 && !location.pathname.includes("login.html")) {
        localStorage.removeItem("superAdminToken");
        location.href = "/super-admin/pages/login.html";
      }

      return res;
    };

    window.showToast = (message, type = "success") => {
      let container = document.getElementById("adminToastContainer");
      if (!container) {
        container = document.createElement("div");
        container.id = "adminToastContainer";
        container.style.cssText = "position:fixed;bottom:24px;right:24px;z-index:9999;display:flex;flex-direction:column;gap:10px;";
        document.body.appendChild(container);
      }
      const toast = document.createElement("div");
      toast.className = `admin-toast toast-${type}`;
      toast.style.cssText = `background:${type === "success" ? "#1b9b70" : "#c34b4b"};color:#fff;padding:12px 20px;border-radius:8px;font-weight:600;font-size:13px;box-shadow:0 6px 20px rgba(0,0,0,0.15);transition:opacity 0.3s;`;
      toast.textContent = message;
      container.appendChild(toast);
      setTimeout(() => {
          toast.style.opacity = "0";
          setTimeout(() => toast.remove(), 300);
      }, 3500);
    };
})();
