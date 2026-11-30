# CampusMarket Threat Model

**Last Updated:** 2026-11-30

## System View

```text
Browser SPA                 Nginx TLS                 Laravel API               Data Stores
campus.somady.online  ->    campusbak.somady.online -> routes, middleware  -> MySQL, cache, sessions
React/Vite                 CSRF cookie/session          policies, services      local image storage
                                                        audit, wallet logic     Laravel log
```

## Trust Boundaries

1. Browser to frontend origin: untrusted user input, XSS risk, locale storage.
2. Frontend to API: cookie-based Laravel session, CSRF cookie, CORS allowlist.
3. API routes to admin routes: role boundary enforced by `admin` middleware and request authorization.
4. Application to database: SQL through Eloquent, transactional money movement, immutable audit rows.
5. Application to local image storage: uploaded content served through signed URL and MIME checks.
6. Application to email delivery: OTP and password reset notifications.

## Assets

- User accounts, roles, verification state, suspension state.
- Password hashes, OTP hashes, session identifiers, CSRF tokens.
- Phone numbers, names, emails, IP addresses, user agents.
- Wallet balances, transactions, orders, refunds.
- Listings, comments, reports, uploaded images.
- Audit log history and admin actions.

## Actors

- Anonymous visitor: browses active listings and public image URLs.
- Registered member: creates listings, comments, reports, buys with wallet.
- Suspended user: blocked from protected API routes.
- Admin: moderates users, listings, reports, comments, orders, wallets, refunds, and audit logs.
- Attacker: attempts credential abuse, authorization bypass, payment fraud, upload abuse, or data leakage.

## STRIDE Summary

| Category | Threat | Current Mitigation | Residual Risk / Gap |
| --- | --- | --- | --- |
| Spoofing | Credential stuffing against member login | `throttle:auth`, Laravel password verification, generic failure message | No account lockout beyond throttle; production rate-limit store not verified |
| Spoofing | Admin password compromise | Admin login requires email OTP before session | OTP email account becomes second factor; no hardware MFA |
| Tampering | Audit log alteration | MySQL triggers block update and delete; model throws on update/delete | Backup integrity and offsite copy not evidenced |
| Tampering | Wallet balance manipulation | Transactions, row locks, unique references, idempotency | Internal payment provider is application-controlled; no external ledger reconciliation evidenced |
| Repudiation | Admin denies moderation action | `Audit::log` records actor, action, target, IP, user agent | Metadata can contain personal data; retention policy pending |
| Information disclosure | Phone number exposure | Encrypted cast, hidden attribute, masked resource | Admins see richer resources; field-level access should remain reviewed |
| Information disclosure | PII in logs or audit meta | Generic errors, masked phone in resources | Audit meta currently includes email on OTP events; IP/user agent stored on all audit rows |
| Denial of service | OTP resend or password-reset spam | Per-IP/account OTP resend limits, `throttle:password-reset`, OTP attempt caps | Production cache and rate-limit store not verified |
| Denial of service | Upload flood | `throttle:uploads`, 2 MB limit, MIME validation | No antivirus or image re-encoding evidenced |
| Elevation of privilege | Member reaches admin endpoints | `admin` middleware, `AdminRequest::authorize`, policies | Frontend `adminOnly` is UX only; server checks are authoritative |
| Elevation of privilege | Self-demotion or last-admin suspension | `AdminGuard::ensureNotSelf`, `ensureNotLastAdmin`, `ensureNotLastActiveAdmin` | Concurrent admin changes are locked in role and suspend flows |
| Authorization bypass | IDOR on listings, orders, reports | Policies, gates, public UUID binding, admin-only routes | Need regression coverage for every object action |
| Payment abuse | Replayed top-up, pay, or refund | Idempotency keys, unique DB constraints, transaction locks | Key reuse across users/orders is rejected in payment/refund paths |
| Upload abuse | Malicious file disguised as image | Extension plus `getimagesize`, MIME allowlist on response, local disk | No re-encoding; signed URLs are valid for one day and can be shared |
| XSS | Stored content in title, description, comments, report reason | Input limits and React escaping | CSP allows inline styles; no sanitization library evidenced |
| CSRF | State-changing requests against cookie session | Laravel CSRF cookie, `credentials: true`, same-site flow | CORS allowlist must remain locked to production origins |
| Supply chain | Vulnerable PHP or npm dependencies | Lockfiles present | `composer audit` and `npm audit` evidence pending |

## Highest-Priority Threats

1. Payment integrity failure through race, replay, or refund abuse.
2. Admin privilege misuse or compromise, including OTP workflow abuse.
3. Personal data leakage through API resources, audit metadata, or logs.
4. Stored XSS or malicious upload leading to session misuse.
5. Operational failure where security headers, rate limits, or TLS is misconfigured.

## Validation Needs

- Run the commands listed in `SECURITY-EVIDENCE.md`.
- Verify production session cookie settings without printing secret values.
- Confirm offsite log shipping or document acceptance of local-only logging.
