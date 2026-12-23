---
id: DISC-FEATURE-INVENTORY
title: Vault — Feature Inventory
version: 0.1.0
status: Draft
owner: Architecture
reviewers:
  - Owner
created: 2026-12-23
updated: 2026-12-23
milestone: M1
category: Discovery
priority: High
depends_on:
  - OV-000
  - OV-001
required_by: []
related_documents:
  - DISC-REPO-STRUCTURE
  - DISC-BUSINESS-VISION
related_domains: []
related_features: []
related_decisions: []
tags:
  - discovery
  - feature-inventory
risk: Medium
complexity: Low
---

# Feature Inventory

Claim numbers (`KC-`) refer to the [evidence log](evidence/README.md).

## Purpose

To list what Vault can do today, separating what works from what only looks as if
it works, and to name what the vision needs that does not exist yet.

## Observed Facts

All eight screens in the handoff are built, along with document search and a
splash screen (KC-031). What each feature really does:

- **Works:** does its job, and would keep doing it with real data.
- **Sample:** behaves correctly, but only on fixed sample content.
- **Message only:** shows a message; nothing happens behind it.
- **Missing:** the vision or handoff needs it, and it is not there.

### Reaching things by voice and number

| Feature | State | Evidence |
| --- | --- | --- |
| Open anything on screen by number, by voice or keypad | Works | KC-012, KC-057 |
| Open anything on screen by name, by voice | Works | KC-040, KC-057 |
| Switch tabs by voice, with voice staying on across screens | Works | KC-051, KC-057 |
| Read the choice back and let the user cancel | Works | KC-053 |
| Ask "yes" or "no" before a call or SOS | Works; spoken "yes" on a phone not confirmed | KC-052, KC-058, KC-059 |
| Always show numbers, change the read-back time | Missing: settings exist in code with no screen | KC-047 |
| Languages other than Indian English | Missing | KC-033 |

### Documents

| Feature | State | Evidence |
| --- | --- | --- |
| Browse by category, see a document's record | Sample | KC-031 |
| Search by title, issuer, number or category | Sample | KC-085 |
| List all documents in one place | Missing | KC-090 |
| View or share a document | Message only | KC-086 |
| Save offline | Message only; the mark is lost on closing the app | KC-086, KC-036 |
| Warn about documents that are about to expire | Missing | KC-089 |

### Setup and sources

| Feature | State | Evidence |
| --- | --- | --- |
| Verify with an Aadhaar OTP | Message only: no code is sent or checked | KC-034 |
| Link DigiLocker, Drive and Parivahan | Message only: documents appear either way | KC-084 |
| Link a source after setup | Missing, though setup promises it | KC-083 |

### Emergency and nearby

| Feature | State | Evidence |
| --- | --- | --- |
| Show who, where, and what to tell the operator | Sample; location is fixed text | KC-045 |
| Call a contact or service | Message only | KC-034, KC-087 |
| Send location and details to all contacts | Message only | KC-034, KC-087 |
| Find nearby places, filter them, see directions | Sample; the map is a drawing | KC-091 |
| Start navigation | Message only | KC-086 |

### Personal information, accounts and family

| Feature | State | Evidence |
| --- | --- | --- |
| Personal details, hidden until a group is opened | Sample | KC-046 |
| Lock, sign-in and encryption | Missing | KC-046 |
| Own account for each family member | Missing | KC-065, KC-092 |
| Open a relative's account, view-only | Missing | KC-075, KC-092 |
| Nominee who can manage an account | Missing | KC-080, KC-092 |

## Interpretation

- **The way in is finished; what lies behind it is not.** Voice and number access
  is real. Nearly everything it opens is sample content or a message.
- **Three parts of the vision have no features yet:** a family's own accounts,
  real documents, and a real emergency call or message.
- **Accounts come first.** Whose documents to show, whose details SOS sends, and
  who may edit all depend on knowing who is signed in.

## Hidden Assumptions

- That expiry reminders are wanted. They come from an early design and from the
  sample data, not from a request.
- That the sample shows the right kinds of documents. No real family's papers have
  been looked at.

## Strengths

- Every screen can be used by voice and by keypad, as the vision requires.
- Each message-only feature that reaches an outside service already sits behind an
  interface, so it can be made real without redesigning the screen.

## Weaknesses

- **The demo claims success in an emergency.** SOS says "Location and details sent
  to 3 contacts" and a call says "Calling 100", but nothing leaves the phone
  (KC-087). Someone testing the app could believe help is coming.
- **Setup makes a promise the app does not keep:** "you can add them later"
  (KC-083).
- **Home shows invented facts:** the date, sync time, profiles and recent
  documents never change (KC-088).

## Questions

| Question | Belongs to |
| --- | --- |
| Should Vault warn about expiring documents? | This investigation (owner) |
| Which language should voice understand after English? | This investigation (owner) |
| Should there be one list of all documents, or are categories and search enough? | `user-journeys` |
| What should "share" do: send a file, a link, or a DigiLocker reference? | `user-journeys` |
| Should "navigate" stay inside Vault or open the phone's map app? | `technical-architecture` |

## Recommendations

- **Keep:** voice and number access as it is; the "yes" before calls and SOS; the
  service interfaces.
- **Improve now, while it is a demo:** make SOS and calls say clearly that nothing
  was sent; let people link sources after setup, or drop the promise.
- **Improve next, in this order:** accounts and a lock, family links and nominees,
  real documents from connected sources, then real calls, messages and location.
- **Remove:** nothing beyond the "3 profiles" line already noted in
  `DISC-BUSINESS-VISION`.

## Confidence Level

**Fact (90%) for what each feature does today**, read directly in the code. The
one exception is a spoken "yes" on a phone, at 70% (KC-059).
**Inference (75%) for the order of what comes next.**
