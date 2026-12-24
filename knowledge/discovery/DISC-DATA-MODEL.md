---
id: DISC-DATA-MODEL
title: Vault — Data Model
version: 0.4.1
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
  - DISC-FEATURE-INVENTORY
  - DISC-USER-JOURNEYS
related_domains: []
related_features: []
related_decisions:
  - ADR-0001
  - ADR-0002
tags:
  - discovery
  - data-model
risk: High
complexity: Medium
---

# Data Model

Claim numbers (`KC-`) refer to the [evidence log](evidence/README.md). A
"nominee" here is someone an account's owner approves to manage it, not a bank
nominee (KC-101).

## Purpose

To set out what Vault stores today, how records relate, and what must change before
it can hold several people's real documents.

## Observed Facts

**Records in the sample data** (KC-014)

| Record | Key contents | Belongs to |
| --- | --- | --- |
| User | Name, age, blood group, allergy, ABHA | One user only (KC-018) |
| Document | Category, title, issuer, number, validity, source, offline mark | Nobody: no owner field (KC-015) |
| Category | Name and issuers; counts are worked out | The app |
| Source | DigiLocker, Drive, Parivahan | Nobody |
| Contact | Name, relationship, phone | Nobody |
| Information group | Title and label-value pairs | Nobody |
| Location and SOS script | Address, landmark, five lines of text | Nobody |
| Place | Name, type, distance, route steps | The app |
| Emergency service, preferences | Number and label; two settings | The app |

- The only links are document to category, Recently opened to documents, and source to
  documents by the source's name (KC-144).
- Of the 16 documents, 9 come from DigiLocker, 6 from Drive and 1 was uploaded
  (KC-016).
- Validity, dates, distances and identity numbers are display text
  (KC-017, KC-143).
- The same fact is stored in several places (KC-141), and the copies already
  disagree (KC-142).
- Only "setup finished" and which sources are linked are saved between launches
  (KC-207).
- "Nominee" in the sample data means a bank nominee (KC-101).

## Interpretation

- **The model describes one person's screens, not a household's records.** It was
  made to fill screens, and it does that well.
- **Ownership is the missing idea.** Every rule the owner has given, on who can see,
  edit, manage or send, needs each record to belong to a person.
- **Repeated facts are a safety risk, not just untidy.** If a blood group is
  corrected in one place and not in the SOS script, responders get the old one.
- **Text dates block the reminders the owner wants** (KC-261), and identity numbers are masked
  inconsistently: the licence number is shown in full (KC-143).

A first shape, for `domain-discovery` and architecture to test:

```text
Person ──owns──> Document ──from──> Connected source
  │  └──has──> Emergency details, Contacts, Personal details
  │
  ├──member of──> Family group      (view only; each person chooses who sees theirs: proposal, KC-275)
  ├──looked after by──> Person      (keeper, for someone with no sign-in: proposal, KC-175)
  ├──managed by──> Person           (nominee, owner approves)
  └──signs in with──> Sign-in       (kept separate: proposal, KC-133)
```

## Hidden Assumptions

- That a document belongs to exactly one person. A sale deed or a family insurance
  policy may belong to two.
- That the source keeps the original and Vault holds a copy. Nothing says how long a
  copy stays or what happens when the source changes it. "No deletion" (KC-169)
  makes this matter more.
- That a contact is only a name and number. A relative may be both a contact and a
  linked person.

## Strengths

- Few, simple records with clear names.
- Document counts are worked out, not stored.
- Numbers for voice are never stored on a record (KC-012).

## Weaknesses

- No person on any record except the single user.
- Emergency details typed out as finished sentences.
- Dates that a program cannot compare.
- One sample document is marked UPLOADED. The demo cannot upload, though the owner now
  accepts it (KC-222).

## Questions

| Question | Belongs to |
| --- | --- |
| Can a document belong to more than one person? | This investigation (owner), when accounts are designed |
| Which identity numbers does Vault need in full, if any? | `technical-architecture` |

## Recommendations

- **Keep:** the record names, document counts worked out, and voice numbers
  never stored.
- **Improve:** give every personal record an owner; store each fact once and build
  the SOS lines from it; store real dates.
- **Remove:** the UPLOADED source, once the sample document is moved to Drive.

## Proposals, not confirmed by the owner

Worked out by the owner's proxy and mediator, which are AI agents (EVD-015, EVD-020, EVD-038).

- Record a person and a sign-in separately (KC-133). People without a phone need this:
  their profile has no sign-in (KC-175).
- Store the relatives who may see a person's documents (KC-275).
- Store expiry as a real date, with whether it was read or typed, and that the person
  confirmed it (KC-280). Reminders are worked out from it (KC-281).
- Keep every version of a document, who added it and from where (KC-355,
  KC-243).

## Confidence Level

**Fact (95%) for what is stored today.** **Inference (62%) for the first shape**,
which rests on the proxy's proposals.
