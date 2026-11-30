# CampusMarket Data Inventory

**Last Updated:** 2026-11-30

## Inventory by Store

| Store | Location / Definition | Data Held | Access Path | Protection |
| --- | --- | --- | --- | --- |
| Users | `users` migration and `App\Models\User` | ID, public UUID, name, email, password hash, phone, role, verification, suspension, timestamps | Eloquent; API resources; admin resources | Hidden password/phone, encrypted phone, hashed password, public UUIDs |
| Sessions | `sessions` table via `config/session.php` | Session ID, user ID, IP, user agent, encrypted payload, activity timestamp | Laravel session driver | Cookie session; production secure/encrypt settings must be verified |
| Personal access tokens | `personal_access_tokens` migration | Sanctum token metadata and hashes | Sanctum | Token auth available; SPA currently uses session cookie flow |
| Password reset tokens | `password_reset_tokens` migration | Email, token, created timestamp | Laravel password broker tables | SPA reset uses cache-based OTP service instead |
| Cache | Laravel cache store | Admin login OTP hash/attempts; password reset OTP hash/attempts; rate-limit counters | `Cache` facade | Hashed OTPs, TTLs, attempt caps, normalized hashed email keys |
| Wallets | `wallets` table | One wallet per user, XAF balance | Owner and admin controllers | Unique user ID, row locks, transactions |
| Transactions | `transactions` table | User, order, type, amount, balance after, unique reference | Owner and admin controllers | Unique references, idempotency, transaction records |
| Orders | `orders` table | Listing, buyer, seller, amount, status, idempotency key, paid timestamp | Buyer/seller/admin controllers | Policies, public UUID route binding, unique idempotency key |
| Listings | `listings` table | Seller, title, description, price, category, condition, status, quantity, image path, report count | Public/member/admin controllers | Validation, policies, soft deletes, signed image URLs |
| Comments | `comments` table | Listing, author, body, timestamps | Public and admin controllers | Body validation, React escaping, admin moderation |
| Reports | `reports` table | Listing, reporter, reason, status, resolver, resolution note | Member report endpoint and admin controllers | Unique reporter/listing, admin-only moderation |
| Audit logs | `audit_logs` table | Actor, action, target, metadata, IP, user agent, timestamps | `App\Support\Audit`; admin audit controller | Immutable triggers, admin-only reads, retention not defined |
| Uploaded images | `Storage::disk('local')` via `ListingController::storeImage` | Listing images | Signed route `api.listings.image` | Extension/MIME checks, local disk, one-day signed URL, response MIME allowlist |
| Laravel logs | `backend/storage/logs/laravel.log`, deployment log path | Application errors and configured channel output | Filesystem on VPS | OS permissions; offsite shipping not evidenced |
| Nginx logs | VPS Nginx log locations | Access logs, error logs, request metadata | Filesystem on VPS | OS permissions; retention/policy verify on host |
| Frontend local state | `localStorage` key `campusmarket:locale` | Preferred locale string | Browser | No auth or token storage evidenced in `localStorage` |
| Frontend environment | `frontend/.env.production` | Build-time API URL and mock flag | Vite build | Contains no secret by design; mock flag enforced by `frontend/vite.config.js` |
| Backend environment | `backend/.env` on VPS | Application secrets and production configuration | Runtime only | Do not read, print, commit, or document values |

## Data Flows

```text
Member -> SPA -> /api/login -> session + CSRF cookie -> protected API -> MySQL
Member -> SPA -> /api/wallet/topup -> transaction + idempotency -> wallet/transaction tables
Member -> SPA -> /api/listings -> validation + local image storage -> signed image URL
Admin -> SPA -> /api/admin/* -> admin middleware + AdminRequest -> moderation and audit_logs
System -> email transport -> OTP notification -> user inbox -> OTP verification endpoint
```

## Ownership and Retention

- Application owner: CampusMarket maintainers.
- Data controller context: deployment operator and project owner.
- Retention schedule: not repository-defined.
- Audit rows are immutable by database trigger; retention design must be reviewed before any deletion mechanism is introduced.
- Logs follow the production `LOG_CHANNEL`; `config/logging.php` defaults daily logs to 14 days when that channel is used.
