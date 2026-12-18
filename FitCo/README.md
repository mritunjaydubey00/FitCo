# FitCo

FitCo is a React application built with Vite and served in production by Express.

## Development

```sh
npm install
npm run dev
```

The development command starts Vite and the Express API together. Vite proxies
`/api` requests to Express on port `3001`.

## Production

```sh
npm run build
npm start
```

Express serves the generated `dist` files and the API. Set `PORT` to change the
default server port (`3001`).

## API

- `GET /api/health` checks that the Express API is running.
- `GET /api/health/storage` checks that Supabase and the dashboard migration
  are ready.
- `POST /api/gym-registrations` validates the gym name, owner, address, phone,
  and email fields.
- `GET /api/dashboard` returns gym-scoped member and fee metrics for a signed-in
  gym owner or manager.
- `POST /api/fees` records an unpaid membership fee for a member in that gym.
- `POST /api/fees/:id/mark-paid` records a fee as paid.

The server integration is in place; finish connecting your Supabase project
before accepting real registrations:

1. In your Supabase project, open **SQL Editor** and run
   [`DataBase/migration/202611290001_create_gym_registrations.sql`](../DataBase/migration/202611290001_create_gym_registrations.sql).
   This creates `public.gym_registrations` with server-only access.
2. Copy `.env.example` to `.env` and fill in `SUPABASE_URL` and
   `SUPABASE_SECRET_KEY` from the Supabase project’s API settings. Keep the
   secret key private; never add it to frontend code or a `VITE_` variable.
3. Start FitCo with `npm run dev`. The React form posts to Express, and Express
   inserts registrations into Supabase. A successful submission returns HTTP
   `201`.

The SQL file is the versioned schema record. Apply future schema changes as new
SQL migrations in `DataBase/migration`; do not edit an already-applied migration.
This repository does not yet use the Supabase CLI workflow.

### Dashboard data and fee tracking

The gym dashboard reads member totals and monthly joins from Supabase. Fee
totals use manually recorded fee entries; FitCo does not process payments.
After applying the existing gym, member, and user migrations, run
[`DataBase/migration/202612180001_create_membership_fees.sql`](../DataBase/migration/202612180001_create_membership_fees.sql)
in the Supabase SQL Editor. It creates a server-only fee ledger and a private
dashboard aggregate function. Existing members are intentionally not backfilled:
their outstanding balance and payment history cannot be inferred from a plan.
Use **Record a fee** in the dashboard to add an amount and due date, then **Mark
paid** after the gym receives payment.
