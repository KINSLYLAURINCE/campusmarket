# CampusMarket Deployment

Deployment date: 2026-11-29

## Live URLs

- Frontend: https://campus.somady.online
- Backend/API: https://campusbak.somady.online
- VPS IP: `84.247.137.170`
- GitHub repository: https://github.com/KINSLYLAURINCE/campusmarket
- Branch: `main`
- Commits: `d1f8337` initial app, `fb59757` pinned production frontend API URL

## VPS Deployment Folder

Application root: `/var/www/campusmarket`

- Laravel backend: `/var/www/campusmarket/backend`
- Laravel public web root: `/var/www/campusmarket/backend/public`
- Laravel env file: `/var/www/campusmarket/backend/.env`
- Laravel storage/logs: `/var/www/campusmarket/backend/storage/logs/laravel.log`
- React frontend source: `/var/www/campusmarket/frontend`
- Built frontend assets: `/var/www/campusmarket/frontend/dist`
- Frontend production env: `/var/www/campusmarket/frontend/.env.production`
- Nginx available sites: `/etc/nginx/sites-available/campusbak.somady.online`, `/etc/nginx/sites-available/campus.somady.online`
- Nginx enabled sites: `/etc/nginx/sites-enabled/campusbak.somady.online`, `/etc/nginx/sites-enabled/campus.somady.online`
- Let's Encrypt certs: `/etc/letsencrypt/live/campusbak.somady.online`, `/etc/letsencrypt/live/campus.somady.online`

## Stack Installed on VPS

- Ubuntu 24.04.4 LTS
- Nginx
- PHP 8.3 with `fpm`, `cli`, `mysql`, `xml`, `mbstring`, `curl`, `zip`, `gd`, `bcmath`, `intl`, `readline`
- Composer 2.7.1
- MySQL with database `campusmarket` and user `campusmarket`@`127.0.0.1`
- Node.js 20.20.2 and npm 10.8.2
- Certbot with the Nginx plugin and active auto-renew timer

## Production Configuration

Backend `.env` on the VPS contains real production values; secrets are intentionally omitted from this document.

- `APP_ENV=production`
- `APP_DEBUG=false`
- `APP_URL=https://campusbak.somady.online`
- `FRONTEND_URL=https://campus.somady.online`
- `LOG_LEVEL=info`
- `DB_CONNECTION=mysql`
- `DB_HOST=127.0.0.1`
- `DB_PORT=3306`
- `DB_DATABASE=campusmarket`
- `DB_USERNAME=campusmarket`
- `DB_PASSWORD` set in `/var/www/campusmarket/backend/.env` only
- `SESSION_DOMAIN=.somady.online`
- `SESSION_SECURE_COOKIE=true`
- `SANCTUM_STATEFUL_DOMAINS=campus.somady.online,campusbak.somady.online`
- `CORS_ALLOWED_ORIGINS=https://campus.somady.online`
- `MAIL_MAILER=smtp`
- `MAIL_HOST=smtp.gmail.com`
- `MAIL_PORT=587`
- `MAIL_SCHEME=smtp`
- `MAIL_USERNAME` set in `/var/www/campusmarket/backend/.env` only
- `MAIL_PASSWORD` set in `/var/www/campusmarket/backend/.env` only
- `MAIL_FROM_ADDRESS` set in `/var/www/campusmarket/backend/.env`
- `MAIL_FROM_NAME` kept from app config
- `DEMO_ADMIN_EMAIL` set in `/var/www/campusmarket/backend/.env` only
- `DEMO_ADMIN_PASSWORD` set in `/var/www/campusmarket/backend/.env` only
- `php artisan admin:credentials` applied after each deployment that changes either value

Frontend production build config is committed as `frontend/.env.production`:

- `VITE_API_URL=https://campusbak.somady.online`
- `VITE_USE_MOCKS=false`

## Deployment Steps Performed

1. Installed VPS packages: Nginx, MySQL, PHP 8.3 and required extensions, Composer, Node.js, npm, Certbot, and the Certbot Nginx plugin.
2. Created MySQL database `campusmarket` and user `campusmarket`@`127.0.0.1`.
3. Cloned `https://github.com/KINSLYLAURINCE/campusmarket.git` into `/var/www/campusmarket`.
4. Copied backend environment config into `/var/www/campusmarket/backend/.env` and applied production app, database, session, Sanctum, and CORS values.
5. Ran `composer install --no-dev --optimize-autoloader`, migrations, seeders, `storage:link`, `config:cache`, and `view:cache`.
6. Installed frontend dependencies and built the React app into `/var/www/campusmarket/frontend/dist`.
7. Created Nginx server blocks for both domains and enabled them.
8. Issued Let's Encrypt certificates for `campus.somady.online` and `campusbak.somady.online` with automatic HTTPS redirect.
9. Set real SMTP credentials from the supplied values, cleared and recached Laravel config, and reloaded PHP-FPM.

## Verification Performed

- Frontend: `https://campus.somady.online/` returned `200`.
- Backend root: `https://campusbak.somady.online/` returned `200`.
- Public API: `https://campusbak.somady.online/api/listings` returned `200` with 6 seeded listings.
- Sanctum CSRF: `https://campusbak.somady.online/sanctum/csrf-cookie` returned `204`.
- Admin login, session, and admin dashboard returned `200` for the seeded admin account.
- CORS preflight from `https://campus.somady.online` returned:
  - `Access-Control-Allow-Origin: https://campus.somady.online`
  - `Access-Control-Allow-Credentials: true`
  - allowed methods `GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS`
- Both Let's Encrypt certificates were valid to 2027-02-27 and `certbot.timer` was active.
- SMTP auth check returned `SMTP_AUTH_OK`.
- Laravel test email send returned `MAIL_SEND_OK`.
- Frontend lint passed with warnings only; frontend production build passed.
- Backend feature suite passed: 108 tests, 522 assertions.

## Redeploy Commands

```bash
ssh root@84.247.137.170
cd /var/www/campusmarket
git pull --ff-only

cd backend
composer install --no-dev --optimize-autoloader
php artisan migrate --force
php artisan storage:link
php artisan optimize:clear
php artisan config:cache
php artisan admin:credentials
php artisan view:cache

cd ../frontend
npm ci
npm run build
```

Run `php artisan db:seed --force` only when provisioning a fresh database; do not include it in routine redeploys.
Run `php artisan admin:credentials` from `backend` on every redeploy; it updates the single admin account without reseeding.

## Rotate SMTP Credentials Later

```bash
ssh root@84.247.137.170
nano /var/www/campusmarket/backend/.env
```

Update `MAIL_USERNAME` and `MAIL_PASSWORD`, then run:

```bash
cd /var/www/campusmarket/backend
php artisan config:clear
php artisan config:cache
systemctl reload php8.3-fpm
```

## Notes

- The old `deploycampus.somady.online` domain did not resolve and is not used.
- Seeding requires `DEMO_ADMIN_EMAIL` and `DEMO_ADMIN_PASSWORD`; remove demo accounts before real public use and set `DEMO_MEMBER_PASSWORD` only if the seeded demo member is retained.
- The served logo is the single canonical asset at `frontend/public/iublogo.jpg`.
