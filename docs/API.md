# Samaritan API

All error responses use:

```json
{ "error": { "code": "ERROR_CODE", "message": "Human-readable message" } }
```

## POST /auth/register

Request:

```json
{"fullName":"Asha M.","phone":"0712345678","email":"asha@example.com","password":"Password1"}
```

Response `201`:

```json
{"user":{"id":"uuid","fullName":"Asha M.","phone":"+255712345678","email":"asha@example.com","role":"USER","phoneVerifiedAt":null,"status":"ACTIVE"}}
```

## POST /auth/verify-phone

```json
{"phone":"+255712345678","code":"123456"}
```

## POST /auth/resend-otp

```json
{"phone":"+255712345678","purpose":"PHONE_VERIFY"}
```

Purpose may be `PHONE_VERIFY` or `PASSWORD_RESET`.

## POST /auth/login

```json
{"phone":"+255712345678","password":"Password1"}
```

Success returns `accessToken`, `refreshToken`, and `user`. Login failures use `INVALID_CREDENTIALS`.

## POST /auth/refresh

```json
{"refreshToken":"..."}
```

Returns a new access token, refresh token, and user.

## POST /auth/logout

```json
{"refreshToken":"..."}
```

Logout is idempotent.

## POST /auth/forgot-password

```json
{"phone":"+255712345678"}
```

The response is the same whether or not the account exists.

## POST /auth/reset-password

```json
{"phone":"+255712345678","code":"123456","newPassword":"NewPassword1"}
```

This consumes the OTP and revokes all refresh tokens.

## GET /users/me

Requires `Authorization: Bearer <access-token>`.

## PATCH /users/me

```json
{"fullName":"Asha Mohammed","email":"asha@example.com"}
```

Phone changes are not supported.
