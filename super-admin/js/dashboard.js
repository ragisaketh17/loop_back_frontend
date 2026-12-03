function initSuperAdminOverview() {
  const date = document.getElementById("todayDate");
  if (date) {
    date.textContent = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date());
  }

  async function loadDashboard() {
    try {
      const response = await window.adminFetch(window.LOOPBACK_ADMIN_API.dashboard);
      if (!response.ok) return;
      const result = await response.json();
      if (!result.success || !result.data) return;

      const data = result.data;
      const fields = {
        restaurantCount: data.totalRestaurants,
        customerCount: data.totalCustomers,
        rewardCount: data.activeRewards,
        campaignCount: data.publishedCampaigns
      };

      Object.entries(fields).forEach(([id, value]) => {
          const el = document.getElementById(id);
          if (el && value !== undefined && value !== null) {
            el.textContent = Number(value).toLocaleString("en-IN");
          }
      });

      const alertBanner = document.getElementById("pendingAlertBanner");
      const pendingText = document.getElementById("pendingCountText");
      if (alertBanner) {
        const pendingCount = Number(data.pendingApprovals || 0);
        if (pendingCount > 0) {
          alertBanner.style.display = "flex";
          if (pendingText) pendingText.textContent = pendingCount;
        } else {
          alertBanner.style.display = "none";
        }
      }

      const rows = document.getElementById("recentRestaurants");
      if (rows && Array.isArray(data.recentRestaurants)) {
        if (data.recentRestaurants.length === 0) {
          rows.innerHTML = '<tr><td colspan="4" class="empty-state">No registered restaurants yet.</td></tr>';
        } else {
          rows.innerHTML = data.recentRestaurants.map(item => {
              let statusBadge = '<span class="badge badge-success">Active</span>';
              if (item.status === "pending") {
                statusBadge = '<a href="pages/restaurants.html" class="badge badge-warning" style="text-decoration:none;font-weight:600;">⏳ Review</a>';
              } else if (item.status === "suspended") {
                statusBadge = '<span class="badge badge-danger">Suspended</span>';
              }
              return `
              <tr ${item.status === 'pending' ? 'style="background:rgba(255,216,20,0.08);"' : ''}>
                <td><b>${escapeHTML(item.business_name || "—")}</b><br><small style="color:#778197;">${escapeHTML(item.email || "")}</small></td>
                <td>${escapeHTML(item.owner_name || "—")}</td>
                <td><span class="badge badge-info" style="font-weight:700;">👥 ${Number(item.customer_count || 0).toLocaleString("en-IN")}</span></td>
                <td>${statusBadge}</td>
              </tr>
            `;
          }).join("");
        }
      }
    } catch (error) {
      console.warn("Real-time dashboard update error:", error.message);
    }
  }

  loadDashboard();

  setInterval(loadDashboard, 15000);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initSuperAdminOverview);
} else {
  initSuperAdminOverview();
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
