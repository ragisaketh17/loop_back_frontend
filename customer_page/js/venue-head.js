(function () {
    try {
      var p = new URLSearchParams(location.search);
      var rid = Number(p.get("restaurantId") || p.get("restaurant_id") || sessionStorage.getItem("lb_restaurant_id") || 1) || 1;
      window.__earlyRid = rid;
      window.__earlyConfigPromise = fetch("/api/config?restaurantId=" + rid);
      window.__earlyMePromise = fetch("/api/me?restaurantId=" + rid, { credentials: "include" });
    } catch (_) {}
    window.addEventListener("DOMContentLoaded", function () {
        var l = document.createElement("link");
        l.rel = "stylesheet";
        l.href = "https://fonts.googleapis.com/css2?family=Anton&family=Poppins:wght@400;500;600;700;800&display=swap";
        document.head.appendChild(l);
    });
})();
