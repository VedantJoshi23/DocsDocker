---
id: DISC-REPO-STRUCTURE
title: Vault — Repository Structure
version: 0.3.6
status: Approved
owner: Architecture
reviewers:
  - Owner
created: 2026-12-23
updated: 2026-12-24
milestone: M1
category: Discovery
priority: Medium
depends_on:
  - OV-000
  - OV-001
required_by: []
related_documents: []
related_domains: []
related_features: []
related_decisions: []
tags:
  - discovery
  - repo-structure
risk: Low
complexity: Low
---

# Repository Structure

Claim numbers (`KC-`) refer to the [evidence log](evidence/README.md).

## Purpose

To establish how the project's files are arranged, which patterns hold, and
whether the structure can carry the move from a demo to an app holding several
people's real documents.

## Observed Facts

**At the project root**

| Folder | Holds |
| --- | --- |
| `VaultApp/` | The React Native app |
| `phone-checks/` | A small test app for step 1 of `ADR-0002`. Not part of Vault (KC-285) |
| `vault_handoff/` | The original design handoff |
| `knowledge/` | This project's specifications and evidence |
| `.oriveda-framework/` | Oriveda, as a git submodule |

- Version control began on 2026-12-23, and the project is on GitHub in a public
  repository (KC-196).
- There is no CI, and the app's README is still the template text (KC-029).

**Inside `VaultApp/src`**

- Code is split by role: screens, components, navigation, number-access,
  services, store, data, native and theme. Each screen folder except onboarding
  keeps its spoken targets in one `targets.ts` file (KC-026).
- Number access is its own module. Its core imports nothing from the rest of the
  app; its ui folder uses the shared components and theme (KC-027).
- There are 80 source files, no circular imports, and no screen imports another
  screen (KC-070).
- Two pairs of folders depend on each other: `components` with
  `number-access/ui`, and `navigation` with `screens` (KC-074).
- Screens import the sample data directly as fixed values (KC-073).
- Calls, SMS, the Aadhaar OTP and source linking sit behind small interfaces, all
  stubs today (KC-034). Viewing, sharing and navigating have none, and the source
  interface cannot fetch a document (KC-096).

- The real app starts from `App.tsx`, with its lock in `src/lock`, its encrypted storage in
  `src/storage` (KC-302) and its screens in
  `src/screens/lock` and `src/screens/start`. The demo starts from `DemoApp.tsx`, which only
  the tests use, until its screens move into the real app (KC-297).

- `storage-check/` builds a separate app that shows on a real phone that the stored files
  cannot be read (KC-304).

**Tests**

- All 176 pass (KC-028). 139 cover number access, 28 cover whole-app flows and 9
  cover the back rule and search (KC-071).
- The native speech code, about 890 lines, has none (KC-072).

## Interpretation

- The structure is sound for the demo. The most important part, number access, is
  also the best separated and the best tested.
- The service interfaces give calls, messages and linking a clear place to go.
  Documents do not have one: every screen assumes one person's data is already there.
  Accounts, family access and loading from DigiLocker or Drive will all need a
  layer between screens and data.
- The two folder pairs are normal for this kind of app. They matter only if
  number access is ever to be reused in another app, because its ui folder could
  not be lifted out alone.

## Hidden Assumptions

- That one app repository is enough. Accounts and family access probably need a
  server (KC-067), and nothing here says where its code would live.
- That files grouped by role will still be easy to follow as features grow.
  Eight screens are too few to tell.

## Strengths

- Clear, consistent folders, with no circular imports.
- A number-access core that can be tested without a phone.
- Calls, SMS, OTP and linking stubs that can be replaced one at a time without
  touching the screens.

## Weaknesses

- Tests run only when someone remembers to run them.
- Screens are tied to one person's sample data.
- The native speech code can break without any test noticing.
- The 14 MB source picture for the icon is kept out of git on purpose, so it has
  no history or backup here.

## Questions

| Question | Belongs to |
| --- | --- |
| How should screens get data that loads, can fail, and belongs to different people? | `technical-architecture` |
| Is a server needed, and where would its code live? | `technical-architecture` |
| How can the native speech code be tested, given how much phones differ? | `technical-debt` |

## Recommendations

- **Keep:** the folder layout, the separate number-access module, and services
  behind interfaces.
- **Improve:** run the checks automatically; replace the template README; put a data layer between screens
  and sample data before accounts are built.
- **Remove:** nothing.

## Review

- **Discussion:** the owner confirmed on 2026-12-23 that this matches their view
  (KC-077).
- **Revision 0.2.0:** updated for the first commit, which closed one weakness and
  one question.
- **Architecture Review:** an independent audit agent checked the claims against the
  code on 2026-12-23. Its corrections are in 0.3.0: which services have an
  interface, and what can be replaced without touching screens.
- **Revision 0.3.1:** the owner has pushed the project to GitHub.
- The owner saw 0.1.0. Not Frozen; that is the owner's step.

## Confidence Level

**Fact (100%) for what is observed**; every fact above rests on claims scored 100.
**Inference (80%) for what the structure will need next**, because that rests on
KC-067.
