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

Phone numbers are normalized to E.164 and used as the primary login identifier. Passwords use argon2. Access tokens expire in 15 minutes; refresh tokens are 32-byte random values, stored as SHA-256 hashes, and expire after 30 days. Refresh rotation revokes the old token. Reuse of a revoked token revokes every active refresh token for the user.

Phone verification and password reset use six-digit OTP codes hashed at rest with five-minute expiry and five maximum attempts. Resending is subject to a 60-second cooldown.

The API uses `USER` and `ADMIN` roles. `requireAuth` validates the access token and active user status; `requireRole` restricts routes by role.

## Errors

The consistent response format is:

```json
{ "error": { "code": "ERROR_CODE", "message": "Human-readable message" } }
```

## Running

Copy `.env.example` to `.env`, start Docker Compose, install API dependencies, generate Prisma, apply migrations, and run `npm run dev` inside `api`.
