# The family's server

Oritra can keep a person's phones the same through a [Supabase](https://supabase.com) project. The
project holds only scrambled entries: everything is encrypted on the phone first, with keys that
only the person's 12 words open. Supabase still sees emails, sizes and times.

## Prepare a project, once

1. In the dashboard, open **SQL Editor**, paste [1-sync.sql](1-sync.sql) and press **Run**. Then do
   the same with [2-family.sql](2-family.sql) and [3-delete.sql](3-delete.sql). A project that
   already has some of them needs only the later ones.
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

Only the publishable key belongs there. The build refuses a secret one. Without the file, Oritra
works on one phone only.

## Let a relative see a vault

1. The relative needs an account of their own (step 3 above) and Oritra on their own phone. They
   fill in their name, write down their 12 words and sign in.
2. On their phone: **Home → My family → Show or send my code**.
3. On the owner's phone: **Home → My family → Let someone see my vault**, and scan the code. If it
   was sent as a picture, press **Choose their code from my photos** instead.
4. The vault appears on the relative's Home within a few minutes, or at once with **Compare now**.

The first time somebody shares, every entry of theirs is sent once more, this time signed. All of
their own phones need this version of Oritra by then: older ones can no longer send.

- A relative reads documents, emergency details and trusted contacts, and changes nothing. ID, bank
  and insurance lines are locked with a second key that they do not get.
- One relative can be the nominee, who gets that key and may add and change things.
- When sharing ends, the server hands out nothing more, and Oritra takes the copy off the relative's
  phone the next time it is online. The keys stay the same, so a changed app could keep what it
  already had.
- The code can be sent without harm. It lets nobody in; it only says who somebody is.
- Anybody can write a name in a code. Before sharing with one that came as a picture, be sure who
  sent it: the vault goes to whoever made the code.

## Logging out

**Home → My account and phones** can log out this phone, or all the others of the same person.

- On this phone it takes the vault off, once everything in it has reached the account.
- The others close their vault the next time they reach the server: within a few minutes if Oritra is
  open there, otherwise when it is opened. Only the email and password open it again. The documents
  stay on that phone, encrypted, until somebody takes the vault off it there.
- Supabase's own pass stays good for up to an hour after a sign-in was ended. Oritra asks each time
  whether the sign-in still exists; a changed app could use up that hour.

## Deleting a document

Only the owner of a vault can delete a document for ever, from their own archived ones. A signed mark
with nothing but an id and a time goes to every phone, and each takes the document off. The owner's
phones then remove the files and all entries about it from the server, and try again until they are
gone. Until 3-delete.sql has been run, the encrypted copies stay on the server.

A phone with an older Oritra stops comparing and asks for an update as soon as it meets such a mark.

The other side of it: whoever gets hold of a person's sign-in could empty their part of the server,
though not read it or reach their phones. Every phone keeps its own copy, and backups are the way
back.

## Check the rules

`node server/check.mjs` runs the scripts in a small Postgres on this computer and tries what each
person may and may not do. Run it after every change to a script. A script that has been run in
a real project is never changed: add `4-….sql` instead.
