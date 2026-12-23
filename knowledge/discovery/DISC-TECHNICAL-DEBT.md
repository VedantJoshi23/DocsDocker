---
id: DISC-TECHNICAL-DEBT
title: Vault — Technical Debt
version: 0.1.0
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
| The SOS screen shows a made-up address as the user's position | KC-093 |
| Calls, SOS and saving report success when nothing happened | KC-087 |
| Setup promises that sources can be added later | KC-083 |
| Nearby names a 42 MB offline map pack that does not exist | KC-099 |
| The app asks "Cancel?" aloud but is not listening | KC-155 |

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

- **Most of this is ordinary for a demo.** The first group is not: it could mislead a
  person in a real emergency, and it is the cheapest to fix.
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
- **Improve now:** fix the items that could mislead someone. How the demo should word
  this needs the owner's yes.
- **Improve before real documents:** the whole second group.
- **Improve before a store release:** signing and the app id.
- **Remove:** the template README text.

## Proposals, not confirmed by the owner

Worked out by the owner's proxy and mediator, which are AI agents (EVD-015).

- Label the SOS address, accuracy and "last fix" as sample data in the demo
  (KC-138).

## Confidence Level

**Fact (90%) for each item.** **Inference (75%) for when each must be dealt with.**
