# CampusMarket Abuse Cases

**Last Updated:** 2026-11-30

## Scope

These abuse cases describe how legitimate features can be misused. Each case maps to a current control and a residual item that must remain visible in review.

## Cases

| ID | Abuse Case | Actor | Current Control | Residual / Follow-up |
| --- | --- | --- | --- | --- |
| AB-01 | Credential stuffing against member login | Outsider | `throttle:auth`; generic auth failure; password hashing | Verify production throttle store and monitor failed-login spikes |
| AB-02 | Admin OTP spray or resend spam | Outsider with admin email | Resend limits per IP/account, 10-minute OTP TTL, 5 verify attempts, cache lock | Email account compromise still bypasses second factor |
| AB-03 | Password reset enumeration | Outsider | `PasswordResetService::sendOtp` returns silently for unknown email; `throttle:password-reset` | Timing and email delivery side channels not measured |
| AB-04 | Session fixation after login | Insider or outsider | `session()->regenerate()` on register, login, OTP verification, reset | Regression tests should cover each path |
| AB-05 | Member accesses another user's order | Member | `OrderPolicy` limits view/pay to buyer, seller, or admin | Keep object-level regression tests |
| AB-06 | Member edits or deletes another listing | Member | `ListingPolicy` enforces owner/admin | Admin override remains intentional and audited |
| AB-07 | Member reports own listing to inflate counter | Member | `ListingPolicy::report` blocks owner report | Reports are deduplicated per reporter/listing |
| AB-08 | Coordinated false reports | Group | Unique reporter/listing constraint; admin report queue | No rate limit specific to reports; monitor report spikes |
| AB-09 | Spam comments on listings | Member | `throttle:api`, auth requirement, body max 1000 | No per-listing comment flooding limit evidenced |
| AB-10 | Replay wallet top-up | Member | Idempotency key, unique transaction reference, row lock, transaction | Client must persist key across retries |
| AB-11 | Double-spend order payment | Buyer | DB transaction, `lockForUpdate`, unique order idempotency key, policy check | Internal ledger is application-controlled; reconciliation pending |
| AB-12 | Duplicate refund payout | Admin or script | Refund idempotency key, unique references, transaction locks, status check | Key reuse across different orders is rejected |
| AB-13 | Last admin removed or suspended | Admin | `AdminGuard` self/last-admin/last-active-admin checks | Concurrent flows are locked in role and suspend paths |
| AB-14 | Admin tampering with audit history | Admin | Immutable triggers and model-level update/delete block | Backup integrity and offsite copy not evidenced |
| AB-15 | PII leakage through audit metadata | Admin/operator | Admin-only audit endpoint | OTP events store email; all events store IP/user agent; redaction/retention pending |
| AB-16 | Malicious image upload | Member | Extension and `getimagesize` checks, MIME allowlist, local disk, signed URL | No antivirus or re-encoding; signed URL can be shared for one day |
| AB-17 | Signed image URL sharing | Member | One-day expiry, `signed` middleware, private cache control | Public sharing remains possible until expiry |
| AB-18 | Stored XSS in listing/comment text | Member | React escaping, input length limits, CSP | CSP currently allows inline styles; no sanitizer evidenced |
| AB-19 | CSRF against cookie session | Outsider | Laravel CSRF cookie and SPA header handling | CORS allowlist must stay restricted to production origins |
| AB-20 | Suspended user continues privileged action | Suspended member | `suspended` middleware on protected API routes | Public listing reads remain intentionally available |
| AB-21 | Frontend admin UI used as authorization | Member | `ProtectedRoute adminOnly` hides UI; server `admin` middleware enforces access | Treat frontend guard as UX only |
| AB-22 | Mock data accidentally used in production | Operator | Vite production guard requires `VITE_USE_MOCKS=false` | Deployment must preserve built production artifacts |

## Review Expectations

- Any new state-changing endpoint must add an abuse case before implementation is considered complete.
- Any new field that can contain personal data must be added to `DATA-CLASSIFICATION.md`.
- Any new financial operation must define idempotency, locking, and audit behavior.
