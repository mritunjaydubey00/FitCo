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
- `POST /api/gym-registrations` validates the gym name, owner, address, phone,
  and email fields.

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
