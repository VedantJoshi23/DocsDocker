---
id: ADR-0001
title: Vault — Where Family Data Lives and How It Is Shared
version: 0.1.0
status: Proposal
owner: Architecture
reviewers:
  - Owner
created: 2026-12-23
updated: 2026-12-23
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
complexity: Medium
---

# ADR-0001 — Where Family Data Lives and How It Is Shared

Claim numbers (`KC-`) refer to the [evidence log](../discovery/evidence/README.md).

Decided by the owner's proxy and mediator, which are AI agents, at the owner's request
(KC-223). **The owner has not approved it yet.**

## Context

- The app is first of all for the owner and their family (KC-219). It should be
  free (KC-220) and carry few legal duties (KC-221).
- It holds identity papers, and must work without a network (KC-004).
- Relatives see each other's documents and emergency details, but not ID, bank or
  insurance numbers (KC-195).
- India's privacy law leaves out what an individual does for a personal or domestic
  purpose (KC-227). Holding other families' data on our own server would not fit
  that.

## Options Considered

| Option | Cost | For | Against |
| --- | --- | --- | --- |
| **1. On each phone, shared by encrypted file** | Free | No account, no server, nobody outside the family holds anything. Works offline | Sharing is by hand, so a relative's copy can be out of date |
| **2. On each phone, synced through one family Google account** | Free, 15 GB | Automatic. Google sees only scrambled files. Phones can join without the password (KC-229) | One more account to guard. Any phone could empty it, and Google might lock it (KC-240) |
| **3. Each person's own Google Drive** | Free | No shared account | Does not work: Vault may not see files made by a relative's Vault (KC-228) |
| **4. Free server** | Free at first | Proper accounts, instant sharing | Pauses when quiet, or needs a billing account (KC-230). Whoever runs it holds everybody's documents |
| **5. Paid server** | Monthly | Best for many customers | Cost and full legal duties, with no customers yet |

## Decision

**Option 1.** Each phone keeps its own encrypted documents (KC-236), and relatives
share by an encrypted "family pack" sent through WhatsApp or any other app
(KC-237).

- **Lock and keys:** Vault opens with the phone's own fingerprint or PIN. Keys stay in the
  phone's secure storage. Encryption comes from a well-known library, never our own.
- **Joining:** two phones exchange QR codes, face to face or on a video call. After that,
  a pack made for one person opens only on that person's phone.
- **What a pack holds:** the sender's documents and emergency details. ID, bank and
  insurance details never go in, except in a nominee's pack. The ABHA number is cut to
  its last four digits before sending (KC-200). The send screen lists everything first.
- **Who can change what:** each pack is signed. A phone accepts changes to a person's
  records only from that person, their keeper or their nominee, and no pack can delete
  anything (KC-239). If two people changed the same thing, both versions stay.
- **Backup:** one encrypted file, which the owner saves wherever they like, such as their
  own Drive. It opens with recovery words kept on paper. No real document goes in until a
  backup has been restored on another phone (KC-249).

## Consequences

- **Easier:** no running cost, no account to manage, and nothing for the developer to
  leak.
- **Harder:** the owner has to remember to send a new pack. Vault shows "as of 24 Dec" on
  a relative's documents, and reminds the sender after changes.
- **Cannot be undone:** a relative keeps what they were sent (KC-238). A scanned
  Aadhaar still shows its number in the picture.
- **Losing both** the phone and the backup, or the recovery words, loses the documents.
  Nobody can recover them, including us.
- **After a death:** the owner's rule still holds, that nothing changes (KC-167). But
  Vault now keeps its own copies, so the family keeps them even if the source account
  closes.
- **Closing an account** erases Vault from that phone, after offering a backup. Copies
  already sent to relatives stay with them.

## Revisit Criteria

- **Packs keep going out of date:** build option 2. It can use the same encrypted files.
- **The first outside family wants in:** legal advice, a privacy notice, real erasure, a
  security review and a support contact come first (KC-257). Option 1 still keeps
  their documents out of our hands.
- **Paying customers want instant sharing:** look at option 5.
