# Samaritan API

## Setup

Use Node.js 20.19+ and PostgreSQL. Copy the root `.env.example` to `.env`,
set `DATABASE_URL`, and add the Selcom credentials and public API URL. Keep
Selcom credentials private. Set the Selcom merchant vendor ID separately from
the API key.

```sh
npm install
npm run db:generate
npm run db:migrate -- --name init
npm run dev
```

The API listens on port `4000` by default. `API_PUBLIC_URL` must be the
publicly reachable base URL used for the Selcom callback.

## Donations

`POST /api/donations` creates a pending donation and returns a hosted Selcom
checkout URL. The request body is:

```json
{
  "campaignId": "campaign-uuid",
  "amount": "5000",
  "donorName": "Optional name",
  "donorPhone": "255712345678",
  "donorEmail": "donor@example.com"
}
```

Amounts are positive whole TZS values sent as strings. Donations can be
anonymous; name is optional, while phone and email are required by the Selcom
checkout flow. Only active campaigns accept donations.

`POST /api/payments/selcom/callback` accepts Selcom's signed checkout callback.
The callback must have a valid HS256 digest, expected signed fields, and a
timestamp within five minutes. Only signed `SUCCESS` / `000` / `COMPLETED`
callbacks settle a donation. Settlement, campaign totals, and the ledger entry
are written in one transaction; duplicate callbacks do not add funds again.

Phone OTP delivery and authenticated donor sessions are not implemented yet.
The donation endpoint currently permits public anonymous donations only.
