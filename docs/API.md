# Samaritan API

All error responses use:

```json
{ "error": { "code": "ERROR_CODE", "message": "Human-readable message" } }
```

Authentication routes are rate-limited. Passwords must contain at least eight
characters, including a letter and a number. Phone numbers accept Tanzanian
national (`07...` or `7...`) and international (`255...` or `+255...`) formats;
responses use E.164.

## `POST /auth/register`

Request:

```json
{"fullName":"Asha M.","phone":"0712345678","email":"asha@example.com","password":"Password1"}
```

Response `201` (the password hash is never returned):

```json
{"user":{"id":"uuid","fullName":"Asha M.","phone":"+255712345678","email":"asha@example.com","role":"USER","phoneVerifiedAt":null,"status":"ACTIVE","createdAt":"2026-01-01T10:00:00.000Z","updatedAt":"2026-01-01T10:00:00.000Z"}}
```

Errors: `400 VALIDATION_ERROR` or `400 INVALID_PHONE`; `409 USER_EXISTS` for a duplicate phone or email.

## `POST /auth/verify-phone`

```json
{"phone":"+255712345678","code":"123456"}
```

Response `200`: `{"verified":true}`.

Errors: `400 VALIDATION_ERROR` or `400 INVALID_OTP`; `429 OTP_ATTEMPTS_EXCEEDED` after five incorrect attempts.

## `POST /auth/resend-otp`

```json
{"phone":"+255712345678","purpose":"PHONE_VERIFY"}
```

Purpose may be `PHONE_VERIFY` or `PASSWORD_RESET`. Response `200`:
`{"sent":true}` (also returned when the phone is not registered).

Errors: `400 VALIDATION_ERROR` or `400 INVALID_PHONE`; `429 OTP_COOLDOWN` if requested within 60 seconds.

## `POST /auth/login`

```json
{"phone":"+255712345678","password":"Password1"}
```

Response `200` returns `accessToken`, `refreshToken`, and the public `user`.

```json
{"accessToken":"<jwt>","refreshToken":"<opaque-token>","user":{"id":"uuid","fullName":"Asha M.","phone":"+255712345678","email":"asha@example.com","role":"USER","phoneVerifiedAt":"2026-01-01T10:01:00.000Z","status":"ACTIVE","createdAt":"2026-01-01T10:00:00.000Z","updatedAt":"2026-01-01T10:01:00.000Z"}}
```

Errors: `400 VALIDATION_ERROR`; `401 INVALID_CREDENTIALS` for an unknown phone or wrong password; `401 PHONE_NOT_VERIFIED` or `401 ACCOUNT_SUSPENDED` otherwise.

## `POST /auth/refresh`

```json
{"refreshToken":"..."}
```

Response `200` returns a new access token, rotated refresh token, and `user`.

```json
{"accessToken":"<new-jwt>","refreshToken":"<new-opaque-token>","user":{"id":"uuid","fullName":"Asha M.","phone":"+255712345678","email":"asha@example.com","role":"USER","phoneVerifiedAt":"2026-01-01T10:01:00.000Z","status":"ACTIVE","createdAt":"2026-01-01T10:00:00.000Z","updatedAt":"2026-01-01T10:01:00.000Z"}}
```

Errors: `400 VALIDATION_ERROR`; `401 INVALID_REFRESH_TOKEN` for invalid, expired, or revoked tokens. Reuse of a revoked token revokes all active refresh tokens for that user.

## `POST /auth/logout`

```json
{"refreshToken":"..."}
```

Response `200`: `{"loggedOut":true}`. Logout is idempotent, including for unknown tokens.

Errors: `400 VALIDATION_ERROR`.

## `POST /auth/forgot-password`

```json
{"phone":"+255712345678"}
```

Response `200`: `{"sent":true}` whether or not the account exists.

Errors: `400 VALIDATION_ERROR`.

## `POST /auth/reset-password`

```json
{"phone":"+255712345678","code":"123456","newPassword":"NewPassword1"}
```

Response `200`: `{"reset":true}`. This consumes the OTP and revokes all refresh tokens.

Errors: `400 VALIDATION_ERROR` or `400 INVALID_OTP`; `429 OTP_ATTEMPTS_EXCEEDED`.

## `GET /users/me`

Requires `Authorization: Bearer <access-token>`.

Response `200`: `{"user":{...}}` containing the public user profile.

```json
{"user":{"id":"uuid","fullName":"Asha M.","phone":"+255712345678","email":"asha@example.com","role":"USER","phoneVerifiedAt":"2026-01-01T10:01:00.000Z","status":"ACTIVE","createdAt":"2026-01-01T10:00:00.000Z","updatedAt":"2026-01-01T10:01:00.000Z"}}
```

Errors: `401 UNAUTHORIZED` for a missing, invalid, expired, or suspended-user token.

## `PATCH /users/me`

```json
{"fullName":"Asha Mohammed","email":"asha@example.com"}
```

Response `200`: `{"user":{...}}` containing the updated public profile. At least one of `fullName` or `email` is required; phone changes are not supported.

```json
{"user":{"id":"uuid","fullName":"Asha Mohammed","phone":"+255712345678","email":"asha@example.com","role":"USER","phoneVerifiedAt":"2026-01-01T10:01:00.000Z","status":"ACTIVE","createdAt":"2026-01-01T10:00:00.000Z","updatedAt":"2026-01-01T10:02:00.000Z"}}
```

Errors: `400 VALIDATION_ERROR`; `401 UNAUTHORIZED`; `409 EMAIL_EXISTS`.
