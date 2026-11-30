#!/bin/bash
set -uo pipefail
LOGFILE=/var/log/campusmarket-health.log
TS=$(date -Is)
FAILED=0
for PAIR in "frontend|https://campus.somady.online/" "backend|https://campusbak.somady.online/api/session"; do
  NAME=${PAIR%%|*}
  URL=${PAIR#*|}
  CODE=$(curl -sS -o /dev/null -w '%{http_code}' --max-time 10 "$URL" || echo 000)
  printf '%s check=%s status=%s\n' "$TS" "$NAME" "$CODE" >> "$LOGFILE"
  case "$CODE" in
    200|301|302|401|403) ;;
    *) FAILED=1 ;;
  esac
done
if [ "$FAILED" -eq 0 ]; then
  logger -t campusmarket-health "checks ok"
else
  logger -t campusmarket-health "check failed"
  exit 1
fi
