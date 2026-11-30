#!/bin/bash
set -euo pipefail
DEST=/var/backups/campusmarket
STAMP=$(date +%Y%m%d%H%M%S)
mkdir -p "$DEST"
read_env() {
  php -r '$f="/var/www/campusmarket/backend/.env"; $k=$argv[1]; foreach(file($f) as $x){ if(strpos($x,$k."=")===0){ echo trim(trim(substr($x, strlen($k)+1)), chr(34).chr(39)); break; }}' "$1"
}
DB_HOST=$(read_env DB_HOST)
DB_PORT=$(read_env DB_PORT)
DB_NAME=$(read_env DB_DATABASE)
DB_USER=$(read_env DB_USERNAME)
DB_PASS=$(read_env DB_PASSWORD)
mysqldump --host="$DB_HOST" --port="$DB_PORT" --user="$DB_USER" --password="$DB_PASS" --single-transaction --quick --no-tablespaces "$DB_NAME" | gzip > "$DEST/db-$STAMP.sql.gz"
tar -czf "$DEST/code-$STAMP.tgz" -C / \
  var/www/campusmarket/backend/.env \
  var/www/campusmarket/backend/app \
  var/www/campusmarket/backend/bootstrap/cache \
  var/www/campusmarket/backend/config \
  var/www/campusmarket/backend/database \
  var/www/campusmarket/backend/routes \
  var/www/campusmarket/backend/composer.json \
  var/www/campusmarket/backend/composer.lock \
  var/www/campusmarket/frontend/dist \
  etc/nginx/sites-available/campus.somady.online \
  etc/nginx/sites-available/campusbak.somady.online \
  etc/ssh/sshd_config
chmod 600 "$DEST"/db-*.sql.gz "$DEST"/code-*.tgz 2>/dev/null || true
find "$DEST" -type f -mtime +14 -delete
logger -t campusmarket-backup "backup completed $STAMP"
