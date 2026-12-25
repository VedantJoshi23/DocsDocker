---
id: ADR-0002
title: Vault — First Real Version, Its Scope and Build Order
version: 1.3.1
status: Approved
owner: Architecture
reviewers:
  - Owner
created: 2026-12-23
updated: 2026-12-25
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
complexity: High
---

# ADR-0002 — First Real Version, Its Scope and Build Order

Claim numbers (`KC-`) refer to the [evidence log](../discovery/evidence/README.md).

The owner approved this plan on 2026-12-24 (KC-262). Points marked *(detail)* were not
put to them one by one, and can be changed without a new decision.

## Context

The demo's screens are ready, but most of what they promise needs outside services. Several
of those are closed to a private person, and each has a free way round.

| The demo promised | What stands in the way | Free way round |
| --- | --- | --- |
| Linking DigiLocker | Registered organisations only, no keeping of documents, yearly audit (KC-224) | In DigiLocker, press Share and choose Vault (KC-225) |
| Linking Drive and Parivahan | Google's review; Parivahan comes through DigiLocker | Share or pick the file (KC-241) |
| Aadhaar OTP | Appointed organisations only (KC-226) | A Supabase sign-in and the phone's own lock (KC-278) |
| SOS by SMS | Google blocks an app installed from a file if it asks to send SMS (KC-291) | The messaging app opens with the message and contacts filled in (KC-292) |
| Calling 100, 108 or 112 | Android does not let an app place the call (KC-233) | The dialler opens with the number filled in |
| Offline map and routes | No free service does it whole | OpenStreetMap, saved on the phone, with a route planner that runs on it (KC-268) |

## Options Considered

- **Wait for official access to DigiLocker and Aadhaar.** Needs an organisation, audits
  and time. It gives the family nothing now.
- **Build everything the demo shows.** Too much before the first real use.
- **Build the smallest version the family can really use, and add to it.** Chosen.

## Decision

**In the first real version**

- **A separate app** with its own app id and no sample data (KC-254). Android came
  first; the iPhone version is built, and waits until people accept the app (KC-387, KC-394).
- **Add documents:** share into Vault, or pick an image or PDF (KC-241). A
  "Use this picture?" check comes before saving. Each document says who added it and from
  where, never that it is verified (KC-243).
- **Read the details automatically** (KC-280), on the phone and offline:
  1. a PDF with real text is read directly;
  2. a photo or scan is read by Google's ML Kit, in English and Hindi but **not Gujarati**
     (KC-270);
  3. rules for each kind of document find the number, name, issuer and expiry date;
  4. the person sees them beside the picture, and **no expiry date is saved until they
     approve it**. Anything unreadable is typed in.

  No online AI service is used, because it would send identity papers to another company.
- **Reminders** (KC-281), set by the phone itself with no network: 30 days, 7 days and
  1 day before a document expires, and on the day. The lock screen says only "A document
  expires in 7 days". Battery savers can delay notifications, so Home shows it too.
- **Replace, archive, delete:** "Replace" keeps the old version, and "Archive" hides a document.
  Only an archived one can be deleted for ever, by the owner alone, after two questions. The owner
  decided this on 2026-12-24 (KC-357); until then nothing could be deleted.
- **Emergency:** the person's own details, and real position with its age. After the "yes",
  SOS opens the messaging app with the message written and every contact filled in, and
  the person presses send (KC-292). Vault cannot see whether it was sent, so it
  never says so. The emergency screen opens without unlocking Vault.
- **Family:** one family. Profiles for people without a phone (KC-175), then a nominee.
- **Map and navigation** (KC-279): a saved map of the family's area, spoken turn-by-turn
  directions, and routes worked out on the phone. Kairos, the owner's other app, was
  meant to give the turn-by-turn engine, but that is made for trip alarms, so Vault has its
  own (KC-317).
- **Speech:** on the phone by default; Vault asks once before sound may leave it
  (KC-253).
- **Voice and numbers** work on every new screen after setup, as they do today.

**What the map cannot promise.** OpenStreetMap lists many hospitals near Ahmedabad but few
police stations, fire stations and pharmacies, few phone numbers and no opening hours
(KC-269). So the family can add missing places, Vault never says "open now", and 100, 108
and 112 stay the main buttons.

**Build order, with the owner's review after each screen**

| Step | What | Done when |
| --- | --- | --- |
| 1 | Quick checks: sharing a file in, sending an SMS, reading a sample document, an offline route | Each one works, or has another way |
| 2 | New app: name, lock, encrypted storage | It opens only with the phone's lock, and its files are unreadable outside it |
| 3 | Add documents, read their details, set reminders | A test document can be added, found by voice and opened, and its reminder arrives |
| 4 | Supabase sign-in and sync, and the backup file | A second phone gets the documents, and a backup opens on it. **Real documents can go in from here** |
| 5 | Personal and emergency details, calls, SOS | A test SOS reaches a relative. Never tested with 100, 108 or 112 |
| 6 | Family sharing, profiles for people without a phone, then a nominee | A relative sees the owner's documents, but not their ID numbers |
| 7 | Offline map and navigation | A route to a hospital works in flight mode |

**Step 1 results, 2026-12-24,** with made-up documents:

| Check | Result |
| --- | --- |
| Share a file in | Works from the Files app on an emulator (KC-285), and from DigiLocker on a real phone (KC-295). WhatsApp still has to be tried |
| Read the details | Works for PDFs and pictures, on an emulator and a real phone (KC-286, KC-293). Locked PDFs need their password (KC-287) |
| Offline route | Works in flight mode on an emulator (KC-288), and on a real phone (KC-293). The two cities need 34 MB (KC-289) |
| Send an SMS | **Not possible directly:** Play Protect blocked the app on a real phone (KC-291). Opening the messaging app instead works on an emulator and a real phone (KC-296) |

**Step 2 results, 2026-12-24** *(detail)*:

- **Lock:** the key is made on the phone, and Android hands it over only after the
  fingerprint or PIN (KC-303). Vault closes after 60 seconds out of sight (KC-299). The
  owner tried it on their phone (KC-301).
- **Storage:** records and files go into one encrypted database (KC-302). On a real phone,
  nothing in it could be read without the key (KC-304).
- **Still to try:** switching the phone's own lock off, which should destroy the key
  (KC-300). Real documents wait for the backup in step 4.

**Steps 3 to 7, state on 2026-12-24** *(detail)*. The owner has
tried the screens on their phone. They work, except for a missing map (KC-333), which is
fixed (KC-334). Family sharing works between two
accounts on their two phones (KC-348).

| Step | Built, and what was shown | Still open |
| --- | --- | --- |
| 3 | Documents, with details confirmed by the person (KC-306), and reminders (KC-307). Older versions can be opened (KC-355) | The owner's try-out |
| 4 | The backup file with 12 words (KC-308); sign-in and sync (KC-325, KC-327). It works between the owner's two phones (KC-338). A backup opened on the second phone (KC-352) | Nothing |
| 5 | Personal and emergency details, calls, SOS (KC-311, KC-312). A crash the owner found is fixed (KC-324). An SOS message reached a relative (KC-337) | Nothing |
| 6 | Profiles for people without a phone (KC-313), family sharing (KC-340, KC-341) and the nominee (KC-342). The owner tried all of it (KC-348) | Nothing |
| 7 | The map (KC-314, KC-315), routes and spoken directions (KC-316) | A drive with it, in flight mode |

- **The checks on a phone are needed before each release.** They found that no backup could
  be brought back, which the other tests could not see (KC-309).
- **Real documents** waited for the owner's own signing key and for a backup opened on a second
  phone. Both are done (KC-352, KC-353).

**Left for later:** scanning inside Vault, reading QR codes, several groups, stand-ins for
keepers, a printed emergency card.

## Consequences

- The "Connected sources" section becomes "Add documents". The map and route screens stay,
  and become real.
- **Installing:** from a file. The app's name must be registered with Google before
  that becomes required worldwide in 2027; the owner's Play account can do it
  (KC-263, KC-266). Vault must not ask
  for any permission that Play Protect blocks (KC-291).
- **Sending SOS by itself** could come back through Google Play's private testing, if
  Google approves it as an emergency use (KC-272, KC-294).
- Voice stops at the edge of Vault: it cannot work inside the camera, the share menu or the
  dialler.
- **Only the owner can do these:** registering the app's name with Google; accepting their
  phone plan's SMS charges; and keeping the signing key and recovery words safe.
- Signing keys, family details, Supabase's secret keys and real documents never go into the
  public repository (KC-256).

- ML Kit's usage statistics are switched off (KC-310).
- The emergency details can be read by anyone who holds the phone (KC-311).

## Revisit Criteria

- A check in step 1 fails.
- The iPhone version is to be given to relatives. That needs Apple's paid programme (KC-232).
- The offline route data is too large for the family's phones.
- Customers appear, and an organisation is registered. DigiLocker's official route can
  then be looked at again.
