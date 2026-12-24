# The family's server

Vault can keep a person's phones the same through a [Supabase](https://supabase.com) project. The
project holds only scrambled entries: everything is encrypted on the phone first, with keys that
only the person's 12 words open. Supabase still sees emails, sizes and times.

## Prepare a project, once

1. In the dashboard, open **SQL Editor**, paste [1-sync.sql](1-sync.sql) and press **Run**. Then do
   the same with [2-family.sql](2-family.sql). A project that already has the first needs only the
   second.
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

## Let a relative see a vault

1. The relative needs an account of their own (step 3 above) and Vault on their own phone. They
   fill in their name, write down their 12 words and sign in.
2. On their phone: **Home → My family → Show my code**.
3. On the owner's phone: **Home → My family → Let someone see my vault**, and scan the code.
4. The vault appears on the relative's Home within a few minutes, or at once with **Compare now**.

The first time somebody shares, every entry of theirs is sent once more, this time signed. All of
their own phones need this version of Vault by then: older ones can no longer send.

- A relative reads documents, emergency details and trusted contacts, and changes nothing. ID, bank
  and insurance lines are locked with a second key that they do not get.
- One relative can be the nominee, who gets that key and may add and change things.
- When sharing ends, the server hands out nothing more, and Vault takes the copy off the relative's
  phone the next time it is online. The keys stay the same, so a changed app could keep what it
  already had.
- The code can be photographed without harm. It lets nobody in; it only says who somebody is.

## Check the rules

`node server/check.mjs` runs the scripts in a small Postgres on this computer and tries what each
person may and may not do. Run it after every change to a script. A script that has been run in
a real project is never changed: add `3-….sql` instead.
