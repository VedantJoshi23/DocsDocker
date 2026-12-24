---
id: DISC-RECOMMENDATIONS
title: Vault — Recommendations
version: 0.6.1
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
  - DISC-FEATURE-INVENTORY
  - DISC-USER-JOURNEYS
  - DISC-DATA-MODEL
  - DISC-DOMAIN-DISCOVERY
  - DISC-TECHNICAL-ARCHITECTURE
  - DISC-HIDDEN-BUSINESS-RULES
  - DISC-TECHNICAL-DEBT
related_domains: []
related_features: []
related_decisions:
  - ADR-0001
  - ADR-0002
tags:
  - discovery
  - recommendations
risk: Medium
complexity: Medium
---

# Recommendations

Claim numbers (`KC-`) refer to the [evidence log](evidence/README.md). A
"nominee" here is someone an account's owner approves to manage it, not a bank
nominee (KC-101).

## Purpose

To bring the other nine investigations together: what to keep, improve and remove,
in what order, and what only the owner can decide. It adds no new findings.

## Observed Facts

- The vision the owner confirmed: *Vault keeps an Indian family's documents and
  emergency details in one place, where every member, including the oldest, can reach
  them by voice or by number* (KC-079).
- It is a demo now and will hold real documents (KC-062).
- All eight screens are built (KC-031). Opening things and switching tabs by voice
  work on the one phone tested (KC-057). The keypad
  reaches everything after setup (KC-203).
- The content is sample data and the outside services are stubs (KC-035,
  KC-034).
- The owner has set the main rules for accounts, family access and nominees
  (KC-065, KC-075). They have since allowed family groups (KC-164), covered people
  without a phone (KC-165), and said that a nominee can add documents
  (KC-168), that nothing changes at death (KC-167) and that "no deletion is
  acceptable" (KC-169). Relatives see documents and emergency details only
  (KC-195). None of it is built (KC-092).
- Done in the demo, with the owner's yes (KC-170): cancelling by voice, and
  labels on calls, SOS and the sample address.

## Interpretation

The way people reach things in Vault is nearly ready. What they reach is not. The next
real step is not another screen but the idea of a person: whose documents, who may see
them, and who is signed in.

## Hidden Assumptions

- That the family will use it once it is real. The owner starts on that on 2026-12-24
  (KC-219).

## Strengths

What to **keep**, from all nine investigations:

1. Voice and number access as the core, in its own tested module.
2. For calls and SOS: when unsure, do nothing.
3. Seniors as first-class users, with one simple back rule.
4. Showing where each document came from.
5. React Native, and services behind interfaces.

## Weaknesses

What to **improve**, in order:

| When | What | From |
| --- | --- | --- |
| Now, for the project | Run checks automatically; replace the template README | `repo-structure` |
| Now, in the demo | Say that viewing and sharing a document are not real yet | `technical-debt` |
| Next, the real app | Build it in the order set out in `ADR-0002`: phone checks, lock and storage, documents with their details and reminders, Supabase sync and backup, emergency, family, then the offline map | `technical-architecture` |
| Before outside families | Legal advice, a privacy notice, real erasure, a security review and a support contact | `technical-architecture` |
| Before a store release | Release signing and the app id | `technical-debt` |
| Throughout | Try it with a senior, on more phones, and in Hindi | `business-vision`, `technical-debt` |

Screens should be built one at a time, stopping after each for the owner to
compare, as they asked for the first eight (KC-159).

What to **remove**: the template README text.

## Questions

The owner approved the two decisions, `ADR-0001` and `ADR-0002`, on 2026-12-24
(KC-262).

**For someone qualified, before any outside family**

1. What does Indian privacy law require, including
   consent for children and dependent adults, and a nominee after a death?

## Recommendations

**Next milestone:** the Constitution. These are candidates for its laws, for the owner
to judge.

| # | Candidate law | Where it comes from |
| --- | --- | --- |
| 1 | No call or SOS starts by voice or keypad without a spoken yes or a tap on YES. | Owner (KC-052) |
| 2 | SOS sends the logged-in user's details. | Owner (KC-064) |
| 3 | Only an account's owner, or a nominee they approved, can change it. | Owner (KC-075, KC-080) |
| 4 | Nobody outside the family can read its documents, including whoever runs the server, and what reached a relative's phone is never said to be recallable. | Owner for the first half (KC-273); the rest proposed (KC-277) |
| 5 | If nothing said matches, do nothing. A second guess never counts as a yes. | Handoff and current behaviour (KC-157, KC-042) |
| 6 | Every screen after setup can be used by voice, and by number. | Vision and handoff (KC-079, KC-003) |
| 7 | Sample information is never shown as real in an emergency, and an old position shows its age. | Proposed |
| 8 | Only the owner can delete a document, never by one press and never by a mistake in the code. Owners can close their own account. | Owner (KC-169, KC-357) |
| 9 | Vault itself never stores or logs what a user says. | Current behaviour (KC-152); proposed as a law |

## Proposals, not confirmed by the owner

Worked out by the owner's proxy and mediator, which are AI agents (EVD-015, EVD-020, EVD-038).

- Extend law 1 to sharing (KC-135).
- Add to law 3 that nobody sees a person's documents unless that person chooses them
  (KC-275).
- A law that Vault never saves an expiry date the person has not confirmed
  (KC-280).
- A keeper for a person without a phone (KC-175).
- Test Hindi next (KC-111).

## Review

- **Discussion:** not yet. The owner's proxy and an audit agent have reviewed the set;
  neither counts as the owner's approval.
- **Before anything here is Frozen:** one read-through by the owner (KC-161).

## Confidence Level

**Inference (62%).** The facts are firm, but the order of work is a judgement, and
parts of it rest on proposals the owner has not confirmed.
