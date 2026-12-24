---
id: ADR-0001
title: Vault — Where Family Data Lives and How It Is Shared
version: 1.0.3
status: Approved
owner: Architecture
reviewers:
  - Owner
created: 2026-12-23
updated: 2026-12-24
milestone: M1
category: Decision
priority: High
depends_on:
  - DISC-TECHNICAL-ARCHITECTURE
  - DISC-HIDDEN-BUSINESS-RULES
required_by: []
related_documents:
  - DISC-RECOMMENDATIONS
related_domains: []
related_features: []
related_decisions:
  - ADR-0002
tags:
  - storage
  - sharing
  - privacy
risk: High
complexity: High
---

# ADR-0001 — Where Family Data Lives and How It Is Shared

Claim numbers (`KC-`) refer to the [evidence log](../discovery/evidence/README.md).

The owner approved this plan on 2026-12-24 (KC-262). Points marked *(detail)* were not
put to them one by one, and can be changed without a new decision.

## Context

- The app is first of all for the owner and their family (KC-219). It should be
  free (KC-220) and carry few legal duties (KC-221).
- It holds identity papers, and must work without a network (KC-004).
- The owner wants documents and accounts on several devices, with a copy on a server
  (KC-258).
- Relatives see each other's documents and emergency details, but not ID, bank or
  insurance numbers (KC-195).
- India's privacy law leaves out what an individual does for a personal or domestic
  purpose (KC-227).

## Options Considered

| Option | Cost | For | Against |
| --- | --- | --- | --- |
| **1. Supabase, hosted by Supabase, with documents encrypted on the phone first** | Free within limits (KC-264) | Several devices, automatic sharing, a copy off the phone | Pauses after a quiet week. No automatic backups on the free plan |
| **2. Supabase on our own server** | A server of at least 4 GB that is always on | No pausing, more space | Security, updates and backups become ours. The owner's existing server has too little free memory (KC-265) |
| **3. Phones only, shared by encrypted file** | Free | No account and nobody outside holds anything | Sharing is by hand, and copies go out of date |
| **4. One family Google account** | Free, 15 GB | Automatic | Any phone could empty it, and Google might lock it |
| **5. Each person's own Google Drive** | Free | No shared account | Does not work: Vault may not see files made by a relative's Vault (KC-228) |

An earlier draft of this document chose option 3, because whoever runs a server
holds everybody's documents. Encrypting on the phone removes most of that objection,
and the owner preferred Supabase.

## Decision

**Option 1.** Every phone keeps its own encrypted copy, so Vault works offline, and
syncs through hosted Supabase.

- **Encrypted before it leaves the phone** (KC-273). Supabase, and the owner as its
  administrator, hold only scrambled files. They can still see account emails, file
  sizes and sync times. Encryption comes from a well-known library, never our own.
- **Two separate locks.** The sign-in lets a phone fetch files. Opening them needs the
  person's key, which is never sent to the server unprotected. A password reset alone
  cannot open documents.
- **A new phone** needs the sign-in, and either the recovery words kept on paper or a phone
  that is already connected (KC-274).
- **On the phone,** Vault opens with the phone's own fingerprint or PIN, and keys stay in
  its secure storage.
- **Family** (KC-275). A person chooses which relatives see their documents and
  emergency details, and new documents then arrive by themselves. ID, bank and insurance
  details are locked with a different key, which relatives never get. A nominee does.
- **Joining** *(detail)*: two phones confirm each other with a QR code, so nobody,
  including the server, can slip in a different key.
- **Who can change what** (KC-276) *(detail)*: the server's access rules and a signature
  on each change both allow only the person, their keeper or their nominee. If two people
  changed the same thing, both versions stay.
- **Backup** stays, as one encrypted file saved wherever the owner likes. Sync is not a
  backup: a mistake on one phone reaches the others. No real document goes in until a
  backup has been restored on another phone (KC-249).
- **Region:** Mumbai, so that the server copy is kept in India.

**As built on 2026-12-24** *(detail)*: the server keeps a list of encrypted changes that
only grows (KC-325), except when the owner deletes a document for ever (KC-359). The owner makes the accounts, with email and password (KC-326). The 12 words
of the backup also open the account (KC-327). What was removed after it was sent stays on the
server, encrypted (KC-329). Since family sharing,
changes are signed (KC-343) and relatives join by QR code (KC-340). A relative sees the whole vault
except what the second key locks (KC-341). The keys are not changed when a relative is removed
(KC-344).

## Consequences

- **Easier:** relatives stay up to date without sending anything, and a lost phone does
  not mean lost documents.
- **Harder:** accounts, sync and keys all have to be right. This is the riskiest part to
  build, and it needs careful testing.
- **Limits** (KC-264): 1 GB of files, 50 MB for one file, 5 GB of downloads a month.
  Pictures are made smaller before upload, and Vault shows how much space is used.
- **Pausing:** a small daily sync should count as activity, though Supabase does not
  promise it. A paused project can be restored for up to a year, and phones keep working
  from their own copies meanwhile.
- **Removing a relative** stops anything new. What already reached their phone cannot be
  guaranteed to disappear (KC-277).
- **Losing** every connected phone and the recovery words loses the documents. Nobody can
  recover them, including Supabase and us.
- **After a death:** the owner's rule still holds, that nothing changes (KC-167).
- **Closing an account** erases Vault from that phone and that person's files from the
  server, after offering a backup.

## Revisit Criteria

- **The free limits are too small,** or pausing causes trouble: the paid plan, or our own
  server. The server's address is one setting in the app, so that moving is possible.
- **The first outside family wants in:** legal advice, a privacy notice, real erasure, a
  security review and a support contact come first (KC-257). Storing even scrambled files
  for other people is no longer personal use.
- **A customer needs the data on their own server.**
