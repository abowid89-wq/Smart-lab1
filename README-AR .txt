SMART LAB PWA Package

1. Package Contents

This package contains the Progressive Web App (PWA) components of the SMART LAB system.

Application Pages

* employee-portal.html: Laboratory employee portal, including employee authentication, duty sessions, assigned locations, and request handling.
* SMART_LAB_admin.html: Main administration dashboard for managing employees, locations, and duty-related information.
* admin.html: Duty roster review and management page.
* index.html: Main QR-based blood collection request page.
* request.html: Alternative blood collection request page.
* update-password.html: Password update and recovery page.

PWA Configuration

* manifest.webmanifest: Employee application metadata and installation settings.
* manifest-admin.webmanifest: Administration application metadata and installation settings.
* smart-lab-sw.js: Service Worker responsible for caching selected application interface files and assets.
* icons/: Application icons.

2. Deployment Requirements

The application files must be published in the correct directory structure on the hosting provider.

Before replacing existing files:

1. Create a backup of the current project files.
2. Verify the file names and directory structure.
3. Preserve the existing QR links and their ?qr=... parameters.
4. Verify the Supabase project configuration.
5. Test the application after deployment.

The website must be served over HTTPS for PWA installation and location-related browser features.

The application expects its HTML files, manifests, Service Worker, and icons to be available under the configured published site directory.

3. Installation

iPhone / iOS

1. Open the employee portal in Safari.
2. Tap the Share button.
3. Select Add to Home Screen.
4. Confirm the installation.

Android

1. Open the employee portal in Chrome.
2. Open the browser menu.
3. Select Install app or Add to Home screen, if available.

4. Offline Support and Limitations

The Service Worker uses a limited caching strategy for selected application pages and local assets.

Important limitations:

* Previously cached application interfaces may remain accessible without an internet connection.
* Supabase authentication requires an active internet connection.
* Patient and request data require an active internet connection.
* Submitting blood collection requests requires an active internet connection.
* Updating request status and managing duty sessions require an active internet connection.
* Patient information and Supabase API responses are not intentionally stored in the application cache.
* The QR request page is excluded from Service Worker caching.

Cached HTML availability must not be interpreted as full offline system functionality.

5. Security Considerations

* Never publish Supabase secret or service-role keys in frontend files.
* Do not use real patient information for unauthorized testing.
* Back up the database before making structural changes.
* Database permissions must be enforced by Supabase policies and backend functions, not frontend controls alone.
* Verify authentication and authorization before production use.

6. Validation Status

The project files have been reviewed and updated incrementally.

The following activities still require actual testing:

* Live Supabase authentication.
* Employee duty session operations.
* Request submission and status updates.
* Administrative permissions.
* Netlify deployment.
* PWA installation on iOS and Android.
* Offline interface behavior.

No claim of successful live deployment or complete production validation should be made until these tests have been performed.

⸻

SMART LAB — Laboratory Workflow Management System
