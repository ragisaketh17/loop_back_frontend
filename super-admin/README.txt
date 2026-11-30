LOOP BACK — SUPER ADMIN FRONTEND STARTER

Contents
- login.html: Super Admin login screen
- dashboard.html: Overview dashboard
- pages/: separate management screens
- css/admin.css: shared responsive styling
- js/: navigation, login request and dashboard API integration placeholders

IMPORTANT
This is the frontend foundation only. It does not create a Super Admin account,
authenticate users by itself, or modify database records. The login and dashboard
API paths are placeholders:
  POST /api/admin/login
  GET  /api/admin/dashboard

Do not expose passwords, database credentials, or admin secrets in frontend files.
Do not treat a frontend-only flag/sessionStorage value as authentication.

NEXT
Share your existing server.js and MySQL table structure. We will adapt the API
routes to your actual project rather than replacing your working restaurant API.

To preview, serve the frontend folder using a local static server. Do not rely on
opening files directly with file:// for API requests.
