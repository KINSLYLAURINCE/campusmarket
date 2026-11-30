# CampusMarket Incident Response

**Last Updated:** 2026-11-30

## Contact

- Security contact: `mailto:kingslydebruyne17@gmail.com`
- Use the `security.txt` files published under both production hosts for external reports.

## Severity

| Severity | Definition | Example |
| --- | --- | --- |
| SEV-1 | Active compromise, payment integrity failure, or broad data exposure | Admin account takeover, wallet balance manipulation, database exfiltration |
| SEV-2 | Exploitable vulnerability with limited scope or contained abuse | Single-account IDOR, OTP bypass attempt, malicious upload quarantined |
| SEV-3 | Security weakness without confirmed exploitation | Missing header, stale dependency, misconfiguration with no impact observed |
| SEV-4 | Information or hardening request | Documentation gap, low-risk configuration improvement |

## Response Flow

1. **Receive and classify**
   - Record timestamp, reporter, affected host, endpoint, and observed impact.
   - Do not request or store passwords, OTPs, or private keys.

2. **Preserve evidence**
   - Capture request URLs, HTTP status, timestamps, and user/public IDs where lawful.
   - Preserve `backend/storage/logs/laravel.log` and relevant Nginx logs.
   - Query `audit_logs` through the admin audit endpoint or read-only database tooling.
   - Do not update or delete audit rows; database triggers block modification.

3. **Contain**
   - Suspend affected user accounts through admin controls where applicable.
   - Revoke affected Sanctum tokens or invalidate sessions via application tooling if needed.
   - For active payment abuse, pause affected payment endpoints using maintenance mode or application controls.
   - Rotate exposed secrets outside the repository and never print them in the incident record.

4. **Eradicate and recover**
   - Apply the reviewed fix through the release checklist.
   - Run backend tests, frontend tests, lint, and dependency audits.
   - Verify the affected route, policy, rate limit, or payment flow is corrected.
   - Use `ROLLBACK.md` if the fix introduces regressions.

5. **Communicate**
   - Notify the security contact with scope, containment, and recovery status.
   - Keep external messages factual and avoid exposing personal data.
   - Use the disclosure timeline agreed with the reporter.

6. **Post-incident**
   - Add regression tests for the root cause.
   - Update `THREAT-MODEL.md`, `ABUSE-CASES.md`, and `SECURITY-EVIDENCE.md`.
   - Record lessons without secrets or unnecessary personal data.

## Useful Locations

- Laravel log: `/var/www/campusmarket/backend/storage/logs/laravel.log`
- Backend root: `/var/www/campusmarket/backend`
- Nginx sites: `/etc/nginx/sites-available/campusbak.somady.online`, `/etc/nginx/sites-available/campus.somady.online`
- API host: `https://campusbak.somady.online`
- Frontend host: `https://campus.somady.online`

## Evidence Handling

- Treat audit metadata, IP addresses, user agents, email addresses, and phone numbers as confidential.
- Store incident transcripts outside public documentation.
- Do not attach production `.env` files to tickets or reports.
- Mark any command output that contains secrets as restricted and rotate exposed values immediately.
