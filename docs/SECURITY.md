# CampusMarket Security

**Last Updated:** 2026-11-30

CampusMarket is a campus marketplace with a Laravel API and a React/Vite single-page frontend. Users register, create listings, buy items with an internal XAF wallet, comment, report listings, and interact with admin moderation tools.

## Scope

- Backend: `backend/` Laravel application, API routes, policies, middleware, queues, database, local file storage.
- Frontend: `frontend/` React/Vite SPA, browser session state, locale storage.
- Deployment: Nginx, PHP-FPM, MySQL, Let's Encrypt, VPS paths documented in `DEPLOYMENT.md`.
- Native hardening sample: `native/` C parser with bounded input and ASan/UBSan/fuzz targets in CI.
- Out of scope for this handout: third-party email provider internals and physical VPS security.

## Live Systems

- Frontend: `https://campus.somady.online`
- Backend/API: `https://campusbak.somady.online`
- Repository: `https://github.com/KINSLYLAURINCE/campusmarket`
- Deployment record: `DEPLOYMENT.md`
- VPS IP: `84.247.137.170`

## Reporting Security Issues

- Contact: `mailto:kingslydebruyne17@gmail.com`
- DID-style policy: not published; use `frontend/public/.well-known/security.txt` and `backend/public/.well-known/security.txt`.
- Include affected host, endpoint or file path, impact, reproduction steps, and timestamp. Do not include passwords, OTPs, API keys, or full personal data in reports.

## Security Posture Summary

| Area | Current State | Evidence |
| --- | --- | --- |
| Authentication | SPA login uses Laravel session with CSRF cookie; admin login requires email OTP before session creation | `backend/app/Http/Controllers/Api/AuthController.php`, `backend/app/Services/AdminLoginOtpService.php` |
| Password policy | Registration requires minimum 10 characters with mixed case, numbers, and symbols | `backend/app/Http/Controllers/Api/AuthController.php` |
| Authorization | API routes use `auth:sanctum`; admin routes use `admin`; policies enforce listing/order ownership | `backend/routes/api.php`, `backend/app/Policies/` |
| Suspension | `suspended` middleware blocks suspended users on protected API routes | `backend/app/Http/Middleware/EnsureNotSuspended.php` |
| OTP | Admin login and password-reset OTPs are 6-digit, hashed in cache, 10-minute TTL, 5-attempt cap | `backend/app/Services/AdminLoginOtpService.php`, `backend/app/Services/PasswordResetService.php` |
| Payments | Wallet top-up, order payment, and refund use DB transactions, row locks, and idempotency keys | `backend/app/Http/Controllers/Api/WalletController.php`, `backend/app/Http/Controllers/Api/OrderController.php`, `backend/app/Http/Controllers/Api/Admin/AdminOrderController.php` |
| Uploads | Images are validated by extension and `getimagesize`, served through signed temporary URLs with MIME allowlist | `backend/app/Http/Controllers/Api/ListingController.php`, `backend/app/Models/Listing.php` |
| Audit | Audit rows record actor, action, target, IP, user agent; MySQL triggers block update and delete | `backend/app/Support/Audit.php`, `backend/database/migrations/2026_11_26_200100_add_audit_log_immutability_triggers.php` |
| Headers | Global security headers and CSP are appended to responses | `backend/app/Http/Middleware/SecurityHeaders.php` |
| Frontend mocks | Production build fails if `VITE_USE_MOCKS` is not explicitly `false` | `frontend/vite.config.js` |

## Framework Version Note

The handout brief describes Laravel 11, but `backend/composer.json` currently declares `laravel/framework ^12.0`, `laravel/sanctum ^4.0`, and PHP `^8.2`. Treat the Composer manifest and deployed code as the source of truth until the mismatch is reconciled.

## Current Known Gaps

- Production environment hardening values were not inspected because secret-bearing `.env` files must not be read or printed.
- Dependency and live scanner evidence is pending; see `SECURITY-EVIDENCE.md`.
- Offsite log shipping is configured as an available Laravel channel but no active offsite target is evidenced.
- Audit metadata can include email addresses, IP addresses, and user agents; redaction and retention rules are not implemented.
- Legacy Breeze auth routes remain in `backend/routes/auth.php` alongside the SPA auth endpoints.
- `SecurityHeaders` allows inline styles through `style-src 'self' 'unsafe-inline'`.
- Email verification middleware exists, but SPA API routes do not apply it directly.

## Related Documentation

- `SECURITY-RULES.md`
- `THREAT-MODEL.md`
- `DATA-CLASSIFICATION.md`
- `ABUSE-CASES.md`
- `DATA-INVENTORY.md`
- `RELEASE-CHECKLIST.md`
- `PATCHING-POLICY.md`
- `INCIDENT-RESPONSE.md`
- `ROLLBACK.md`
- `OBSERVABILITY.md`
- `TRIAGE.md`
- `PEER-REVIEW.md`
- `LIVE-ATTACK-REPORT.md`
- `SECURITY-EVIDENCE.md`
