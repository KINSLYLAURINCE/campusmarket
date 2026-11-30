# CampusMarket Data Classification

**Last Updated:** 2026-11-30

## Levels

| Level | Meaning | Examples | Handling |
| --- | --- | --- | --- |
| Restricted | Compromise causes account takeover, payment fraud, or legal exposure | Password hashes, OTP hashes, session IDs, CSRF tokens, `APP_KEY`, `.env` files | Never print, commit, log, or include in docs; rotate on suspected exposure |
| Confidential | Personal or financially sensitive data | Email, phone, name, IP, user agent, wallet balance, transactions, audit metadata | Access only for authorized workflows; mask in UI; redact in logs where possible |
| Internal | Business data that should not be public but has lower direct sensitivity | Reports, moderation notes, internal status, admin actions | Admin-only access; audit changes |
| Public | Intended for anonymous visitors | Active listings, public listing images, public category data | Serve with cache and security headers; still validate input |

## Data Element Register

| Data | Classification | Storage / Source | API Exposure | Required Control |
| --- | --- | --- | --- | --- |
| Password hash | Restricted | `users.password` | Never exposed | Laravel `hashed` cast; hidden in `App\Models\User` |
| Remember token | Restricted | `users.remember_token` | Never exposed | Hidden in model; regenerated on session changes |
| Session payload | Restricted | `sessions.payload` | Cookie reference only | Database session driver; production secure/encrypt settings must be verified |
| CSRF token | Restricted | Cookie/session state | Cookie only | SPA sends `X-XSRF-TOKEN` after `/sanctum/csrf-cookie` |
| Admin login OTP | Restricted | Cache hash via `AdminLoginOtpService` | Never exposed | 6-digit `random_int`, hashed, 10-minute TTL, 5 attempts, cache lock |
| Password reset OTP | Restricted | Cache hash via `PasswordResetService` | Never exposed | 6-digit `random_int`, hashed, 10-minute TTL, 5 attempts |
| `APP_KEY` / environment values | Restricted | Deployment `.env` | Never exposed | Do not read or print; rotate if exposed |
| Phone number | Confidential | `users.phone` encrypted cast | `phone_masked` in `UserResource` | Keep hidden and encrypted; avoid audit output |
| Email address | Confidential | `users.email` | Owner/admin resources; OTP responses where required | Normalize, validate, avoid unnecessary audit metadata |
| Name | Confidential | `users.name` | Owner/admin/listings resources | Validate max length; escape in frontend |
| Role / verification / suspension | Internal | `users.role`, `is_verified`, `suspended_at` | User/admin resources | Server-side middleware and policies only |
| Wallet balance | Confidential | `wallets.balance_xaf` | Owner/admin resources | Row locks and transactions for changes |
| Transactions | Confidential | `transactions` table | Owner/admin resources | Unique references; idempotency; no arbitrary mutation |
| Orders | Confidential | `orders` table | Buyer/seller/admin resources | Policy checks; UUID binding; idempotency |
| Listing title/description | Public or Internal | `listings` table | Public when active; internal when deleted | Validate length; treat content as untrusted |
| Listing image | Public when active | `Storage::disk('local')` | Signed temporary URL | MIME allowlist, local disk, signed route |
| Report reason | Internal | `reports.reason`, `resolution_note` | Admin-only | Admin controls; avoid logging full free text |
| Comment body | Public when parent listing is visible | `comments.body` | Public comment list and admin | Validate max 1000; escape in frontend |
| Audit actor/action/target | Internal | `audit_logs` | Admin-only | Immutable triggers; restrict export |
| Audit IP and user agent | Confidential | `audit_logs.ip`, `user_agent` | Admin-only | Retention and redaction policy pending |
| Frontend locale | Internal | `localStorage` key `campusmarket:locale` | Browser local only | Do not store auth state there |

## Retention

- No repository-defined retention schedule was found.
- Audit rows are immutable by database trigger, which means deletion policy must be designed deliberately and reviewed before implementation.
- Laravel log retention depends on production `LOG_CHANNEL`; `config/logging.php` supports daily logs with a default of 14 days when `LOG_DAILY_DAYS` is unset.
- Until retention is documented, do not export audit metadata outside approved incident workflows.
