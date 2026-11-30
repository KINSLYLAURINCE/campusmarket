# CampusMarket Rollback

**Last Updated:** 2026-11-30

## Rollback Principles

- Prefer a forward fix for data-affecting defects; roll back code only when the release is unsafe to keep running.
- Preserve evidence before rollback: logs, audit rows, failing requests, and release identifiers.
- Roll back application code and configuration as a unit.
- Never roll back by editing production `.env` values manually without a change record.
- Do not assume every migration has a safe `down()` method; review it first.

## Decision Table

| Failure Type | Preferred Action |
| --- | --- |
| Frontend build or UI regression | Redeploy previous `frontend/dist` artifact |
| Backend code regression without schema change | Redeploy previous backend commit and reload PHP-FPM |
| Failed migration with no data writes | Review `down()` then run controlled rollback |
| Failed migration with data writes | Stop, preserve data, write forward repair migration |
| Security incident | Contain first, preserve evidence, then apply forward fix or rollback per incident lead |
| Dependency regression | Revert lockfile and reinstall packages, then rerun tests |

## Pre-Rollback Checks

- [ ] Record current commit and target rollback commit.
- [ ] Record current migration status.
- [ ] Review each `down()` method in affected migrations.
- [ ] Confirm database backup exists and restore path is known.
- [ ] Confirm audit rows will not be altered by rollback.
- [ ] Confirm notification to release owner and security contact if security-related.

## Commands

```bash
git rev-parse HEAD
git status --short
git log --oneline -10
php artisan migrate:status
ls -lh /var/backups/campusmarket
ls -ld /var/www/campusmarket/frontend/dist.pre-hardening-*
php artisan down
```

Restore a recorded backup stamp:

```bash
/usr/local/sbin/campusmarket-restore STAMP
php artisan migrate:status
php artisan up
```

For a frontend-only rollback without database restore:

```bash
mv /var/www/campusmarket/frontend/dist /var/www/campusmarket/frontend/dist.failed-$STAMP
cp -a /var/www/campusmarket/frontend/dist.pre-hardening-$STAMP /var/www/campusmarket/frontend/dist
systemctl reload nginx
```

Run validation from `RELEASE-CHECKLIST.md` after rollback and record the result in `SECURITY-EVIDENCE.md`.

## Caveats

- Maintain `AUDIT_LOG` immutability triggers in `2026_11_26_200100_add_audit_log_immutability_triggers.php`; do not roll them back to edit history.
- Public IDs were backfilled by `2026_11_27_000100_backfill_public_ids.php`; reverting them can break route binding and API contracts.
- If rollback changes API response shape, rebuild the frontend from the matching commit.
- If rollback reintroduces a known vulnerability, apply a compensating control before restoring traffic.
