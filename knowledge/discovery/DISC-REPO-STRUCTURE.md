---
id: DISC-REPO-STRUCTURE
title: Vault — Repository Structure
version: 0.4.10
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
- There is no CI (KC-320).
- The demo is no longer in the code. It stays under the git tag `demo-v1` (KC-318).

**Inside `VaultApp/src`**

- Code is split by subject: `lock`, `storage`, `sync`, `family`, `vault` (the open vault and its
  screens), `emergency`, `map`, `number-access` and `native`, with shared `components` and `theme`.
- Number access is its own module. Its core imports nothing from the rest of the
  app; its ui folder uses the shared components and theme (KC-027).
- There are 129 source files (KC-385).
- The Android side is in `VaultApp/android/app/src/main/java/com/vaultapp`.
- The `ios` folder is left from the demo and does not build the current app (KC-321).
- `VaultApp/server` holds the scripts for Supabase and a check of their rules (KC-325).
- `VaultApp/scripts/map` builds the map files, which are not in the repository.

**Tests**

- 323 automated tests, 28 Android unit tests, 94 checks of the server's rules and 18 checks for a
  real phone, all passing (KC-385). The checks are in `VaultApp/storage-check` and use made-up data (KC-304).
- The native speech code has none (KC-072).

## Interpretation

- The most important part, number access, is also the best separated and the best tested.
- Screens no longer hold sample data. They read from the encrypted storage through small
  stores, so data from a server can be added behind those.
- The checks on a phone find faults that the other tests cannot (KC-309).

## Hidden Assumptions

- That one app repository is enough. Accounts and family access probably need a
  server (KC-067), and nothing here says where its code would live.

## Strengths

- Clear, consistent folders.
- A number-access core that can be tested without a phone.
- Encryption, backup and routes that are checked on a real phone.

## Weaknesses

- Tests run only when someone remembers to run them.
- The native speech code can break without any test noticing.
- The 14 MB source picture for the icon is kept out of git on purpose, so it has
  no history or backup here.

## Questions

| Question | Belongs to |
| --- | --- |
| How can the native speech code be tested, given how much phones differ? | `technical-debt` |

## Recommendations

- **Keep:** the folder layout and the separate number-access module.
- **Improve:** run the checks automatically.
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
- **Revision 0.4.0:** describes the real app instead of the demo.
- The owner saw 0.1.0. Not Frozen; that is the owner's step.

## Confidence Level

**Fact (95%) for what is observed**, except the note on the `ios` folder, which was not tried.
**Inference (80%) for what the structure will need next**, because that rests on
KC-067.
