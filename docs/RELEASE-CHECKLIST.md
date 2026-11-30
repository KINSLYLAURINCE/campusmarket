# CampusMarket Release Checklist

**Last Updated:** 2026-11-30

This checklist maps the handout's release/security gate (section 9.3) to the current repository.

## 1. Scope and Change Record

- [ ] Record release commit, deployment date, target hosts, and rollback target.
- [ ] Confirm changed files are limited to the intended release.
- [ ] Confirm no secret, `.env`, token, OTP, or private key is included in the change.
- [ ] Update `DEPLOYMENT.md` when production paths, hosts, or stack versions change.

## 2. Secure Coding Review

- [ ] Validate all new external input in FormRequests or equivalent validation.
- [ ] Confirm object-level authorization uses policies/gates and admin routes remain behind `admin`.
- [ ] Confirm `AdminRequest`, `AdminGuard`, `suspended`, and public UUID constraints are intact.
- [ ] Confirm no hardcoded secrets or localhost API URLs in production configuration.
- [ ] Confirm frontend mocks remain disabled in production.

## 3. Data and Cryptography Review

- [ ] Confirm password, OTP, phone, session, and secret handling follows `SECURITY-RULES.md`.
- [ ] Confirm new personal data is classified in `DATA-CLASSIFICATION.md`.
- [ ] Confirm audit metadata does not include OTPs, passwords, tokens, or full phone numbers.
- [ ] Confirm new uploads use the signed image path and MIME allowlist.

## 4. Automated Evidence

Run and record output or exit code in `SECURITY-EVIDENCE.md`.

- [ ] `cd H:\CampusMarket\backend && php artisan test`
- [ ] `cd H:\CampusMarket\frontend && npm test`
- [ ] `cd H:\CampusMarket\frontend && npm run lint`
- [ ] `cd H:\CampusMarket\backend && composer audit --locked`
- [ ] `cd H:\CampusMarket\frontend && npm audit --audit-level=high`
- [ ] `cd H:\CampusMarket\backend && php artisan route:list --json`
- [ ] `cd H:\CampusMarket\backend && php artisan migrate:status`
- [ ] `pysemgrep.exe scan --config .semgrep.yml --error`
- [ ] `python scripts/generate-sbom.py --check`
- [ ] `cd H:\CampusMarket\frontend && npm run build`

## 5. Threat and Abuse Review

- [ ] Update `THREAT-MODEL.md` if trust boundaries or assets changed.
- [ ] Add or update `ABUSE-CASES.md` for new state-changing or financial behavior.
- [ ] Review any new admin capability against last-admin and self-action protections.

## 6. Deployment Hardening

- [ ] Confirm TLS certificates are valid and renewal is active.
- [ ] Confirm Nginx serves only `backend/public` as the Laravel web root.
- [ ] Confirm PHP-FPM and Nginx run with least-privilege service accounts.
- [ ] Confirm production error display is disabled without printing environment values.
- [ ] Confirm HSTS and security headers are present on both production hosts.
- [ ] Confirm SSH password authentication is disabled and root key authentication still works.
- [ ] Confirm daily backup and 15-minute health check cron entries are present.
- [ ] Confirm database backups and restore test are current.

## 7. Observability

- [ ] Confirm Laravel log path and Nginx access/error logs are writable.
- [ ] Confirm audit log ingestion for new admin or financial actions.
- [ ] Confirm alerting for failed logins, OTP failures, payment errors, and 5xx spikes.
- [ ] Record offsite logging status: configured or explicitly accepted as pending.

## 8. Rollback Readiness

- [ ] Identify rollback commit or release artifact.
- [ ] Review all migration `down()` methods before rollback.
- [ ] Confirm asset rollback path for `frontend/dist`.
- [ ] Confirm no destructive data operation is required for rollback.

## 9. Approval Gate

- [ ] Security evidence table updated with run date and command result.
- [ ] Triage items reviewed; open risks accepted or scheduled.
- [ ] Peer-review issues in `PEER-REVIEW.md` dispositioned.
- [ ] Release owner approves deployment.

## Post-Release

- [ ] Smoke test frontend, backend health, CSRF cookie, login, listing browse, wallet, and admin audit endpoints.
- [ ] Monitor logs and security alerts for one release window.
- [ ] Record any incident or anomaly in `INCIDENT-RESPONSE.md` workflow.
