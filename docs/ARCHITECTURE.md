# Samaritan Architecture

Samaritan uses a strict TypeScript Express 5 API backed by PostgreSQL 16 and Prisma.

## Layout

- `api/src/config.ts`: environment validation
- `api/src/app.ts`: Express application
- `api/src/modules/auth`: authentication services and routes
- `api/src/modules/users`: authenticated user profile routes
- `api/prisma`: database schema and migrations
- `docs`: API and architecture documentation

## Authentication

Phone numbers are normalized to E.164 and used as the primary login identifier. Passwords use argon2. Access JWTs contain `{ sub, role }` and expire in 15 minutes; refresh tokens are 32-byte random values, stored as SHA-256 hashes, and expire after 30 days. Refresh rotation atomically revokes the old token and issues a new one. Reuse of a revoked token revokes every active refresh token for the user.

Phone verification and password reset use six-digit OTP codes hashed at rest with five-minute expiry and five maximum attempts. Resending is subject to a 60-second cooldown.

The API uses `USER` and `ADMIN` roles. `requireAuth` validates the access token and active user status; `requireRole` restricts routes by role.

OTP delivery is provided through `SmsProvider`; `ConsoleSmsProvider` prints codes only in development and test, and never in production. Passwords, access/refresh tokens, and authorization headers are not logged.

## Testing

Tests use the separate `samaritan_test` PostgreSQL database configured by `TEST_DATABASE_URL`. The Vitest setup applies migrations before running tests and truncates application tables between tests. Configure this URL in `.env`; do not point it at the development database.

Docker Compose exposes PostgreSQL on host port `5433` by default (native Windows PostgreSQL may already use `5432`). Use port `5433` in local database URLs.

## Errors

The consistent response format is:

```json
{ "error": { "code": "ERROR_CODE", "message": "Human-readable message" } }
```

## Running

Copy `.env.example` to `.env`, start Docker Compose, install API dependencies, generate Prisma, apply migrations, and run `npm run dev` inside `api`. Set `TEST_DATABASE_URL` to the separate test database before running `npm test`.

## Repository layout (transitional)

- `api/`: current API (auth, users, Prisma schema, CI-tested). Target backend.
- `Samaritan/api`: earlier donations prototype (campaigns, Selcom checkout, ledger). Not yet joined to `api/`.
- `Samaritan/mobile`, `Samaritan/web`, `Samaritan/shared`: Expo app, Next.js app and shared package from the initial setup. Not covered by CI yet.

Planned: move the donations code into `api/` against the shared `User` model, then promote `mobile/` and `web/` to the repo root.
