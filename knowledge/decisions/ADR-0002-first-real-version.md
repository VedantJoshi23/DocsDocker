---
id: ADR-0002
title: Vault — First Real Version, Its Scope and Build Order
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
  - ADR-0001
tags:
  - scope
  - plan
  - android
risk: Medium
complexity: Medium
---

# ADR-0002 — First Real Version, Its Scope and Build Order

Claim numbers (`KC-`) refer to the [evidence log](../discovery/evidence/README.md).

Decided by the owner's proxy and mediator, which are AI agents, at the owner's request
(KC-223). **The owner has not approved it yet.**

## Context

The demo's screens are ready, but most of what they promise needs outside services. Several
of those are closed to a private person, and each has a free way round.

| The demo promised | What stands in the way | Free way round |
| --- | --- | --- |
| Linking DigiLocker | Registered organisations only, no keeping of documents, yearly audit (KC-224) | In DigiLocker, press Share and choose Vault (KC-225) |
| Linking Drive and Parivahan | Google's review; Parivahan comes through DigiLocker | Share or pick the file (KC-241) |
| Aadhaar OTP | Appointed organisations only (KC-226) | No OTP: the phone's own lock, and QR codes between relatives (KC-248) |
| SOS by SMS | Needs a permission switched on once per phone (KC-234) | Vault sends it from the phone's own SIM (KC-251) |
| Calling 100, 108 or 112 | Android does not let an app place the call (KC-233) | The dialler opens with the number filled in |
| Offline map and routes | A real map is a project of its own | The family's saved places, then Google Maps (KC-235) |
| Play Store | Not needed for one family | Install from a file, with Google's free registration (KC-231) |

## Options Considered

- **Wait for official access to DigiLocker and Aadhaar.** Needs an organisation, audits
  and time. It gives the family nothing now.
- **Build everything the demo shows.** Too much before the first real use.
- **Build the smallest version the family can really use, and add to it.** Chosen.

## Decision

**In the first real version**

- **A separate app** with its own app id and no sample data (KC-254). Android only for
  now (KC-255).
- **Add documents:** share into Vault, or pick an image or PDF (KC-241). A
  "Use this picture?" check comes before saving. Each document says who added it and from
  where, never that it is verified (KC-243).
- **No delete button:** "Replace" keeps the old version, and "Archive" hides a document
  (KC-244).
- **Emergency:** the person's own details, real position and its age, and SMS sent after
  the "yes", with "sent" or "failed" for each contact (KC-251). It opens without
  unlocking Vault.
- **Family:** one family. Profiles for people without a phone (KC-175), then a nominee.
- **Speech:** on the phone by default; Vault asks once before sound may leave it
  (KC-253).
- **Voice and numbers** work on every new screen after setup, as they do today.

**Build order, with the owner's review after each screen**

| Step | What | Done when |
| --- | --- | --- |
| 1 | Quick checks on a phone: sharing from DigiLocker, opening a file from WhatsApp, sending an SMS | Each one works, or has another way |
| 2 | New app: name, lock, encrypted storage | It opens only with the phone's lock, and its files are unreadable outside it |
| 3 | Add, view and search documents | A test document can be added, found by voice and opened |
| 4 | Backup and restore | A backup opens on a second phone. **Real documents can go in from here** |
| 5 | Personal and emergency details, calls, SOS | A test SOS reaches a relative. Never tested with 100, 108 or 112 |
| 6 | Family pack | A relative opens the owner's pack on their own phone |
| 7 | Profiles for people without a phone, then a nominee | A parent's papers can be managed for them |
| 8 | Expiry reminders, and Nearby | |

**Left for later:** the shared Google account, scanning inside Vault, reading text off
documents, several groups, stand-ins for keepers, a printed emergency card, iPhone.

## Consequences

- The "Connected sources" section becomes "Add documents", and the map and route screens
  go (KC-252).
- Voice stops at the edge of Vault: it cannot work inside the camera, the share menu, the
  dialler or Google Maps.
- **Only the owner can do these:** Google's free developer registration, before it becomes
  required; accepting their phone plan's SMS charges; and keeping the signing key and
  recovery words safe.
- Signing keys, family details and real documents never go into the public repository
  (KC-256).

## Revisit Criteria

- A check in step 1 fails.
- Someone in the family who needs the app uses an iPhone. The owner will be asked which
  phones the family uses before step 6.
- Customers appear, and an organisation is registered. DigiLocker's official route can
  then be looked at again.
