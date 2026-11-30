# CampusMarket Security Rules

**Last Updated:** 2026-11-30

These rules are derived from the current code and are mandatory for changes to this repository.

## Authentication and Sessions

- Use the SPA endpoints in `backend/routes/web.php` for browser auth: `/api/session`, `/api/register`, `/api/login`, `/api/verify-login-otp`, `/api/logout`, `/api/forgot-password`, `/api/verify-reset-otp`, `/api/reset-password`.
- Admin login must complete OTP verification before `Auth::login` is called.
- Regenerate the session after login, OTP verification, registration, and password reset.
- Invalidate the session and rotate the CSRF token on logout.
- Do not allow an admin to use the non-OTP legacy login path; `backend/app/Http/Controllers/Auth/AuthenticatedSessionController.php` rejects admin credentials.
- Password reset must invalidate existing tokens and sessions after success.

## Authorization

- Every non-public API route must remain inside the `auth:sanctum` and `suspended` middleware group in `backend/routes/api.php`.
- Every admin route must remain inside the `admin` middleware group, and admin request classes must derive from `backend/app/Http/Requests/Admin/AdminRequest.php`.
- Use policies or gates for object-level authorization; do not rely on frontend route guards.
- Preserve self-action protections in `backend/app/Support/AdminGuard.php`.
- Preserve last-admin and last-active-admin protections.

## Input Validation

- Validate all external input in FormRequest classes or inline validation before use.
- Keep the current listing constraints: title max 140, description max 2000, price 100..10,000,000 XAF, condition in `New,Like new,Good,Fair`, quantity 0..10,000.
- Keep wallet top-up amount range 500..1,000,000 XAF.
- Keep comment body max 1000 characters.
- Normalize emails with lowercase and trim before lookup, cache keys, or comparison.
- Use public UUIDs from `HasPublicId` in routes and resources; do not expose internal numeric IDs where a public ID is available.

## Secrets and Cryptography

- Never read, print, commit, or paste `.env` values into documentation, logs, tickets, or terminal transcripts.
- Store passwords with Laravel hashing only.
- Store phone numbers through the `encrypted` cast in `App\Models\User`.
- Generate OTPs with `random_int`; store only a hash plus expiry in cache.
- Do not log OTPs, passwords, session cookies, CSRF tokens, API keys, or full phone numbers.
- Do not introduce unauthenticated key material or token storage in `localStorage`; the frontend currently stores only locale state there.

## Data Handling

- Return masked phone data through `UserResource`; never expose `phone`, `password`, or `remember_token` in API responses.
- Treat audit `meta`, IP, and user agent as sensitive; redact or omit values that may contain personal data.
- Keep audit log immutability triggers in place; do not add code paths that update or delete audit rows.
- Keep soft deletes and policy checks for listings; admin restore must remain admin-only.

## Payments and Idempotency

- Keep balance changes inside `DB::transaction` with `lockForUpdate`.
- Require and validate `idempotency_key` for top-up, payment, and refund operations.
- Use unique transaction references and replay the prior result when the same key is retried.
- Reject idempotency keys reused for a different user, order, or amount.
- Audit financial actions after the state change succeeds.

## File Uploads

- Validate both declared extension and detected MIME type before storing an image.
- Allow only `jpg`, `jpeg`, `png`, and `webp`, with a 2048 KB maximum.
- Store uploads on `Storage::disk('local')` under the listing storage area.
- Serve listing images only through the signed route `api.listings.image`.
- Do not make the storage disk public or return arbitrary file paths.

## Frontend

- Keep `VITE_USE_MOCKS=false` in production and keep the Vite guard that enforces it.
- Derive the API base URL from `VITE_API_URL`; do not hardcode localhost in production paths.
- Treat `ProtectedRoute` with `adminOnly` as UX only; all privileged checks belong on the server.
- Generate idempotency keys with `crypto.randomUUID` or `crypto.getRandomValues`.
- Do not surface OTP values in production UI; mock disclosure is allowed only in mock development or test mode.

## Logging, Response, and Headers

- Keep `SecurityHeaders` registered globally in `backend/bootstrap/app.php`.
- Do not remove `nosniff`, `X-Frame-Options: DENY`, referrer policy, permissions policy, or `frame-ancestors 'none'`.
- Do not widen `connect-src`, `object-src`, `base-uri`, `form-action`, or `script-src` without a documented need.
- Keep error responses generic; do not return stack traces in production.
- Write security-relevant events through `App\Support\Audit`.

## Change Control

- Do not edit generated caches, vendor files, `node_modules`, or `dist/` by hand.
- Update migrations forward-only; any rollback must be reviewed before execution.
- Any dependency change requires lockfile updates and security evidence commands recorded in `SECURITY-EVIDENCE.md`.
