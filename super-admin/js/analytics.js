function escapeHTML(str) {
  return String(str ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
      }[c]));
}

async function initActivityLogsPage() {
  const tbody = document.getElementById("logsTbody");
  if (!tbody) return;

  try {
    const res = await window.adminFetch(window.LOOPBACK_ADMIN_API.activityLogs);
    if (!res.ok) return;
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) {
      if (json.data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="empty-state">No audit logs recorded yet.</td></tr>';
        return;
      }
      tbody.innerHTML = json.data.map(log => `
        <tr>
          <td><strong>#${log.id}</strong></td>
          <td><b>${escapeHTML(log.action)}</b></td>
          <td>${escapeHTML(log.description || "—")}</td>
          <td>${new Date(log.created_at).toLocaleString("en-IN")}</td>
        </tr>
      `).join("");
      }
    } catch (e) {
      console.warn("Logs error:", e.message);
    }
  }

  async function initAnalyticsPage() {
    const visitsTbody = document.getElementById("analyticsVisitsTbody");
    const venuesTbody = document.getElementById("analyticsVenuesTbody");

    try {
      const res = await window.adminFetch(window.LOOPBACK_ADMIN_API.analytics);
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && json.data) {
        const { dailyVisits, topVenues } = json.data;

        if (visitsTbody && Array.isArray(dailyVisits)) {
          visitsTbody.innerHTML = dailyVisits.length === 0 ?
            '<tr><td colspan="2" class="empty-state">No visit data recorded yet.</td></tr>' :
            dailyVisits.map(d => `
            <tr>
              <td>${new Date(d.visit_date).toLocaleDateString("en-IN", { dateStyle: 'medium' })}</td>
              <td><b>${d.count} scans</b></td>
            </tr>
          `).join("");
          }

          if (venuesTbody && Array.isArray(topVenues)) {
            venuesTbody.innerHTML = topVenues.length === 0 ?
              '<tr><td colspan="2" class="empty-state">No venue data recorded yet.</td></tr>' :
              topVenues.map(v => `
            <tr>
              <td><b>${escapeHTML(v.business_name)}</b></td>
              <td><span class="badge badge-info">${v.total_scans} scans</span></td>
            </tr>
          `).join("");
            }
          }
        } catch (e) {
          console.warn("Analytics error:", e.message);
        }
      }

      function runAnalyticsOrLogs() {
        const page = document.body.dataset.page;
        if (page === "activity-logs") initActivityLogsPage();
        else initAnalyticsPage();
      }

      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", runAnalyticsOrLogs);
      } else {
        runAnalyticsOrLogs();
      }
