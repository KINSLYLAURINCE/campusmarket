# CampusMarket Live Attack Report

**Last Updated:** 2026-11-30

## Status

No live attack, exploitation run, or DAST scan output was found in the repository. Local static and unit verification is recorded in `SECURITY-EVIDENCE.md`; this file remains a reporting template and evidence boundary, not a claim of completed live testing.

## Authorization and Scope

- Authorized targets from the deployment record:
  - `https://campus.somady.online`
  - `https://campusbak.somady.online`
- Repository under review: `https://github.com/KINSLYLAURINCE/campusmarket`
- Allowed evidence: non-destructive requests, response headers, status codes, timing, logs, and source references.
- Prohibited without explicit written approval: destructive payloads, account takeover of real users, financial transactions, denial-of-service tests, data export, credential stuffing against real accounts, or modification of production data.

## Report Structure

| Section | Required Content |
| --- | --- |
| Summary | Target, date, authorization, tester, scope, and stop conditions |
| Method | Tools, request types, rate limits, and safety controls |
| Finding | Endpoint, parameter, precondition, observed response, impact |
| Evidence | Redacted request/response metadata, status code, timestamp, log reference |
| Source Link | File path and line reference explaining the behavior |
| Risk | Severity, affected asset, exploitability, and residual risk |
| Remediation | Concrete change and verification test |
| Result | Fixed, accepted risk, or pending |

## Completed Evidence Commands

```bash
cd H:\CampusMarket\backend && php artisan test
cd H:\CampusMarket\frontend && npm test
cd H:\CampusMarket\frontend && npm run lint
cd H:\CampusMarket\backend && composer audit --locked
cd H:\CampusMarket\frontend && npm audit --audit-level=high
pysemgrep.exe scan --config .semgrep.yml --error
python scripts/generate-sbom.py --check
cd H:\CampusMarket\frontend && npm run build
cd H:\CampusMarket\backend && php artisan route:list --json
cd H:\CampusMarket\backend && php artisan migrate:status
```

## Live Checks Completed

- Frontend and backend security headers returned with HSTS and no-store/no-cache where applicable.
- `/.well-known/security.txt` returned `200` with `text/plain`.
- CSRF cookie flow accepted `X-XSRF-TOKEN`; invalid login credentials returned `422`, not `419`.
- `/api/session`, `/api/v1/session`, `/api/listings`, and `/api/v1/listings` all returned `200`; CORS allow-origin and credentials headers were present.
- General API throttle returned `120` responses with `200` and `10` responses with `429` across 130 concurrent requests.

## Pending Evidence

- GitHub Actions native parser tests, sanitizer tests, and fuzz target build.
- DAST, exploitation, or live attack output.
- Offsite log shipping to an external provider.

Live-header and availability checks should be performed only under the authorization above, recorded as redacted metadata, and linked to `SECURITY-EVIDENCE.md`.

## Source-Only Observations Already Available

- CSRF cookie endpoint was recorded as returning `204` in the deployment evidence.
- Security headers are defined in `backend/app/Http/Middleware/SecurityHeaders.php`.
- Signed image URLs are defined in `backend/app/Models/Listing.php` and enforced in `backend/routes/api.php`.
- Admin routes are protected by `auth:sanctum`, `suspended`, and `admin` middleware in `backend/routes/api.php`.

No additional live result may be recorded here until it is actually performed and evidenced.
