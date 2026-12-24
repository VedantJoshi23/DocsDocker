---
id: DISC-TECHNICAL-ARCHITECTURE
title: Vault — Technical Architecture
version: 0.4.0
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
  - DISC-DATA-MODEL
  - DISC-DOMAIN-DISCOVERY
related_domains: []
related_features: []
related_decisions:
  - ADR-0001
  - ADR-0002
tags:
  - discovery
  - technical-architecture
risk: High
complexity: Medium
---

# Technical Architecture

Claim numbers (`KC-`) refer to the [evidence log](evidence/README.md). A
"nominee" here is someone an account's owner approves to manage it, not a bank
nominee (KC-101).

## Purpose

To describe how Vault is built today, which choices hold for a real product, and
which decisions are still open.

## Observed Facts

- **App:** bare React Native 0.89.1 with TypeScript, React Navigation, zustand for
  state and AsyncStorage for one flag (KC-032). The owner chose React Native over
  the handoff's Flutter (KC-050).
- **Platforms:** iOS 15.1 and later, Android 7 and later (KC-154).
- **Data:** everything comes from one bundled file. There is no server, and app code
  makes no network requests (KC-035). Screens read the data directly
  (KC-073).
- **Outside services:** Aadhaar OTP, linking, calls and SMS sit behind interfaces, all
  stubs (KC-034). Viewing, sharing and navigating have none, and the source
  interface cannot fetch a document (KC-096).
- **Speech:** the project's own native module on both platforms, Indian English only
  (KC-033). On-device recognition is used whenever the phone offers it
  (KC-153). The app keeps sound only briefly in memory (KC-152); the phone's default
  recogniser may handle it differently.
- **Number access:** a separate module with a core that has no ties to the app
  (KC-027, KC-054).

**Qualities asked for**

| Quality | Evidence | Today |
| --- | --- | --- |
| Works offline | KC-004 | Yes, because all content is bundled |
| Accessibility | KC-005 | Built in: 44-point targets, text to 1.3x |
| Privacy | KC-100 | Masking works; consent is not built |
| Speed | Nothing stated | Not measured |
| Security | Nothing stated | No lock, sign-in or encryption (KC-046) |
| Availability of a service | Nothing stated | There is no service |

## Interpretation

- **The app is a well-made front with nothing behind it.** That suits a demo. For
  real use, the missing half is larger than the half that exists.
- **A server can hold a family's documents without being able to read them.** The owner
  chose hosted Supabase (KC-258, KC-262). Documents are encrypted on the
  phone first, and each phone keeps its own copy (KC-273). `ADR-0001` compares
  the options.
- **Sync is not a backup.** The free plan has none (KC-264), and a mistake on one
  phone reaches the others, so the separate backup file stays (KC-249).
- **Offline and withdrawing access pull against each other.** A phone that is offline
  keeps its copies until it next connects, and what is there cannot be guaranteed to
  disappear (KC-277).
- **On Android, passing sound to the recogniser is a repair for one phone's
  behaviour** (KC-060). Other phones may behave differently.

## Hidden Assumptions

- That a small daily sync is enough to stop the free server from pausing (KC-264).
  Supabase does not promise it.
- That offline routes fit on the family's phones (KC-268). It has not been tried.
- That sharing from DigiLocker and WhatsApp into Vault works well on the family's phones.
  Fetching from DigiLocker directly is for organisations only (KC-224).
- That a family can manage DigiLocker for someone without a phone. Its code goes to the
  mobile number registered with that person's Aadhaar (KC-194).
- That one app can serve both a demo and real use. Mixing sample and real data in an
  emergency app would be dangerous.
- That a nominee's phone may hold a parent's documents.

## Strengths

- Few dependencies, all widely used.
- Speech stays on the phone whenever it can.
- The hardest interaction work, voice and number access, is largely done. Its logic is
  well tested; its native speech code is not.

## Weaknesses

- No layer where loading, failure or a different person's data could enter.
- There is no way to close an account, which the owner wants (KC-197) and the
  stores require (KC-193).
- No security design, though the app is meant for identity documents.
- Speech relies on native code that has no automated tests (KC-072).

## Questions

| Question | Belongs to |
| --- | --- |
| Does sign-in use a password or an emailed code (KC-278)? | Architecture, with the owner, before step 4 |
| What does Indian privacy law require once outside families use Vault? | Someone qualified, before the first of them |
| Should voice stop, or warn, when speech would leave the phone (KC-103)? | Architecture, with the owner |

## Recommendations

- **Keep:** React Native, the separate number-access module, on-device speech first,
  and services behind interfaces.
- **Improve:** add a data layer; give documents a source interface that can fetch;
  design sign-in, encryption and consent together, before building any of them; keep
  the demo and the real app clearly apart.
- **Remove:** nothing.

## Proposals, not confirmed by the owner

Worked out by the owner's proxy and mediator, which are AI agents (EVD-015, EVD-020, EVD-038).

- **Before real documents go in:** a lock, encryption, and a backup that has been
  restored on another phone. Real calls and SOS also need the real position
  (KC-250).
- **Before outside families:** legal advice, which should also cover consent for children
  and dependent adults, closing an account, and a nominee who carries on after the
  owner's death (KC-257, KC-187).

## Confidence Level

**Fact (95%) for how the app is built.** **Fact (95%) for the choice of
hosted Supabase. Inference (78%) for how keys and sharing will work.**
