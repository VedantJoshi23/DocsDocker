---
id: DISC-TECHNICAL-DEBT
title: Vault — Technical Debt
version: 0.2.5
status: Draft
owner: Architecture
reviewers:
  - Owner
created: 2026-12-23
updated: 2026-12-23
milestone: M1
category: Discovery
priority: Medium
depends_on:
  - OV-000
  - OV-001
required_by: []
related_documents:
  - DISC-TECHNICAL-ARCHITECTURE
  - DISC-REPO-STRUCTURE
related_domains: []
related_features: []
related_decisions: []
tags:
  - discovery
  - technical-debt
risk: Medium
complexity: Medium
---

# Technical Debt

Claim numbers (`KC-`) refer to the [evidence log](evidence/README.md). A
"nominee" here is someone an account's owner approves to manage it, not a bank
nominee (KC-101).

## Purpose

To list what is fragile, unfinished or likely to hurt later, and to say when each
item has to be dealt with.

## Observed Facts

**Could mislead someone in the demo**

| Item | Evidence |
| --- | --- |
| Viewing and sharing a document read as real, and some samples show an offline copy that does not exist | KC-217 |

Dealt with on 2026-12-23, with the owner's yes (KC-170): the SOS address is now
labelled as a sample (KC-191); calls, SOS and saving offline say that nothing
really happened (KC-209); linking says that no account is connected
(KC-210); Nearby and the route screen say that the map and
directions are samples (KC-214, KC-216); and the app listens for "cancel" (KC-188).

**Blocks real documents**

| Item | Evidence |
| --- | --- |
| No lock, sign-in, encryption or screenshot protection | KC-046 |
| No record of whose data is whose | KC-015 |
| Personal facts stored in several places that disagree | KC-141, KC-142 |
| Dates stored as text | KC-017 |
| No layer between screens and data, and no way to fetch a document | KC-073, KC-096 |
| Emergency details and contacts cannot be corrected | KC-098 |
| Opened personal details stay visible when the app goes to the background | KC-156 |
| Speech can leave the phone when on-device recognition is missing | KC-049 |

**Blocks release to a store**

| Item | Evidence |
| --- | --- |
| Android is signed with the debug key; the iOS id is the template one | KC-048 |

**Slows development**

| Item | Evidence |
| --- | --- |
| No automatic checks, and a template README | KC-029 |
| The native speech code has no automated tests | KC-072 |
| Voice tried on one Android phone and no real iPhone | KC-061 |
| Settings exist with no screen to change them | KC-047 |

## Interpretation

- **Most of this is ordinary for a demo.** The worst of it, an emergency screen that
  looked real, is now labelled. What is left in the first group is cheap to fix.
- **The native speech code carries the most hidden risk.** It has already failed
  completely on a real phone while the automated tests were passing (KC-162).

## Hidden Assumptions

- That nobody will use the demo as a real emergency app. It looks finished, and it can
  already be installed on a phone.

## Strengths

- The debt is known and written down, and the service stubs are labelled in code.
- There are no circular imports to untangle (KC-070).

## Weaknesses

- Checks run only when someone remembers.
- A phone fault in speech can only be found by a person speaking to a phone.

## Questions

| Question | Belongs to |
| --- | --- |
| Which phones must voice work on? | Architecture, with the owner |
| Can recorded sample speech test the native code automatically? | Standards (testing) |

## Recommendations

- **Keep:** service stubs labelled in code; the voice log that never contains words.
- **Improve now:** fix the one item left that could mislead someone, the
  document actions and sample offline copies.
- **Improve before real documents:** the whole second group.
- **Improve before a store release:** signing and the app id.
- **Remove:** the template README text.

## Proposals, not confirmed by the owner

Worked out by the owner's proxy and mediator, which are AI agents (EVD-015, EVD-020).

- Never connect real calls and SOS while a sample address is shown (KC-137).

## Confidence Level

**Fact (90%) for each item.** **Inference (75%) for when each must be dealt with.**
