---
id: DISC-RECOMMENDATIONS
title: Vault — Recommendations
version: 0.2.0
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
  - DISC-FEATURE-INVENTORY
  - DISC-USER-JOURNEYS
  - DISC-DATA-MODEL
  - DISC-DOMAIN-DISCOVERY
  - DISC-TECHNICAL-ARCHITECTURE
  - DISC-HIDDEN-BUSINESS-RULES
  - DISC-TECHNICAL-DEBT
related_domains: []
related_features: []
related_decisions: []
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
  work on the one phone tested (KC-057). The keypad has gaps
  (KC-095).
- The content is sample data and the outside services are stubs (KC-035,
  KC-034).
- The owner has set the main rules for accounts, family access and nominees
  (KC-065, KC-075). They have since allowed family groups (KC-164), covered people
  without a phone (KC-165), and said that a nominee can add documents
  (KC-168), that nothing changes at death (KC-167) and that "no deletion is
  acceptable" (KC-169). None of it is built (KC-092).
- Done in the demo, with the owner's yes (KC-170): cancelling by voice, and
  labels on calls, SOS and the sample address.

## Interpretation

The way people reach things in Vault is nearly ready. What they reach is not. The next
real step is not another screen but the idea of a person: whose documents, who may see
them, and who is signed in.

## Hidden Assumptions

- That the owner wants to go on from demo to product soon. They have said "for now it's
  just a demo", not when that changes.

## Strengths

What to **keep**, from all nine investigations:

1. Voice and number access as the core, in its own tested module.
2. For calls and SOS: when unsure, do nothing.
3. Seniors as first-class users, with one simple back rule.
4. Documents only from connected accounts.
5. React Native, and services behind interfaces.

## Weaknesses

What to **improve**, in order:

| When | What | From |
| --- | --- | --- |
| Now, for the project | Run checks automatically; replace the template README | `repo-structure` |
| Now, to learn early | Start the check of privacy law and of the DigiLocker and Drive terms, because it could rule a source out | `technical-architecture` |
| Now, on a phone | Try cancelling by voice with a real person | `technical-debt` |
| Now, in the demo | Let the keypad reach every screen, filter and result; allow linking after setup, or drop the promise | `user-journeys`, `technical-debt` |
| First real step | Design people, sign-in, groups, keepers and nominees together, with a lock and encryption | `domain-discovery`, `technical-architecture` |
| Next | A data layer, records with owners, each fact stored once, real dates; correcting details and contacts; a screen to enter the code | `data-model`, `feature-inventory` |
| Then | Real location, calls and messages | `technical-architecture` |
| Before real documents | Finish the legal and terms check; consent for each link; a decision on speech leaving the phone | `technical-architecture` |
| Last | Real sources and documents | `technical-architecture` |
| Before a store release | Release signing and the app id | `technical-debt` |
| Throughout | Try it with a senior, on more phones, and in Hindi | `business-vision`, `technical-debt` |

Account screens should be built one at a time, stopping after each for the owner to
compare, as they asked for the first eight (KC-159).

What to **remove**: the template README text, and the UPLOADED source once its sample
document has moved.

## Questions

**For the owner, before accounts are designed**

1. May relatives see only your documents, or also your emergency details (blood group,
   allergies), or everything, including bank and insurance details? The two answers so
   far differ (KC-076, KC-166). Suggested: documents and emergency
   details.

**For the owner's read-through**

2. Does "no deletion" also stop an owner? The stores require a way to delete an account
   (KC-193). Suggested: no delete button for documents, but an owner can close
   their account.

**For someone qualified, before real documents**

3. What do Indian privacy law and the DigiLocker and Drive terms require, including
   consent for children and dependent adults, and a nominee after a death?

## Recommendations

**Next milestone:** the Constitution. These are candidates for its laws, for the owner
to judge.

| # | Candidate law | Where it comes from |
| --- | --- | --- |
| 1 | No call or SOS starts by voice or keypad without a spoken yes or a tap on YES. | Owner (KC-052) |
| 2 | SOS sends the logged-in user's details. | Owner (KC-064) |
| 3 | Only an account's owner, or a nominee they approved, can change it. | Owner (KC-075, KC-080) |
| 4 | Documents come only from connected accounts. | Owner (KC-063) |
| 5 | If nothing said matches, do nothing. A second guess never counts as a yes. | Handoff and current behaviour (KC-157, KC-042) |
| 6 | Every screen after setup can be used by voice, and by number. | Vision and handoff (KC-079, KC-003) |
| 7 | Sample information is never shown as real in an emergency, and an old position shows its age. | Proposed |
| 8 | Vault offers no way to delete a document. | Owner (KC-169); its exact reach is proposed (KC-183) |
| 9 | Vault itself never stores or logs what a user says. | Current behaviour (KC-152); proposed as a law |

## Proposals, not confirmed by the owner

Worked out by the owner's proxy and mediator, which are AI agents (EVD-015, EVD-020).

- Extend law 1 to sharing (KC-135).
- Add to law 3 that nobody sees an account unless its owner agrees (KC-173).
- Until the owner confirms, relatives see documents only (KC-171).
- Groups by mutual agreement (KC-173), and a keeper for a person without a phone
  (KC-175).
- Make the keypad reach everything (KC-136).
- Test Hindi next (KC-111).

## Review

- **Discussion:** not yet. The owner's proxy and an audit agent have reviewed the set;
  neither counts as the owner's approval.
- **Before anything here is Frozen:** one read-through by the owner (KC-161).

## Confidence Level

**Inference (62%).** The facts are firm, but the order of work is a judgement, and
parts of it rest on proposals the owner has not confirmed.
