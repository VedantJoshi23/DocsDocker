---
id: DISC-BUSINESS-VISION
title: Vault — Business Vision
version: 0.1.0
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
related_domains: []
related_features: []
related_decisions: []
tags:
  - discovery
  - business-vision
risk: Medium
complexity: Low
---

# Business Vision

Claim numbers (`KC-`) refer to the [evidence log](evidence/README.md).

## Purpose

To establish what Vault is, who it is for, what problem it solves, and what it
must never compromise on.

## Observed Facts

**What it is**

- A document and emergency-information app for Indian households (KC-001), called
  "Vault" on the phone (KC-056).
- A demo for now. It will hold real documents later (KC-062).

**Who it is for**

- A person of about 25-40 who sets it up and also manages their parents' papers,
  and senior citizens, who are first-class users (KC-002).
- Family members each have their own account and can open each other's (KC-065),
  seeing every detail, including ID and insurance numbers (KC-076).
- An owner can name a nominee who may manage their account. Everyone else in the
  family can only view it (KC-075).

**What it promises**

- Every screen works by voice or by typing a number. The handoff calls this the
  core of the product (KC-003).
- Documents come from accounts the user connects, such as DigiLocker and Drive.
  Nothing is uploaded by hand (KC-063).
- In an emergency, SOS sends the logged-in user's details (KC-064).
- Security stays quiet: no padlock icons, with trust carried by showing who issued
  each document (KC-025).

**Qualities it must have**

| Quality | What the evidence says |
| --- | --- |
| Accessibility | Touch targets of at least 44 dp; text grows to 1.3x without clipping (KC-005) |
| Works offline | Offline-first; routes work with no network (KC-004) |
| Speed | Nothing stated |
| Security and privacy | Only the "quiet" intent above; no requirement stated |
| Search engines (SEO) | Does not apply to a phone app |

## Interpretation

Vault solves three problems for one family:

1. **Papers are scattered.** They sit in several services, and one person usually
   ends up finding them for everyone.
2. **Emergencies leave no time to look.** Blood group, allergy, address and
   contacts have to be ready at once.
3. **Most apps are hard for older people.** Saying "four" or "vehicle" is easier
   than finding a small button.

What sets it apart is the combination: a family's papers and emergency details,
usable by someone who finds ordinary apps difficult. Voice and number access is
therefore the product, not an extra feature.

**In one sentence, for the owner to confirm:** *Vault keeps an Indian family's
documents and emergency details in one place, where every member, including the
oldest, can reach them by voice or by number.*

## Hidden Assumptions

- **Seniors will find voice easier.** No senior has tried it. One person has, on
  one Android phone (KC-061).
- **English is enough.** The app listens for Indian English only. The handoff
  suggests testing Hindi, and many parents may prefer another language.
- **Each parent can have their own account.** Someone has to create it, verify it
  and name a nominee, and the evidence does not say who helps with that.
- **Relatives are happy to share everything.** With no way to hide a single item,
  linking an account is all or nothing.
- **The connected services will allow this.** Nothing has been checked about
  partner access or terms for DigiLocker or Drive.

## Strengths

- A clear audience and a specific, believable problem.
- One idea, voice and number access, that shapes every screen.
- The owner settles open questions quickly, so little is left vague.

## Weaknesses

- **Family access raises the stakes.** Anyone holding one unlocked phone could
  read the whole family's IDs, and the app has no lock yet (KC-046).
- **Family is in the promise but not in the product.** No screen covers accounts,
  links or nominees (KC-023).
- **Offline and voice pull against each other.** Without on-device recognition,
  speech may need the network (KC-049). The keypad covers this gap.
- **No measure of success** and no business model are recorded.

## Questions

| Question | Belongs to |
| --- | --- |
| Is the one-sentence vision right? | This investigation (owner) |
| Does a nominee only help while the owner is alive, or also take over after their death? In Indian banking and insurance the word usually means the second. | This investigation (owner) |
| How will you know Vault is working: number of families, documents found quickly, something else? | This investigation (owner) |
| Will Vault be free, paid, or something else? | This investigation (owner) |
| Which languages should voice understand, and which first? | `feature-inventory` |
| How do two people link accounts, and how does a link or a nominee's access end? | `user-journeys` |
| What do Indian privacy law and the DigiLocker and Drive terms require before real documents are stored? | `technical-architecture` |

## Recommendations

- **Keep:** voice and number access as the core; seniors as first-class users;
  documents only from connected accounts; offline-first.
- **Improve:** design accounts, family links and nominees before adding other
  features; set security and privacy requirements before any real document goes
  in; try the demo with at least one senior.
- **Remove:** the "3 profiles" line on the home screen until family accounts
  exist, because it promises something the app does not have.

## Confidence Level

**Fact (95%) for what Vault is, who it is for and what it promises.**
**Inference (75%) for the interpretation**, which joins those facts into problems
and a one-sentence vision the owner has not yet confirmed.
