# FitCo

## Supabase setup

Apply these SQL files in the Supabase SQL Editor, in order:

1. `DataBase/migration/202611290001_create_gym_registrations.sql`
2. `DataBase/migration/202612010001_create_members.sql`
3. `DataBase/migration/202612010002_create_users_auth.sql`

In `FitCo/.env`, keep `SUPABASE_SECRET_KEY` server-only and add the public client
configuration:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-public-publishable-key
APP_URL=http://localhost:5173
```

Enable email/password sign-in and email confirmation in Supabase Auth. Configure
the Site URL and allowed redirect URL for `/auth/callback` and `/accept-invite`.
Use an SMTP provider for production invitation and confirmation emails. Gym
Owner signup must use the email already entered on that gym's registration.