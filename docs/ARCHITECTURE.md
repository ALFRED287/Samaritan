# Architecture

Samaritan is organized as a multi-app project:

- `Samaritan/api` contains the Express API, Prisma schema, and Selcom donation
  checkout integration.
- `Samaritan/web` contains the Next.js web application.
- `Samaritan/mobile` contains the Expo / React Native application.
- `Samaritan/shared` is reserved for shared application code.
- The root Docker Compose stack provides PostgreSQL and Adminer for local
  development.

The API persists campaign and donation data in PostgreSQL through Prisma. New
donations start as pending; only a verified Selcom callback can mark a donation
successful and increment the campaign total. See
[`Samaritan/api/README.md`](../Samaritan/api/README.md) for API setup and
configuration.

## Local services

`docker compose up -d` starts PostgreSQL and Adminer. Adminer is available at
`http://localhost:8080`; use `postgres` as its server name from the Docker
network. Configure database credentials and API/payment settings in the
untracked root `.env` file.
