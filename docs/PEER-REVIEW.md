# CampusMarket Peer Review

**Last Updated:** 2026-11-30

## Review Issues and Dispositions

1. **Issue:** Documentation could describe the application as Laravel 11 because the handout brief says Laravel 11, while `backend/composer.json` declares `laravel/framework ^12.0`.
   **Disposition:** Keep the discrepancy explicit. Treat the Composer manifest and deployed code as the source of truth until the version target is reconciled.

2. **Issue:** Security evidence could imply dependency audits, live attacks, or production env checks were completed even though no such results are present in the repository.
   **Disposition:** Mark all dynamic checks as pending. Include commands only, and require recorded exit codes or evidence before any status changes to complete.

3. **Issue:** `security.txt` files could publish an incorrect canonical URL or expiry if both frontend and backend files use the same canonical target.
   **Disposition:** Use each production host as the canonical URL for its own `security.txt` file and set expiry to `2027-11-30T00:00:00Z`.

## Review Standard

- Verify every file path referenced in documentation exists.
- Verify every claimed control has a code or deployment reference.
- Verify no secret, OTP, token, password, or full personal value appears in documentation.
- Verify pending evidence remains marked pending until a command result is recorded.
