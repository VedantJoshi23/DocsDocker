# The family's server

Vault can keep a person's phones the same through a [Supabase](https://supabase.com) project. The
project holds only scrambled entries: everything is encrypted on the phone first, with keys that
only the person's 12 words open. Supabase still sees emails, sizes and times.

## Prepare a project, once

1. In the dashboard, open **SQL Editor**, paste [1-sync.sql](1-sync.sql) and press **Run**.
2. Under **Authentication → Sign In / Providers**, switch **Allow new users to sign up** off, so
   that no stranger can use the project.
3. Under **Authentication → Users**, press **Add user → Create new user** for each person, with
   **Auto Confirm User** on. Everybody signs in on their phone with that email and password.

## Tell the app about it

Create `VaultApp/server.properties`. It is not in the repository:

```properties
url=https://….supabase.co
key=sb_publishable_…
```

Only the publishable key belongs there. The build refuses a secret one. Without the file, Vault
works on one phone only.

## Check the rules

`node server/check.mjs` runs the script in a small Postgres on this computer and tries what each
person may and may not do. Run it after every change to the script. A script that has been run in
a real project is never changed: add `2-….sql` instead.
