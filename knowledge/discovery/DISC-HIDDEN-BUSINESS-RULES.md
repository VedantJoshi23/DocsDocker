---
id: DISC-HIDDEN-BUSINESS-RULES
title: Vault — Hidden Business Rules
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
  - DISC-USER-JOURNEYS
  - DISC-FEATURE-INVENTORY
related_domains: []
related_features: []
related_decisions: []
tags:
  - discovery
  - hidden-business-rules
risk: Medium
complexity: Medium
---

# Hidden Business Rules

Claim numbers (`KC-`) refer to the [evidence log](evidence/README.md). A
"nominee" here is someone an account's owner approves to manage it, not a bank
nominee (KC-101).

## Purpose

To write down the rules Vault follows that a new developer or designer would not
guess, so they are kept on purpose and not broken by accident.

## Observed Facts

**Numbers**

1. Numbers belong to positions on the current screen, start at 1, change with every
   screen and filter, and are never stored (KC-012).
2. 0 always means back (KC-012).
3. A single digit or number word is only ever a position, never part of a name.
   Longer digits must match a whole number (KC-151).

**Listening**

4. Voice stays on until closed (KC-051).
5. Spoken words must match from the start of a word (KC-040).
6. If the best guess matches nothing, the recogniser's other guesses are tried in
   order, as the owner asked (KC-157). Numbers are the exception: one that is not on
   screen is simply a miss (KC-041).
7. If the microphone is refused or voice keeps failing, the keypad opens
   (KC-150).

**Acting**

8. Every command is read back first, and runs when the read-back ends unless
   cancelled. Sharing is included (KC-043). The app waits for the spoken confirmation
   to finish (KC-053).
9. While an ordinary command waits, the microphone is off. Only CANCEL, or a keypad
   entry that matches nothing, stops it (KC-147).
10. Changing screen, changing the list or leaving the app cancels it too
    (KC-148).

**Calls and SOS**

11. Started by voice or keypad, they need a spoken "yes" or a tap on YES. Silence is
    never consent (KC-052).
12. The question closes after 15 seconds, and only the best guess counts as an answer
    (KC-042).
13. Pressing the button directly acts at once (KC-160).
14. The order of the emergency screen is fixed (KC-013).

**Privacy**

15. Personal details are masked until opened, and masked again on leaving
    (KC-100, KC-149).

**Accounts, set by the owner but not built**

16. SOS sends the logged-in user's details (KC-064).
17. Relatives see every detail but edit nothing (KC-076, KC-075).
18. Only the owner decides who manages their account (KC-080).
19. Documents arrive only from connected accounts (KC-063).

## Interpretation

- **For calls and SOS: when unsure, do nothing.** It suits an app that can call the
  police. Other commands go ahead unless cancelled.
- **Rule 13 is the exception.** It trusts a deliberate press. It was explained to the
  owner, who has used the app since and not objected.
- **Sharing does not follow the same idea yet.** By voice it runs when the read-back
  ends (KC-043). That is harmless while it only shows a message.

## Hidden Assumptions

- That a wrong action is always worse than no action. In an emergency, a missed
  "yes" also costs time.
- That 15 seconds is long enough for a frightened or elderly person. It has not been
  tested.

## Strengths

- The rules for calls are careful, consistent and covered by automated tests.
- The owner has tried "no" on a phone, and it worked (KC-058).

## Weaknesses

- Most of these rules lived only in code and conversation until now.
- The handoff still states two rules the owner has replaced: that the panel closes
  after each command, and that calls and SOS run unless cancelled.
- **The app asks "Cancel?" and does not listen for the answer** (KC-155).

## Questions

| Question | Belongs to |
| --- | --- |
| Is 15 seconds right for seniors? | A session with a senior user |
| Should relatives be able to share someone else's document (KC-125)? | This investigation (owner), when accounts are designed |

## Recommendations

- **Keep:** all of the rules above. The candidates for the Constitution are listed in
  `DISC-RECOMMENDATIONS`.
- **Improve:** let people cancel by voice; make real sharing follow the same rule as
  calls (proposal, KC-135).
- **Remove:** nothing.

## Proposals, not confirmed by the owner

Worked out by the owner's proxy and mediator, which are AI agents (EVD-015).

- Sharing by voice or keypad needs a "yes" (KC-135).
- Real calls and SOS are never connected while a sample address is shown
  (KC-137).
- What relatives see includes financial references (KC-130).

## Confidence Level

**Fact (95%)** for the rules themselves. **Inference (75%)** that "when unsure, do
nothing" is the intent behind those for calls and SOS.
