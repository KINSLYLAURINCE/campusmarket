#!/bin/bash
set -euo pipefail
[ $# -eq 1 ] || { echo "usage: campusmarket-restore STAMP" >&2; exit 1; }
STAMP=$1
DB=/var/backups/campusmarket/db-$STAMP.sql.gz
CODE=/var/backups/campusmarket/code-$STAMP.tgz
[ -f "$DB" ] && [ -f "$CODE" ] || { echo "backup not found" >&2; exit 1; }
read_env() {
  php -r '$f="/var/www/campusmarket/backend/.env"; $k=$argv[1]; foreach(file($f) as $x){ if(strpos($x,$k."=")===0){ echo trim(trim(substr($x, strlen($k)+1)), chr(34).chr(39)); break; }}' "$1"
}
DB_HOST=$(read_env DB_HOST)
DB_PORT=$(read_env DB_PORT)
DB_NAME=$(read_env DB_DATABASE)
DB_USER=$(read_env DB_USERNAME)
DB_PASS=$(read_env DB_PASSWORD)
DEFAULTS=$(mktemp)
trap 'rm -f "$DEFAULTS"' EXIT
chmod 600 "$DEFAULTS"
printf '[client]\nuser=%s\npassword="%s"\nhost=%s\nport=%s\n' "$DB_USER" "$DB_PASS" "$DB_HOST" "$DB_PORT" > "$DEFAULTS"
zcat "$DB" | mysql --defaults-extra-file="$DEFAULTS" "$DB_NAME"
tar -xzf "$CODE" -C /
chown -R www-data:www-data /var/www/campusmarket/backend/storage /var/www/campusmarket/backend/bootstrap/cache
cd /var/www/campusmarket/backend
php artisan config:cache
php artisan route:cache || true
php artisan view:cache
systemctl reload nginx
systemctl reload php8.3-fpm
logger -t campusmarket-restore "restored $STAMP"
