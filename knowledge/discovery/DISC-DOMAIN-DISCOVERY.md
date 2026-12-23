---
id: DISC-DOMAIN-DISCOVERY
title: Vault — Domain Discovery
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
  - DISC-DATA-MODEL
  - DISC-USER-JOURNEYS
related_domains: []
related_features: []
related_decisions: []
tags:
  - discovery
  - domain-discovery
risk: High
complexity: Medium
---

# Domain Discovery

Claim numbers (`KC-`) refer to the [evidence log](evidence/README.md). A
"nominee" here is someone an account's owner approves to manage it, not a bank
nominee (KC-101).

## Purpose

To find the separate areas of responsibility in Vault, who owns what, and where the
boundaries should run.

## Observed Facts

- The code has one clear boundary: number access, whose core imports nothing from
  the rest of the app (KC-027).
- Everything else is arranged by role (screens, services, data), not by subject
  (KC-026).
- All content sits in one sample file with no owners (KC-015, KC-144).
- Early designs showed family profiles as a Family tab, a People tab and a profile
  switcher (KC-022). The handoff and the app have none (KC-023).
- **Events:** none exist in the code. Actions call services and change state directly
  (KC-038).
- **Rules that name an owner:** only the account's owner decides who manages it
  (KC-075). Relatives can view but not edit (KC-075); how much they view is unsettled
  (KC-076, KC-166). Family groups are allowed (KC-164).

## Interpretation

The likely areas (KC-039), with what each would own:

| Area | Owns | Does not own | Risk |
| --- | --- | --- | --- |
| Accounts and family | People, sign-ins, groups, keepers, nominees | Any document | High |
| Documents | Records, copies, categories, validity | Where they came from | High |
| Connected sources | Links to DigiLocker, Drive and Parivahan, and consent | The documents themselves | High |
| Emergency | What to say, who to call, sending | The facts it reads out | High |
| Personal details | Identity, insurance, vehicle and financial details | Emergency wording | High |
| Nearby | Places, map, routes | The person's position | Low |
| Number access | Numbers, matching, read-back, the "yes" | What any command does | Medium |

- **Accounts and family comes first.** Every other personal area must ask it "may
  this person see or change this?"
- **Emergency should read facts, not keep them.** Blood group and allergies belong
  with personal details, so there is one place to correct them.
- **Number access stays separate**, because it knows nothing about documents or
  people, only about what is on screen.

**Events the areas would probably need** (none exist; these are suggestions):

| Event | From | Used by |
| --- | --- | --- |
| Source connected or disconnected | Connected sources | Documents |
| Documents updated | Documents | Home, search |
| Person joined or left a group, or agreed to be seen | Accounts and family | Documents, Personal details, Emergency |
| Nominee named or removed | Accounts and family | Documents, Connected sources |
| Emergency details changed | Personal details | Emergency |

## Hidden Assumptions

- That seven areas is right. Personal details and Emergency might be one; Documents
  and Connected sources might be too.
- That one team builds everything. Boundaries here are for clear ownership, not
  separate services.

## Strengths

- Number access shows the project can hold a clean boundary.
- The owner's rules on viewing, editing and managing are few and clear.

## Weaknesses

- The most important area, Accounts and family, has no code, screen or record.
- Emergency text repeats facts owned elsewhere (KC-141).

## Questions

| Question | Belongs to |
| --- | --- |
| Is Personal details separate from Emergency? | Architecture |
| Who owns the phone's position: Emergency, Nearby, or a shared service? | Architecture |
| May relatives see only documents, or also emergency details, or everything? The owner's two answers differ (KC-076, KC-166). Held for the owner. | `user-journeys` |

## Recommendations

- **Keep:** number access as its own area.
- **Improve:** design Accounts and family first, and let every other personal area
  ask it for permission in one way.
- **Remove:** nothing.

## Proposals, not confirmed by the owner

Worked out by the owner's proxy and mediator, which are AI agents (EVD-015, EVD-020).

- In a group, two people see each other's documents only once both have agreed
  (KC-173). Nothing is visible from one group to another (KC-174).
- A nominee can add documents, and edit details and contacts (KC-179,
  KC-180), but may not unlink sources, share documents out, manage relatives or
  close the account (KC-181).

## Confidence Level

**Inference (62%).** The rules come from the owner, but the areas are a reading of
screens and data, and the family boundary rests on a proposal.
