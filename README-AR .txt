# SMART LAB PWA package

## Contents
- `employee-portal.html`: employee portal with PWA manifest and service-worker registration.
- `admin.html`: admin dashboard with PWA manifest and service-worker registration.
- `index.html`: QR request page preserved unchanged as a normal web page.
- `manifest.webmanifest`: install metadata and app shortcuts.
- `smart-lab-sw.js`: caches only app shell pages and local PWA assets; it does not cache patient/API data or the QR request page.
- `icons/`: PWA icons.

## Deployment
Upload the contents of this folder to the same Netlify site root, replacing the corresponding `employee-portal.html` and `admin.html` only after backing up the existing files. Keep the QR route and its `?qr=...` parameter unchanged.

The site must be served over HTTPS. The files assume that `employee-portal.html`, `admin.html`, `manifest.webmanifest`, `smart-lab-sw.js`, and `icons/` are in the same published root directory.

## Install
- iPhone: open the employee portal in Safari, tap Share, then Add to Home Screen.
- Android: open the employee portal in Chrome and use Install app / Add to Home screen.

## Important limits
This is the first PWA conversion layer, not a native App Store / Google Play package. The app requires internet for Supabase sign-in and live patient/request data. The service worker does not cache Supabase API responses or the QR request page. Do not treat the cached HTML as an offline operating mode.

## Validation performed
- Confirmed all three original HTML files were read.
- Confirmed QR page source is copied without PWA modifications.
- Confirmed employee/admin pages receive manifest, Apple web-app metadata, and service-worker registration.
- Static HTML/JSON/file checks only; no live Supabase operations, Netlify deployment, or device testing performed.
