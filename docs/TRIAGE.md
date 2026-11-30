# CampusMarket Security Triage

**Last Updated:** 2026-11-30

## Basis

No completed audit report file was found in the repository. This triage is based on a manual source audit of the current code and deployment record. Dynamic scanner and live attack evidence are not represented here; pending commands are listed in `SECURITY-EVIDENCE.md`.

## Findings

| ID | Severity | Status | Finding | Evidence | Disposition |
| --- | --- | --- | --- | --- | --- |
| SEC-001 | Medium | Confirmed gap | Production security environment values are unverified because `.env` files must not be read or printed | `backend/config/session.php`, `backend/config/app.php`, `DEPLOYMENT.md` | Verify `APP_DEBUG`, `APP_ENV`, `SESSION_ENCRYPT`, `SESSION_SECURE_COOKIE`, `CORS_ALLOWED_ORIGINS` on host without printing values; record pass/fail only |
| SEC-002 | Medium | Confirmed gap | Audit metadata contains personal data; OTP events store email and all audit rows store IP/user agent | `backend/app/Http/Controllers/Api/AuthController.php`, `backend/app/Support/Audit.php`, `backend/database/migrations/2026_11_26_130800_create_audit_logs_table.php` | Define redaction and retention; remove email from OTP audit metadata when operationally acceptable |
| SEC-003 | Medium | Pending verification | Dependency vulnerabilities are not evidenced; lockfiles exist but no current `composer audit` or `npm audit` output was found | `backend/composer.lock`, `frontend/package-lock.json` | Run audit commands in `SECURITY-EVIDENCE.md`; patch by `PATCHING-POLICY.md` windows |
| SEC-004 | Medium | Pending verification | Offsite log shipping is not evidenced; logging supports external channels but deployment record only confirms local log path | `backend/config/logging.php`, `DEPLOYMENT.md` | Configure offsite channel or formally accept local-only logging with monitoring |
| SEC-005 | Low | Confirmed gap | Legacy Breeze auth routes remain alongside SPA auth endpoints, increasing attack surface and review ambiguity | `backend/routes/auth.php`, `backend/routes/web.php` | Confirm whether legacy routes are required; remove or restrict if unused |
| SEC-006 | Low | Confirmed gap | CSP permits inline styles, reducing XSS defense-in-depth | `backend/app/Http/Middleware/SecurityHeaders.php` | Move inline styles to external/nonce-based delivery if feasible |
| SEC-007 | Low | Documentation gap | Email verification middleware exists but is not applied to SPA API routes | `backend/app/Http/Middleware/EnsureEmailIsVerified.php`, `backend/routes/api.php` | Decide product requirement; if required, apply middleware and add tests |
| SEC-008 | Informational | Design note | Frontend admin guard is UX-only; server-side `admin` middleware is the actual authorization boundary | `frontend/src/components/ProtectedRoute.jsx`, `backend/routes/api.php` | No code change required; keep server checks authoritative |
| SEC-009 | Informational | Documentation gap | Handout brief says Laravel 11, but Composer manifest declares Laravel 12 constraints | `backend/composer.json` | Reconcile documentation or dependency target; current docs use manifest as source of truth |
| SEC-010 | Pending | Evidence gap | No current end-to-end attack evidence exists for the live hosts | `LIVE-ATTACK-REPORT.md` | Run only authorized evidence collection listed in `SECURITY-EVIDENCE.md`; do not claim completed scans |

## Priority Order

1. SEC-001: verify production hardening without exposing secrets.
2. SEC-002: reduce personal data in audit metadata and define retention.
3. SEC-003: run dependency audits and patch findings.
4. SEC-004: resolve offsite logging gap.
5. SEC-005 through SEC-007: reduce attack surface and harden policy.

## Acceptance Rule

A finding may be marked closed only when the fix or accepted risk is backed by a file reference, command result, or explicit owner decision recorded in `SECURITY-EVIDENCE.md`.
