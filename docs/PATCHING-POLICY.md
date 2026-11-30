# CampusMarket Patching Policy

**Last Updated:** 2026-11-30

## Supported Components

| Component | Evidence Source | Patch Method |
| --- | --- | --- |
| Ubuntu packages | `DEPLOYMENT.md` records Ubuntu 24.04.4 LTS | OS package manager on VPS; verify unattended-upgrade status on host |
| PHP 8.3 and extensions | `DEPLOYMENT.md` | OS package manager; reload PHP-FPM after changes |
| Nginx | `DEPLOYMENT.md` | OS package manager; reload Nginx after config/package changes |
| MySQL | `DEPLOYMENT.md` | OS package manager; coordinated backup before upgrade |
| Composer dependencies | `backend/composer.json`, `backend/composer.lock` | `composer update` with lockfile review and test run |
| npm dependencies | `frontend/package.json`, `frontend/package-lock.json` | `npm install`/`npm audit fix` with lockfile review and test run |
| Let's Encrypt certificates | `DEPLOYMENT.md` records active `certbot.timer` | Certbot renewal; verify timer and certificate dates |
| Application code | Git repository | Deploy reviewed commit using the release checklist |

## Target Windows

| Severity | Target | Notes |
| --- | --- | --- |
| Critical, actively exploited | Patch immediately, target same day | Isolate or apply compensating control while patching |
| High | Within 7 days | Include emergency release if exposure is reachable |
| Moderate | Within 30 days | Bundle with normal release unless exploitability increases |
| Low | Next planned maintenance | Record acceptance if deferred |

## Verification Commands

```bash
cd H:\CampusMarket\backend && composer audit
cd H:\CampusMarket\frontend && npm audit
cd H:\CampusMarket\backend && php artisan test
cd H:\CampusMarket\frontend && npm test
cd H:\CampusMarket\frontend && npm run lint
cd H:\CampusMarket\backend && php artisan route:list
```

Host-level checks to run on the VPS, with outputs stored in the change record:

```bash
systemctl status certbot.timer
nginx -t
php -v
php-fpm8.3 -t
```

Do not print secret values from environment files while performing these checks.

## Change Rules

- Patch from a reviewed commit or package version; do not hand-edit vendored code, `node_modules`, or generated `dist/` files.
- Update lockfiles when dependency versions change.
- Run the release checklist in `RELEASE-CHECKLIST.md` before production deployment.
- Review migrations and rollback path before deploying schema changes.
- Rotate credentials and keys when exposure is confirmed or suspected.
- Record deferrals in `SECURITY-EVIDENCE.md` with rationale and owner.

## Current Evidence Status

- `certbot.timer` was active and certificates were valid to `2027-02-27` per `DEPLOYMENT.md`.
- Dependency audit commands are pending evidence; do not mark them complete until run.
- Unattended OS patching is not evidenced by repository files; verify on the VPS before relying on it.
