# CampusMarket Observability

**Last Updated:** 2026-11-30

## Available Signals

| Signal | Source | What It Shows | Access |
| --- | --- | --- | --- |
| Application log | `/var/www/campusmarket/backend/storage/logs/laravel.log` from `DEPLOYMENT.md` | Exceptions, configured channel output, operational errors | VPS filesystem |
| Audit log | `audit_logs` table | Actor, action, target, metadata, IP, user agent, timestamps | `/api/admin/audit-logs`, admin UI, read-only DB query |
| Nginx access log | VPS Nginx configuration | Requests, status codes, response size, upstream timing | VPS filesystem |
| Nginx error log | VPS Nginx configuration | TLS, proxy, and upstream failures | VPS filesystem |
| MySQL state | Database server | Migration status, table sizes, slow query log if enabled | Host DB tooling |
| TLS renewal | `certbot.timer` | Certificate validity and renewal health | `systemctl status certbot.timer` |
| Health check log | `/var/log/campusmarket-health.log` | 15-minute frontend/backend availability status codes | VPS filesystem |
| Backup log | `/var/log/campusmarket-backup.log` | Daily backup completion and failures | VPS filesystem |

## Audit Events in Code

- `admin_otp_requested`, `admin_otp_failed`, `admin_otp_verified` from `AuthController`.
- `listing.created`, `listing.updated`, `listing.deleted`, `listing.reported` from `ListingController`.
- `user.role_updated`, `user.verification_updated`, `user.suspended`, `user.unsuspended` from `AdminUserController`.
- `order.cancelled`, `order.refunded` from `AdminOrderController`.
- `wallet.topup` from `WalletController`.
- `order.created`, `order.paid` from `OrderController`.

## What to Alert On

- Repeated failed logins by email/IP or OTP verification failures.
- OTP resend limit hits on admin login.
- Password reset OTP failures or reset rate-limit hits.
- Any 5xx spike on `campusbak.somady.online`.
- Payment endpoint error rate above baseline.
- Refund events and repeated idempotency replay attempts.
- New admin role grants, admin suspensions, and last-admin guard rejections.
- Audit log update/delete trigger attempts.
- Upload validation failures and 415 image responses.
- Certificate expiry within 30 days or inactive `certbot.timer`.

## Review Queries

Use read-only access. Do not print secrets or full personal values into shared transcripts.

```bash
cd H:\CampusMarket\backend && php artisan route:list
cd H:\CampusMarket\backend && php artisan migrate:status
```

Useful audit filters exposed by `backend/app/Http/Controllers/Api/Admin/AdminAuditLogController.php`:

- `action`
- `actor_public_id`
- `from`
- `to`
- `search`
- `per_page`

## Gaps

- No offsite log target is evidenced in the deployment record.
- No external alerting rules or dashboards are present in the repository.
- No retention policy is defined for `audit_logs`.
- Audit metadata contains personal values; restrict exports.
- Dependency audit, static scan, and live header/rate-limit results are recorded in `SECURITY-EVIDENCE.md`.

## Evidence Rule

Operational checks are complete only when command output, exit code, or a redacted observation is recorded in `SECURITY-EVIDENCE.md`.
