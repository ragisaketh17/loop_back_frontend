// Loop Back — Super Admin API Configuration
window.LOOPBACK_API_BASE = window.LOOPBACK_API_BASE || (window.location.origin.includes(":5000") ? "" : "http://localhost:5000");

window.LOOPBACK_ADMIN_API = {
  login: "/api/super-admin/login",
  logout: "/api/super-admin/logout",
  me: "/api/super-admin/me",
  dashboard: "/api/super-admin/dashboard",
  restaurants: "/api/super-admin/restaurants",
  customers: "/api/super-admin/customers",
  rewards: "/api/super-admin/rewards",
  banners: "/api/super-admin/banners",
  settings: "/api/super-admin/settings",
  activityLogs: "/api/super-admin/activity-logs",
  analytics: "/api/super-admin/analytics"
};
