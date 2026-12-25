---
id: DISC-FEATURE-INVENTORY
title: Vault — Feature Inventory
version: 0.7.2
status: Draft
owner: Architecture
reviewers:
  - Owner
created: 2026-12-23
updated: 2026-12-24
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
related_decisions:
  - ADR-0001
  - ADR-0002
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
- **Message only:** shows a message or moves on; nothing happens behind it.
- **Missing:** the vision or handoff needs it, and it is not there.

### Reaching things by voice and number

| Feature | State | Evidence |
| --- | --- | --- |
| Open numbered items by voice or keypad, on every screen after setup | Works | KC-012, KC-057 |
| Reach every screen, filter and result by keypad alone | Works; tried on a simulator | KC-203 |
| Open anything on screen by name, by voice | Works | KC-040, KC-057 |
| Switch tabs by voice, with voice staying on across screens | Works | KC-051, KC-057 |
| Read the choice back before acting | Works | KC-053 |
| Cancel a choice | Works by touch, and by voice for three seconds after the read-back. Voice tried on one phone | KC-188, KC-204 |
| Ask "yes" or "no" before a call or SOS | Works; pressing a call button directly acts at once, by design | KC-052, KC-058, KC-160 |
| Always show numbers, change the read-back time | Missing: settings exist in code with no screen | KC-047 |
| Languages other than Indian English | Missing | KC-033 |

### Documents

| Feature | State | Evidence |
| --- | --- | --- |
| Browse by category, each with its own icon, and see a document's record | Sample | KC-031, KC-213 |
| Search by title, issuer, number or category | Sample | KC-085 |
| List all documents in one place | Missing | KC-090 |
| Show documents from a linked source | Missing: the source interface cannot fetch any | KC-096 |
| View or share a document | Message only | KC-086 |
| Save offline | Message only; says that no file was saved, and the mark is lost on closing the app | KC-209, KC-207 |
| Warn about documents that are about to expire | Missing; the owner wants reminders on the phone | KC-089, KC-261 |
| Add an image or PDF, and read its details automatically | Missing; the owner wants it | KC-222, KC-260 |
| Same documents on several devices | Missing; the owner wants it | KC-258 |

### Setup and sources

| Feature | State | Evidence |
| --- | --- | --- |
| Verify with an Aadhaar OTP | Message only: no code is sent, and there is no screen to enter one | KC-034, KC-097 |
| Sign up with a mobile number instead | Message only: the button skips ahead | KC-097 |
| Link DigiLocker, Drive and Parivahan | Message only; says that no account is connected | KC-210 |
| Link a source after setup | Works like setup, in My information; no real account is contacted | KC-205, KC-210 |

### Emergency and nearby

| Feature | State | Evidence |
| --- | --- | --- |
| Show who, where, and what to tell the operator | Sample, and labelled as sample | KC-191 |
| Call a contact or service | Message only; says that nobody was called | KC-034, KC-209 |
| Send location and details to all contacts | Message only; says that nothing was sent | KC-034, KC-209 |
| Find nearby places, filter them, see directions | Sample; one travel time, labelled CAB | KC-091, KC-104 |
| Real offline map, with turn-by-turn navigation | Missing; the nearby and route screens say so. The owner wants it | KC-214, KC-216, KC-259 |
| Start navigation | Message only | KC-086 |

### Personal information, accounts and family

| Feature | State | Evidence |
| --- | --- | --- |
| Personal details, hidden until a group is opened | Sample | KC-046 |
| Edit personal details or emergency contacts | Missing | KC-098 |
| Lock, sign-in and encryption | Missing | KC-046 |
| Own account for each family member | Missing | KC-065, KC-092 |
| Family group, with view-only access to documents and emergency details | Missing | KC-075, KC-195, KC-164, KC-092 |
| Profile for a person without a phone | Missing | KC-165, KC-092 |
| Nominee who can manage an account and add documents | Missing | KC-080, KC-168, KC-092 |

## Interpretation

- **The way in is nearly finished; what lies behind it is not.** Voice and number access
  is real. Nearly everything it opens is sample content or a message.
- **Three parts of the vision have no features yet:** a family's own accounts,
  real documents, and a real emergency call or message.
- **Accounts come first.** Whose documents to show, whose details SOS sends, and
  who may edit all depend on knowing who is signed in.

## Hidden Assumptions

- That a free map knows enough emergency places. Near Ahmedabad it lists few police
  stations, fire stations and pharmacies (KC-269).
- That the sample shows the right kinds of documents. No real family's papers have
  been looked at.

## Strengths

- Every screen after setup can be used by voice.
- Calls, SMS, OTP and linking sit behind interfaces, so they can be made real
  without redesigning their screens (KC-096).

## Weaknesses

- **Emergency help is still only a demo.** The screen now says so (KC-191,
  KC-209), but it cannot find the user, call or send.
- **Saving offline and linking are still only a demo.** Both now say so
  (KC-209, KC-210).
- **Home shows invented facts:** the date, sync time, profiles and recent
  documents never change (KC-088).

## Questions

| Question | Belongs to |
| --- | --- |
| Does this inventory match how the owner sees the app? | This investigation (owner) |

## Recommendations

- **Keep:** voice and number access as it is; the "yes" before calls and SOS; the
  service interfaces.
- **Improve now, while it is a demo:** say that viewing and sharing a document
  are not real yet (KC-217).
- **Improve next, in this order:** as set out in `ADR-0002`: a lock and storage, adding
  documents with their details and reminders, sync and backup, emergency, family, then the
  offline map.
- **Remove:** nothing.

## Proposals, not confirmed by the owner

Worked out by the owner's proxy and mediator, which are AI agents (EVD-015, EVD-020, EVD-038).

- **Languages:** test Hindi next (KC-111); Gujarati perhaps later (KC-112).
- **Finding documents:** categories and search are enough for now (KC-123).
- **Sharing:** a copy through the phone's share sheet, after consent, with a "yes"
  when started by voice or keypad (KC-283, KC-135).
- **Sharing a relative's document:** not allowed (KC-172).
- **Paper documents:** photographed, then shared into Vault (KC-242).
- **Real calls and SOS:** never connected while a sample address is shown (KC-137).

## Approved by the owner on 2026-12-24

Part of the plan in `ADR-0002` (KC-262):

- **Reading details:** on the phone, and confirmed by the person before an expiry date is
  saved (KC-280).
- **Reminders:** 30 days, 7 days and 1 day before, and on the day (KC-281).
- **Map:** saved on the phone, with spoken directions (KC-279).

## Added on 2026-12-25

Asked for by the owner after trying the app (KC-364):

- **Codes for relatives** can be sent, and chosen from the photos (KC-365).
- **The map** opens large with its button, and can then be moved and zoomed. A tap on a number opens that
  place, on the small map and on the large one (KC-382, KC-384).
- **Logging out** takes the vault off the phone, once all of it is in the account (KC-367).

## Review

- **Discussion:** not yet; the owner has not answered on this document.
- **Revision 0.2.0:** corrected after an audit agent checked it against the code. The
  made-up address, keypad gaps, missing code screen and missing editing were not in
  0.1.0.
- **Revision 0.2.1:** added cancelling by voice, and moved real documents to last.
- **Revision 0.3.0:** voice cancel and the demo labels are in the app, with the owner's
  yes (KC-170). Family groups and people without a phone added.
- **Revision 0.4.0:** the keypad gaps are closed, as the owner asked (KC-199).

## Confidence Level

**Fact (90%) for what each feature does today**, read directly in the code. A spoken
"yes" on a phone has not been confirmed (KC-059, 70%).
**Inference (75%) for the order of what comes next.**
