# CampusMarket Security Evidence

**Last Updated:** 2026-11-30

## Evidence Rules

- A check is `PASS` or `FAIL` only after a command was run and its result recorded.
- A check with no recorded output remains `PENDING`.
- Do not paste secrets, OTPs, tokens, passwords, full phone numbers, or `.env` contents.
- Store the command, date, exit code, and redacted summary.

## Source Evidence

| Control | Evidence | Status |
| --- | --- | --- |
| Deployment topology and live hosts | `DEPLOYMENT.md` | Source confirmed |
| Laravel/Sanctum versions | `backend/composer.json`, `backend/composer.lock` | Source confirmed |
| API route authorization | `backend/routes/api.php` | Source confirmed |
| SPA auth routes and throttles | `backend/routes/web.php` | Source confirmed |
| Legacy auth routes | `backend/routes/auth.php` | Source confirmed |
| Password policy and admin OTP flow | `backend/app/Http/Controllers/Api/AuthController.php` | Source confirmed |
| Admin OTP mechanics | `backend/app/Services/AdminLoginOtpService.php` | Source confirmed |
| Password reset OTP mechanics | `backend/app/Services/PasswordResetService.php` | Source confirmed |
| Suspension enforcement | `backend/app/Http/Middleware/EnsureNotSuspended.php` | Source confirmed |
| Security headers and CSP | `backend/app/Http/Middleware/SecurityHeaders.php` | Source confirmed |
| Rate limiters | `backend/app/Providers/AppServiceProvider.php` | Source confirmed |
| Wallet/order transaction safety | `backend/app/Http/Controllers/Api/WalletController.php`, `backend/app/Http/Controllers/Api/OrderController.php` | Source confirmed |
| Refund safety | `backend/app/Http/Controllers/Api/Admin/AdminOrderController.php`, `backend/app/Support/AdminGuard.php` | Source confirmed |
| Listing authorization and uploads | `backend/app/Http/Controllers/Api/ListingController.php`, `backend/app/Policies/ListingPolicy.php` | Source confirmed |
| Signed image URLs | `backend/app/Models/Listing.php`, `backend/routes/api.php` | Source confirmed |
| Audit immutability | `backend/database/migrations/2026_11_26_200100_add_audit_log_immutability_triggers.php`, `backend/app/Models/AuditLog.php` | Source confirmed |
| Frontend production guard | `frontend/vite.config.js`, `frontend/.env.production` | Source confirmed |
| Security regression tests | `backend/tests/Feature/Api/`, `backend/tests/Feature/Admin/`, `backend/tests/Feature/Auth/` | PASS; 121 tests, 644 assertions |
| Security hardening rules | `.semgrep.yml`, `.github/workflows/security.yml`, `.github/dependabot.yml` | Source confirmed |
| Dependency SBOMs | `sbom/backend.cyclonedx.json`, `sbom/frontend.cyclonedx.json` | Source confirmed; 117 backend and 287 frontend components |
| Native parser hardening | `native/list_parser.c`, `native/Makefile`, `.github/workflows/security.yml` | Source confirmed; local compiler unavailable |

## Command Evidence

| ID | Command | Required Result | Status |
| --- | --- | --- | --- |
| EV-01 | `cd H:\CampusMarket\backend && php artisan test` | Exit code and test summary | PASS; exit 0, 121 tests, 644 assertions, 2026-11-30 |
| EV-02 | `cd H:\CampusMarket\frontend && npm test` | Exit code and test summary | PASS; exit 0, 14 files, 74 tests, 2026-11-30 |
| EV-03 | `cd H:\CampusMarket\frontend && npm run lint` | Exit code and lint summary | PASS; exit 0, 0 errors, 2 `react-hooks/set-state-in-effect` warnings, 2026-11-30 |
| EV-04 | `cd H:\CampusMarket\backend && composer audit --locked` | Exit code and advisory summary | PASS; exit 0, no advisories, 2026-11-30 |
| EV-05 | `cd H:\CampusMarket\frontend && npm audit --audit-level=high` | Exit code and advisory summary | PASS; exit 0, 0 high or critical advisories, 2026-11-30 |
| EV-06 | `cd H:\CampusMarket\backend && composer validate --strict --no-check-publish && vendor/bin/pint --test && vendor/bin/phpstan analyse --no-progress` | Exit code and static analysis summary | PASS; exit 0, no PHPStan errors, 2026-11-30 |
| EV-07 | `pysemgrep.exe scan --config .semgrep.yml --error` | Exit code and finding count | PASS; exit 0, 1 rule, 147 targets, 0 findings, 2026-11-30 |
| EV-08 | `python scripts/generate-sbom.py --check` | Exit code and digest summary | PASS; exit 0, lockfile digests current, 2026-11-30 |
| EV-09 | `cd H:\CampusMarket\frontend && npm run build` | Exit code and build summary | PASS; exit 0, production bundle generated, 2026-11-30 |
| EV-10 | `cd H:\CampusMarket\backend && php artisan route:list --json` | Exit code and route summary | PASS; exit 0, 116 routes, 104 under `api/`, 52 under `/v1/`, 2026-11-30 |
| EV-11 | `cd H:\CampusMarket\backend && php artisan migrate:status` | Exit code and migration summary | PASS; exit 0, 17 migrations Ran, 2026-11-30 |
| EV-12 | Host check: `systemctl status certbot.timer` | Redacted active/inactive result | Source note only: active in `DEPLOYMENT.md` |
| EV-13 | Host check: TLS validity for both production hosts | Expiry date and issuer | Source note only: valid to `2027-02-27` in `DEPLOYMENT.md` |
| EV-14 | Host check: production env setting names only | Pass/fail per required name, no values | PASS; required names present, no values recorded, 2026-11-30 |
| EV-15 | CI job: native parser tests, sanitizer tests, fuzz target build | Exit code and artifact summary | PENDING; requires GitHub Actions runner with C toolchain |
| EV-16 | Live `curl -sSI https://campus.somady.online/` and `curl -sSI https://campusbak.somady.online/api/session` | Security headers and status | PASS; both 200, HSTS present, no-cache/no-store as applicable, 2026-11-30 |
| EV-17 | Live `GET https://campus.somady.online/.well-known/security.txt` | Status and content type | PASS; 200, text/plain, 2026-11-30 |
| EV-18 | Live CSRF cookie plus invalid `POST /api/login` | CSRF enforcement boundary | PASS; cookie set, X-XSRF-TOKEN accepted, invalid credentials returned 422 not 419, 2026-11-30 |
| EV-19 | Live `GET /api/session`, `GET /api/v1/session`, `GET /api/listings`, `GET /api/v1/listings`, CORS header check | Versioning and CORS | PASS; all routes 200, ACAO `https://campus.somady.online`, credentials true, 2026-11-30 |
| EV-20 | 130 concurrent `GET /api/listings` requests | General API throttle | PASS; 120 responses 200 and 10 responses 429, 2026-11-30 |
| EV-21 | VPS cache files, SSH effective config, backup/health cron | Host hardening state | PASS; config/routes/views cached, password auth disabled, root key auth retained, backup daily, health check 15-minute, 2026-11-30 |

## Known Non-Evidence

- Stale generated files under `node_modules/.vite/vitest/` are not accepted as current test evidence.
- No completed audit report file exists in the repository.
- No DAST, pentest, or live exploitation output exists in the repository.
- No offsite logging configuration is evidenced.

## Recording Template

```text
ID: EV-00
Date: YYYY-MM-DD
Command: <command>
Exit code: <code>
Redacted summary: <summary>
Artifact: <path or ticket reference>
Status: PASS | FAIL | PENDING
```
