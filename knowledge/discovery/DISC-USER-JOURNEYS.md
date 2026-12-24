---
id: DISC-USER-JOURNEYS
title: Vault — User Journeys
version: 0.6.0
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
  - DISC-BUSINESS-VISION
  - DISC-FEATURE-INVENTORY
related_domains: []
related_features: []
related_decisions:
  - ADR-0001
  - ADR-0002
tags:
  - discovery
  - user-journeys
risk: Medium
complexity: Medium
---

# User Journeys

Claim numbers (`KC-`) refer to the [evidence log](evidence/README.md). A
"nominee" here is someone an account's owner approves to manage it, not a bank
nominee (KC-101).

## Purpose

To describe how people move through Vault, today and in the vision, and to find
where a journey stops short, especially for a senior or a relative who is helping.

## Observed Facts

**Paths that can be walked today, on sample content**

| Journey | Path | Notes |
| --- | --- | --- |
| Set up | Three steps, then home | Shown once (KC-105). No voice or keypad (KC-026) |
| Find a document | Home, category, document; or home search | Search matches title, issuer, number or category (KC-085) |
| Get help | SOS from any screen, then call or send | Calls and messages are not real, and say so (KC-209). The screen's order is deliberate (KC-013) |
| Check a personal detail | Info, then open a group | Hidden again on leaving (KC-149) |
| Find a place | Nearby, filter, route | Two of six places match no filter (KC-146) |

**Going back** follows one rule everywhere: a document returns to its category, or
to home if opened from Recents; a route returns to Nearby; everything else returns
to home (KC-008).

**By voice**, a user presses SPEAK once. Voice then stays on across screens until
closed (KC-051), and "home", "info" or "SOS" works from anywhere. On the one
phone tested, opening things and switching tabs worked (KC-057).

**By keypad alone**, every screen after setup, filter and search result can be reached
(KC-203).

**Family journeys the owner has asked for**

- Relatives open each other's accounts (KC-065), in pairs or in a family group
  (KC-164). They see documents and emergency details, but
  not ID, bank or insurance numbers (KC-195).
- People without a phone are covered (KC-165).
- An owner names a nominee, who may then manage the account, including while
  the owner is alive (KC-075, KC-080), and add new documents (KC-168).
- Nothing changes in Vault when an owner dies (KC-167).
- SOS sends the logged-in user's details (KC-064).

None of these has a screen yet (KC-092).

**New in the owner's plan for the real app** (KC-262)

- **Add a document:** share or pick a file, check the details Vault has read, confirm
  (KC-280). Reminders follow by themselves (KC-281).
- **Start on a new phone:** sign in, then use the recovery words or a phone that is already
  connected (KC-274).
- **Get to a hospital:** pick a place on the saved map and follow spoken directions, with
  no network needed (KC-279).

## Interpretation

- **The everyday journeys are short and consistent.** Most take two or three steps,
  and going back is predictable.
- **Setup is the hardest moment for the people who need help most.** It is the only
  part without voice or keypad. It asks for an Aadhaar number and, once real, a code.
- **An emergency can start on the wrong account.** Someone helping their father may
  have his account open when they press SOS. The owner's rule sends the helper's own
  details, so it should be clear whose details go (proposal, KC-122).
- **Managing a parent's papers is now a journey of its own:** help set up (proposal,
  KC-120), be named nominee, connect sources, keep details current.

## Hidden Assumptions

- That each phone stays signed in as the person who carries it. If a parent's phone
  is signed in as their child, SOS sends the wrong blood group.
- That a parent can receive and read out a code. DigiLocker sends its code to the
  mobile number registered with that person's Aadhaar (KC-194).
- That voice helps seniors. None has tried it (KC-061).

## Strengths

- One back rule and one way to open anything.
- The emergency screen is one tap away on every screen after setup, or one word if
  voice is on.
- A waiting command is dropped when the screen changes, so nothing acts by surprise
  (KC-148).

## Weaknesses

- **Setup has a dead end:** no screen to enter the code (KC-097). Sources can now be
  linked later, from My information (KC-205).
- **The Vault tab opens Identity** rather than an overview (KC-090).
- **Cancelling by voice makes commands slower:** each now waits three seconds after
  the read-back (KC-188). It works on the one phone tried
  (KC-204).
- **No journey exists for correcting anything** (KC-098).

## Questions

| Question | Belongs to |
| --- | --- |
| Is three seconds the right time to cancel for a senior, or too slow for others? | A session with a senior user |

## Recommendations

- **Keep:** the back rule, SOS from anywhere, voice staying on.
- **Improve:** design the family journeys before their screens.
- **Consider, before real accounts:** a screen to enter the code, and voice and keypad
  in setup. The handoff leaves both out, so this is for the owner's read-through.
- **Remove:** nothing.

## Proposals, not confirmed by the owner

Worked out by the owner's proxy and mediator, which are AI agents (EVD-015, EVD-020, EVD-038).

- **Sharing in the family:** each person chooses which relatives see their documents, and
  new ones then arrive by themselves (KC-275). What has reached a relative's phone
  cannot be guaranteed to disappear (KC-277).
- **Setting up:** sign in, use the phone's own lock, and learn voice and numbers. There is
  no Aadhaar OTP (KC-278).
- **A person without a phone:** one signed-in relative, the "keeper", looks after a
  profile for them (KC-175) and adds documents as they do their own
  (KC-246). This is not a sign-in of their own. A stand-in is named at the start,
  in case the keeper leaves or dies (KC-177).
- **Naming a nominee:** approved once, withdrawn at any time (KC-114).
- **Helping a parent start:** a son or daughter sets up on the parent's phone, and
  the parent approves with their own code (KC-120).
- **SOS while a relative's account is open:** still sends the logged-in user's
  details (KC-121), and the button and spoken question name the person
  (KC-122). A keeper can first choose the person they look after (KC-178).
- **Once there is a lock:** the signed-in person's emergency screen opens without
  unlocking Vault (KC-139).

## Confidence Level

**Fact (95%) for today's journeys**, on sample content and, by voice, on one phone.
**Inference (62%) for the family journeys**, which have rules from the owner but
steps only from the proxy.
