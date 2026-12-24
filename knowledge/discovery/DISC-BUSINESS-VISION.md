---
id: DISC-BUSINESS-VISION
title: Vault — Business Vision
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
related_domains: []
related_features: []
related_decisions:
  - ADR-0001
  - ADR-0002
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
- A demo for now. It will hold real documents later (KC-062). The demo is finished.
  Work on the real app, first of all for the owner's own family, starts on 2026-12-24
  (KC-219). It should be free (KC-220) with few legal duties
  (KC-221). The owner approved the plan for it on 2026-12-24 (KC-262).

**Who it is for**

- A person of about 25-40 who sets it up and also manages their parents' papers,
  and senior citizens, who are first-class users (KC-002).
- Family members each have their own account and can open each other's (KC-065).
  They can form a family group, not only pairs (KC-164).
- Relatives see each other's documents and emergency details, such as blood group, but
  not ID, bank or insurance numbers (KC-195).
- People without a phone are covered too (KC-165).
- An owner can name a nominee, someone who may manage their account, including
  while the owner is alive, with the owner's approval (KC-075, KC-080), and can add
  new documents (KC-168). Everyone else in the family can only view it.

**What it promises**

- Every screen after setup is meant to work by voice or by typing a number. The
  handoff calls this the core of the product (KC-003). Both now reach every
  screen after setup (KC-203).
- Documents are gathered from places such as DigiLocker and Drive. Adding an image or
  PDF by hand is acceptable too (KC-222). Details such as expiry dates are to be
  read from them automatically (KC-260), with reminders on the phone (KC-261).
- Documents and accounts can be reached from several devices (KC-258).
- Emergency places near the user are shown on an offline map with turn-by-turn navigation
  (KC-259).
- Vault only gathers documents. The accounts they come from handle what happens after
  a death (KC-167), and "no deletion is acceptable" (KC-169), except that
  owners can delete a document of their own for ever, and close their own account (KC-357).
- In an emergency, SOS sends the logged-in user's details (KC-064).
- Security stays quiet: no padlock icons, with trust carried by showing who issued
  each document (KC-025).
- The bottom tabs and the Home categories carry icons, at the owner's request, because
  plain boxes would not serve the vision (KC-212).

**Qualities it must have**

| Quality | What the evidence says |
| --- | --- |
| Accessibility | Touch targets of at least 44 dp; text grows to 1.3x without clipping (KC-005) |
| Works offline | Offline-first; routes work with no network (KC-004) |
| Speed | Nothing stated |
| Privacy | Nothing copied without consent, consent before sharing, personal details masked until revealed (KC-100) |
| Security | Only the "quiet" intent above; no requirement stated |
| Search engines (SEO) | Does not apply to a phone app |

## Interpretation

Vault solves three problems for one family:

1. **Papers are scattered.** They sit in several services, and one person usually
   ends up finding them for everyone.
2. **Emergencies leave no time to look.** Blood group, allergy, address and
   contacts have to be ready at once.
3. **Most apps are hard for older people.** Saying "four" or "vehicle" is easier
   than finding a small button.

Under the owner's rules, a son or daughter can manage a parent's papers, as the
handoff expects, only as that parent's nominee.

What sets it apart is the combination: a family's papers and emergency details,
usable by someone who finds ordinary apps difficult. Voice and number access is
therefore the product, not an extra feature.

**In one sentence, confirmed by the owner (KC-079):** *Vault keeps an Indian family's
documents and emergency details in one place, where every member, including the
oldest, can reach them by voice or by number.*

## Hidden Assumptions

- **Seniors will find voice easier.** No senior has tried it. One person has, on
  one Android phone (KC-061).
- **English is enough.** The app listens for Indian English only. The handoff
  suggests testing Hindi, and many parents may prefer another language.
- **Someone will help each parent start.** An account has to be created and verified,
  and a person without a phone needs a relative to look after their profile
  (proposal, KC-175).
- **Relatives are happy to share all their documents.** There is no plan for hiding a
  single one, and in a group more people see them.
- **People will share or pick files themselves.** Vault cannot connect to DigiLocker
  directly, because that is for registered organisations only (KC-224).

## Strengths

- A clear audience and a specific, believable problem.
- One idea, voice and number access, that shapes every screen.

## Weaknesses

- **Family access raises the stakes.** Anyone holding one unlocked phone could
  read the whole family's IDs, and the app has no lock yet (KC-046).
- **Family is in the promise but not in the product.** No screen covers accounts,
  links or nominees (KC-023, KC-092).
- **Voice pulls against offline use and privacy.** Without on-device recognition,
  speech needs the network, and with voice left on, sound may go to Apple or
  Android's default recogniser for as long as it stays on (KC-103).
- **No measure of success** is recorded, and pricing is undecided (KC-082).

## Questions

| Question | Belongs to |
| --- | --- |
| How will success be measured? Open; does not block Discovery. | This investigation (owner) |
| Which languages should voice understand, and which first? | `feature-inventory` |
| What does Indian privacy law require before outside families use Vault? | `technical-architecture` |

## Recommendations

- **Keep:** voice and number access as the core; seniors as first-class users;
  offline-first.
- **Improve:** design accounts, family links and nominees before adding other
  features; set security and privacy requirements before any real document goes
  in; try the demo with at least one senior.
  Replace "3 profiles" with a real count when family accounts exist, and never ship
  it with real documents (KC-128).
- **Remove:** nothing.

## Proposals, not confirmed by the owner

Worked out by the owner's proxy and mediator, which are AI agents (EVD-015, EVD-020).

- **Name:** call the nominee a "vault manager", because "nominee" already means
  something else in banking, and the sample data uses it that way (KC-101, KC-140).
  The documents keep the owner's word until they decide.
- **Success:** a senior opens a named document and reaches the emergency screen
  without help (KC-127).

## Review

- **Discussion, partly done:** the owner confirmed the one-sentence vision on
  2026-12-23 (KC-079). The rest has not been reviewed by them (KC-107).
- **Revision 0.2.0:** added when a nominee can act.
- **Revision 0.3.0:** back to Draft, because 0.2.0 was marked Approved on a yes to
  one sentence. An audit agent's corrections are in: voice and keypad reach, the
  handoff's privacy promises, and "3 profiles".
- **Revision 0.3.1:** the owner's word "nominee" restored.
- **Revision 0.4.0:** the owner's answers on groups, people without a phone, death,
  nominees and deletion.
- **Revision 0.4.1:** the owner settled what relatives see.
- **Revision 0.6.0:** the owner's wishes for the real app: several devices, details read
  automatically, reminders, and offline navigation.

## Confidence Level

**Fact (95%) for what Vault is, who it is for, what it promises, and the vision.**
**Inference (75%) for the three problems behind it**, which are a reading of those
facts.
