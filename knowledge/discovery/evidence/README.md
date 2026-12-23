# Evidence Log: Vault

What we know about this project, how sure we are, and where each fact came
from. The rules are in `OV-000`
(`.oriveda-framework/knowledge/discovery/OV-000-knowledge-acquisition.md`) and
the entry format is in `.oriveda-framework/.oriveda/schemas/evidence.schema.yaml`.

New evidence is added at the end with the next `EVD-` number. Entries are never
renumbered or deleted; a claim that has been replaced points to its successor
with `superseded_by`. The people, documents and phone numbers in the app are
sample data from the handoff.

## EVD-001

```yaml
id: EVD-001
type: vision
source: "vault_handoff/README.md"
received: 2026-12-23
summary: "Design and product handoff for \"Personal & Family Digital Vault\": purpose, users, design tokens, eight screens, the number-access layer, state, data and integration notes. It says it wins over the HTML prototype where they disagree."
pipeline: "vision docs"
processed: true
claims:
  - id: KC-001
    statement: "The product is a document and emergency-information app for Indian households."
    status: fact
    confidence: 100
    evidence_ids: [EVD-001]
    investigation: business-vision
  - id: KC-002
    statement: "The handoff names two users: a person of about 25-40 who sets the app up and also manages their parents' papers, and senior citizens, who are first-class users."
    status: fact
    confidence: 100
    evidence_ids: [EVD-001]
    investigation: business-vision
  - id: KC-003
    statement: "The handoff requires every screen to be operable by voice or by typing a number, and calls this the core of the product."
    status: fact
    confidence: 100
    evidence_ids: [EVD-001]
    investigation: business-vision
  - id: KC-004
    statement: "The handoff calls the app offline-first, with bundled fonts recommended and routes that work with no network."
    status: fact
    confidence: 100
    evidence_ids: [EVD-001]
    investigation: business-vision
    notes: "Non-functional requirement: availability."
  - id: KC-005
    statement: "The handoff sets an accessibility floor: targets of at least 44 dp, and body text that follows the system text size up to 1.3x without clipping."
    status: fact
    confidence: 100
    evidence_ids: [EVD-001]
    investigation: business-vision
    notes: "Non-functional requirement: accessibility."
  - id: KC-006
    statement: "The handoff specifies eight screens: onboarding (three steps), home, category, document record, emergency profile, my information, nearby services and route detail."
    status: fact
    confidence: 100
    evidence_ids: [EVD-001]
    investigation: feature-inventory
  - id: KC-007
    statement: "The handoff names four outside integrations to stub: DigiLocker, Google Drive, Parivahan (through DigiLocker), and SMS for the SOS action. Phone calls go through the dialler."
    status: fact
    confidence: 100
    evidence_ids: [EVD-001]
    investigation: feature-inventory
  - id: KC-008
    statement: "Back from a document goes to its category, or to home if it was opened from Recents. Back from a route goes to Nearby. Everything else goes back to home, and Android back follows the same rule."
    status: fact
    confidence: 100
    evidence_ids: [EVD-001]
    investigation: user-journeys
  - id: KC-009
    statement: "The handoff specifies Flutter as the implementation technology."
    status: fact
    confidence: 100
    evidence_ids: [EVD-001]
    investigation: technical-architecture
    superseded_by: KC-050
  - id: KC-010
    statement: "The handoff says the listening panel closes once a confirmed command has run."
    status: fact
    confidence: 100
    evidence_ids: [EVD-001]
    investigation: hidden-business-rules
    superseded_by: KC-051
  - id: KC-011
    statement: "The handoff says every matched command, calls and SOS included, runs by itself when the confirmation window (1900 ms by default) ends, unless cancelled."
    status: fact
    confidence: 100
    evidence_ids: [EVD-001]
    investigation: hidden-business-rules
    superseded_by: KC-052
  - id: KC-012
    statement: "Numbers are positional per screen, start at 1, are recomputed on every navigation and filter change, and are never stored on a model. 0 is always Back."
    status: fact
    confidence: 100
    evidence_ids: [EVD-001]
    investigation: hidden-business-rules
  - id: KC-013
    statement: "The order of the emergency screen is deliberate and must not be rearranged: location, operator script, send action, contacts, services."
    status: fact
    confidence: 100
    evidence_ids: [EVD-001]
    investigation: hidden-business-rules
```

## EVD-002

```yaml
id: EVD-002
type: other
source: "vault_handoff/seed_data.json"
received: 2026-12-23
summary: "Sample content for the demo build: one user, 6 categories, 16 documents, 3 contacts, 3 services, 6 places with routes, 5 information groups, on-screen copy and default preferences."
pipeline: "database schema"
processed: true
claims:
  - id: KC-014
    statement: "The seed holds these record types: user, category, document, source, contact, emergency service, location, place with route steps, information group with items, and preferences."
    status: fact
    confidence: 100
    evidence_ids: [EVD-002]
    investigation: data-model
  - id: KC-015
    statement: "A document has an id, category, title, issuer, number, validity, source and offline status. It has no field saying whose document it is."
    status: fact
    confidence: 100
    evidence_ids: [EVD-002]
    investigation: data-model
  - id: KC-016
    statement: "The 16 documents come from DigiLocker (9), Google Drive (6) and a direct upload (1)."
    status: fact
    confidence: 100
    evidence_ids: [EVD-002]
    investigation: data-model
  - id: KC-017
    statement: "Document validity is display text in mixed forms (\"42 DAYS LEFT\", \"11 MAR 2027\", \"2041 · DUE 04 OCT\"), not dates, so the app cannot work out expiry from it."
    status: fact
    confidence: 100
    evidence_ids: [EVD-002]
    investigation: technical-debt
  - id: KC-018
    statement: "The seed contains one user record, while its home line says \"3 profiles\". Nothing in the seed describes the other two."
    status: fact
    confidence: 100
    evidence_ids: [EVD-002]
    investigation: data-model
  - id: KC-019
    statement: "The product is meant to accept directly uploaded documents, because one sample document has the source UPLOADED."
    status: inference
    confidence: 75
    evidence_ids: [EVD-002]
    investigation: feature-inventory
    superseded_by: KC-063
    notes: "No upload screen or action is specified in EVD-001."
```

## EVD-003

```yaml
id: EVD-003
type: other
source: "vault_handoff/design/ (Vault Prototype.dc.html, Vault Explorations.dc.html, industry.css) and vault_handoff/design_system.md"
received: 2026-12-23
summary: "Clickable HTML prototype, three earlier layout directions for home and vault, and the \"Industry\" design system. The explorations were read as text only."
pipeline: "screenshots / mockups"
processed: true
claims:
  - id: KC-020
    statement: "Three directions were explored: 1a Index, 1b Plate and 1c Ledger. 1b is described there as the accessible default that reads well for a senior primary user."
    status: fact
    confidence: 100
    evidence_ids: [EVD-003]
    investigation: user-journeys
  - id: KC-021
    statement: "Direction 1b was the one developed into the prototype."
    status: inference
    confidence: 85
    evidence_ids: [EVD-003, EVD-001]
    investigation: user-journeys
    notes: "The home screen in EVD-001 matches 1b in structure and copy."
  - id: KC-022
    statement: "The explorations show family profiles in three ways: a Family tab (1a, 1b), and a profile switcher with four people and a People tab (1c)."
    status: fact
    confidence: 100
    evidence_ids: [EVD-003]
    investigation: domain-discovery
  - id: KC-023
    statement: "The handoff's navigation has no Family or People tab, and none of its eight screens covers family profiles."
    status: fact
    confidence: 95
    evidence_ids: [EVD-003, EVD-001]
    investigation: user-journeys
  - id: KC-024
    statement: "The design expected the vault to be locked, with the emergency area open without unlocking."
    status: inference
    confidence: 75
    evidence_ids: [EVD-003]
    investigation: hidden-business-rules
    notes: "Read from one line in direction 1a: \"Works offline · no unlock needed\". The handoff does not mention a lock."
  - id: KC-025
    statement: "The design intent is quiet security: no padlock icons, with trust carried by showing who issued each document."
    status: fact
    confidence: 95
    evidence_ids: [EVD-003]
    investigation: business-vision
```

## EVD-004

```yaml
id: EVD-004
type: repository
source: "VaultApp/ (working copy on 2026-12-23, not yet committed)"
received: 2026-12-23
summary: "The working app: bare React Native with TypeScript, its own speech module for iOS and Android, and Jest tests. Read directly; the test suite and type check were run the same day."
pipeline: "repository"
processed: true
claims:
  - id: KC-026
    statement: "App code is in VaultApp/src, split into screens, components, navigation, number-access, services, store, data, native and theme. Every screen folder except onboarding, which has no number access, keeps its spoken targets in a targets.ts file."
    status: fact
    confidence: 100
    evidence_ids: [EVD-004]
    investigation: repo-structure
  - id: KC-027
    statement: "Number access is a separate module: its core folder has the logic and its ui folder the panel, keypad and confirmation strip. Its core imports nothing from the rest of the app; its ui imports shared components and theme."
    status: fact
    confidence: 100
    evidence_ids: [EVD-004]
    investigation: repo-structure
  - id: KC-028
    statement: "There are 7 test suites with 176 tests, all passing on 2026-12-23, and the type check is clean. Most cover number access and whole-app flows."
    status: fact
    confidence: 100
    evidence_ids: [EVD-004]
    investigation: repo-structure
  - id: KC-029
    statement: "There is no CI configuration, and VaultApp/README.md is still the React Native template text."
    status: fact
    confidence: 100
    evidence_ids: [EVD-004]
    investigation: technical-debt
  - id: KC-030
    statement: "The project had no version control until 2026-12-23, and nothing has been committed yet, so there is no history to recover from."
    status: fact
    confidence: 100
    evidence_ids: [EVD-004]
    investigation: technical-debt
    superseded_by: KC-078
  - id: KC-031
    statement: "All eight screens in the handoff exist in the app, along with a search that filters documents and a splash screen."
    status: fact
    confidence: 95
    evidence_ids: [EVD-004, EVD-001]
    investigation: feature-inventory
  - id: KC-032
    statement: "The app uses React Native 0.89.1, React 19.3, TypeScript, React Navigation native stack, zustand for state and AsyncStorage for one flag."
    status: fact
    confidence: 100
    evidence_ids: [EVD-004]
    investigation: technical-architecture
  - id: KC-033
    statement: "Speech is handled by the project's own native module, VaultSpeech, written in Kotlin for Android and Objective-C++ for iOS, using the locale en-IN only."
    status: fact
    confidence: 100
    evidence_ids: [EVD-004]
    investigation: technical-architecture
  - id: KC-034
    statement: "Aadhaar OTP, DigiLocker, Drive, Parivahan, calls and SMS sit behind small service interfaces, and every one is a stub that does nothing."
    status: fact
    confidence: 100
    evidence_ids: [EVD-004]
    investigation: technical-architecture
  - id: KC-035
    statement: "App code makes no network requests of its own and has no backend. All content comes from the bundled seed_data.json."
    status: fact
    confidence: 95
    evidence_ids: [EVD-004]
    investigation: technical-architecture
  - id: KC-036
    statement: "Only \"setup finished\" is saved between launches. Linked sources, offline marks, the nearby filter and preferences are lost when the app closes."
    status: fact
    confidence: 100
    evidence_ids: [EVD-004]
    investigation: data-model
  - id: KC-037
    statement: "The app's data types mirror the seed file, and no type for a person or profile exists."
    status: fact
    confidence: 95
    evidence_ids: [EVD-004, EVD-002]
    investigation: data-model
  - id: KC-038
    statement: "No domain or integration events exist in the code; actions call services and update state directly."
    status: fact
    confidence: 90
    evidence_ids: [EVD-004]
    investigation: domain-discovery
  - id: KC-039
    statement: "Likely domains are documents, sources and linking, emergency, personal information, nearby and routing, and number access. Family profiles would be another."
    status: inference
    confidence: 65
    evidence_ids: [EVD-004, EVD-001, EVD-003]
    investigation: domain-discovery
    notes: "A reading of screen and data groupings; to be discussed, not settled."
  - id: KC-040
    statement: "Spoken words must match a label from the start of a word and be at least three letters long, or be a whole two-letter word. Typed text may match any part of a label."
    status: fact
    confidence: 100
    evidence_ids: [EVD-004]
    investigation: hidden-business-rules
  - id: KC-041
    statement: "A spoken number that is not on screen is a miss: the app does not try the recogniser's other guesses."
    status: fact
    confidence: 100
    evidence_ids: [EVD-004]
    investigation: hidden-business-rules
  - id: KC-042
    statement: "A call or SOS question is dropped after 15 seconds without an answer, and only the recogniser's best guess counts as an answer."
    status: fact
    confidence: 100
    evidence_ids: [EVD-004]
    investigation: hidden-business-rules
  - id: KC-043
    statement: "Only calling and sending need a \"yes\". Sharing a document runs when the confirmation window ends; today it only shows a message."
    status: fact
    confidence: 100
    evidence_ids: [EVD-004]
    investigation: hidden-business-rules
  - id: KC-044
    statement: "Pressing a call or send button directly with a finger acts at once, with no question."
    status: fact
    confidence: 100
    evidence_ids: [EVD-004]
    investigation: hidden-business-rules
  - id: KC-045
    statement: "The location, coordinates and nearest hospital sent by SOS are fixed sample text. The app does not read the phone's position."
    status: fact
    confidence: 100
    evidence_ids: [EVD-004]
    investigation: technical-debt
  - id: KC-046
    statement: "The app has no lock, sign-in, encryption or screenshot protection. Revealing personal information takes one tap."
    status: fact
    confidence: 95
    evidence_ids: [EVD-004]
    investigation: technical-debt
    notes: "Harmless with sample data; blocks real documents."
  - id: KC-047
    statement: "The preferences alwaysShowNumbers and readbackMs exist, but no screen lets a user change them."
    status: fact
    confidence: 100
    evidence_ids: [EVD-004]
    investigation: technical-debt
  - id: KC-048
    statement: "The Android release build is signed with the debug key, and the iOS bundle id is still the template one (org.reactjs.native.example)."
    status: fact
    confidence: 100
    evidence_ids: [EVD-004]
    investigation: technical-debt
  - id: KC-049
    statement: "When on-device recognition is unavailable, the app falls back to the phone's default recogniser. On iOS the permission text says audio is then sent to Apple."
    status: fact
    confidence: 90
    evidence_ids: [EVD-004]
    investigation: technical-debt
    notes: "Relevant to privacy and to the offline requirement."
```

## EVD-005

```yaml
id: EVD-005
type: conversation
source: "Owner's instructions while the app was being built, up to 2026-12-23"
received: 2026-12-23
summary: "Decisions the owner made step by step. Several replace what the handoff says."
pipeline: "vision docs / conversation"
processed: true
claims:
  - id: KC-050
    statement: "The owner chose React Native, set up with its CLI, in place of Flutter."
    status: fact
    confidence: 100
    evidence_ids: [EVD-005]
    investigation: technical-architecture
  - id: KC-051
    statement: "Voice mode, once on, stays on across the whole app until it is closed, and tab names work from any screen."
    status: fact
    confidence: 100
    evidence_ids: [EVD-005]
    investigation: hidden-business-rules
  - id: KC-052
    statement: "Calls and SOS started by voice or keypad need a spoken \"yes\" or a tap on YES. Silence never counts as consent."
    status: fact
    confidence: 100
    evidence_ids: [EVD-005]
    investigation: hidden-business-rules
  - id: KC-053
    statement: "The app waits for its spoken confirmation to finish before acting."
    status: fact
    confidence: 100
    evidence_ids: [EVD-005]
    investigation: hidden-business-rules
  - id: KC-054
    statement: "The owner requires number access to be its own tested module, and the outside services to be stubbed."
    status: fact
    confidence: 100
    evidence_ids: [EVD-005]
    investigation: technical-architecture
  - id: KC-055
    statement: "The owner decided that the home search filters documents, saving offline updates the document's row, and nearby filters can be chosen by voice."
    status: fact
    confidence: 100
    evidence_ids: [EVD-005]
    investigation: feature-inventory
  - id: KC-056
    statement: "The app's name on the phone is \"Vault\", with an icon and splash made from the owner's image."
    status: fact
    confidence: 100
    evidence_ids: [EVD-005]
    investigation: business-vision
```

## EVD-006

```yaml
id: EVD-006
type: other
source: "Tests on one Android phone on 2026-12-23: the app's voice log (counts and timings only, never words) and the owner's reports"
received: 2026-12-23
summary: "Real use of voice on a phone, after a fault in which speech was not recognised at all."
pipeline: "analytics"
processed: true
claims:
  - id: KC-057
    statement: "On that phone, opening things by voice and switching tabs work, by the owner's report."
    status: fact
    confidence: 95
    evidence_ids: [EVD-006]
    investigation: user-journeys
  - id: KC-058
    statement: "Saying \"police\" then \"no\" closed the question and did not go ahead with the call, by the owner's report."
    status: fact
    confidence: 95
    evidence_ids: [EVD-006]
    investigation: user-journeys
  - id: KC-059
    statement: "Saying \"police\" then \"yes\" is accepted on that phone."
    status: inference
    confidence: 70
    evidence_ids: [EVD-006]
    investigation: user-journeys
    notes: "The log timing fits an accepted answer, but it cannot show which word, and the owner has not confirmed it."
  - id: KC-060
    statement: "On that phone the on-device recogniser heard almost nothing through its own microphone access, and worked once the app recorded the sound and passed it in."
    status: fact
    confidence: 90
    evidence_ids: [EVD-006, EVD-004]
    investigation: technical-architecture
  - id: KC-061
    statement: "Voice has been tried by a person on one Android phone only. No real iPhone, no second Android phone and no senior user has been tested."
    status: fact
    confidence: 95
    evidence_ids: [EVD-006, EVD-005]
    investigation: technical-debt
```

## EVD-007

```yaml
id: EVD-007
type: conversation
source: "Owner's answers to the open gaps, 2026-12-23"
received: 2026-12-23
summary: "Answers about family profiles, real data, SOS and uploads, given in reply to the first version of this log."
pipeline: "vision docs / conversation"
processed: true
claims:
  - id: KC-062
    statement: "The app is a demo for now and will hold real documents later."
    status: fact
    confidence: 100
    evidence_ids: [EVD-007]
    investigation: business-vision
  - id: KC-063
    statement: "Documents come from accounts the user connects, such as Drive and DigiLocker. No upload screen is needed."
    status: fact
    confidence: 100
    evidence_ids: [EVD-007]
    investigation: feature-inventory
    notes: "The sample data still has one document marked UPLOADED (the property tax receipt)."
  - id: KC-064
    statement: "SOS sends the details of the logged-in user."
    status: fact
    confidence: 100
    evidence_ids: [EVD-007]
    investigation: hidden-business-rules
  - id: KC-065
    statement: "Family members each have their own account, and linked members can open each other's."
    status: fact
    confidence: 100
    evidence_ids: [EVD-007]
    investigation: user-journeys
  - id: KC-066
    statement: "Only an account's owner can edit it. Other family members can only view it."
    status: fact
    confidence: 100
    evidence_ids: [EVD-007]
    investigation: hidden-business-rules
    superseded_by: KC-075
  - id: KC-067
    statement: "The product needs accounts with sign-in, and a family link between accounts that gives view-only access."
    status: inference
    confidence: 80
    evidence_ids: [EVD-007, EVD-004]
    investigation: domain-discovery
    notes: "Follows from the owner's answers. The app has neither today."
  - id: KC-068
    statement: "A son or daughter could not connect sources or change details in a parent's account, which conflicts with the handoff's aim of managing parents' papers."
    status: inference
    confidence: 70
    evidence_ids: [EVD-007, EVD-001]
    investigation: user-journeys
    superseded_by: KC-075
    notes: "Follows from combining the two rules. The owner had not been asked at this point."
  - id: KC-069
    statement: "No other evidence exists: no PRD, Figma file, recordings or user feedback."
    status: fact
    confidence: 100
    evidence_ids: [EVD-007]
    investigation: business-vision
```

## EVD-008

```yaml
id: EVD-008
type: repository
source: "VaultApp/ (imports and tests counted by script, 2026-12-23)"
received: 2026-12-23
summary: "A second pass over the code for the repo-structure investigation: which folders import which, circular imports, and where the tests are."
pipeline: "repository"
processed: true
claims:
  - id: KC-070
    statement: "The app has 80 TypeScript source files (about 5,000 lines) with no circular imports, and no screen imports another screen."
    status: fact
    confidence: 100
    evidence_ids: [EVD-008]
    investigation: repo-structure
    notes: "Test files are not counted."
  - id: KC-071
    statement: "Of the 176 tests, 139 cover number access and 28 cover whole-app flows. The other 9 cover the back rule and search."
    status: fact
    confidence: 100
    evidence_ids: [EVD-008]
    investigation: repo-structure
  - id: KC-072
    statement: "The native speech code, about 890 lines of Kotlin and Objective-C++, has no automated tests."
    status: fact
    confidence: 100
    evidence_ids: [EVD-008]
    investigation: technical-debt
  - id: KC-073
    statement: "Screens import the sample data directly as fixed values. There is no layer between them where loading, errors or a different person's data could come in."
    status: fact
    confidence: 100
    evidence_ids: [EVD-008]
    investigation: repo-structure
  - id: KC-074
    statement: "Two pairs of folders depend on each other: components with number-access/ui, and navigation with screens. No individual files form a loop."
    status: fact
    confidence: 100
    evidence_ids: [EVD-008]
    investigation: repo-structure
```

## EVD-009

```yaml
id: EVD-009
type: conversation
source: "Owner's review of the first investigation and answers about family access, 2026-12-23"
received: 2026-12-23
summary: "The owner confirmed the repo-structure investigation, asked for nominee options, and said what family members can see."
pipeline: "vision docs / conversation"
processed: true
claims:
  - id: KC-075
    statement: "An owner can name a nominee who may manage their account. Other linked family members can only view it."
    status: fact
    confidence: 100
    evidence_ids: [EVD-009]
    investigation: hidden-business-rules
    notes: "The owner asked for \"nominee options\" in reply to a suggestion that one trusted person could be allowed to manage an account."
  - id: KC-076
    statement: "Linked family members can see every detail in each other's accounts, including the hidden personal details such as ID and insurance numbers."
    status: fact
    confidence: 100
    evidence_ids: [EVD-009]
    investigation: hidden-business-rules
  - id: KC-077
    statement: "The owner confirmed that the repo-structure investigation matches their view of the project."
    status: fact
    confidence: 100
    evidence_ids: [EVD-009]
    investigation: repo-structure
```

## EVD-010

```yaml
id: EVD-010
type: repository
source: "Commit 41e0c5b, 2026-12-23"
received: 2026-12-23
summary: "The project's first commit."
pipeline: "repository"
processed: true
claims:
  - id: KC-078
    statement: "The project has its first commit (41e0c5b): the app, the handoff, the framework and the evidence log. It exists only on one Mac, with no remote copy."
    status: fact
    confidence: 100
    evidence_ids: [EVD-010]
    investigation: repo-structure
```

## EVD-011

```yaml
id: EVD-011
type: conversation
source: "Owner's review of the Business Vision draft, 2026-12-23"
received: 2026-12-23
summary: "The owner confirmed the one-sentence vision, explained when a nominee can act, and left pricing open."
pipeline: "vision docs / conversation"
processed: true
claims:
  - id: KC-079
    statement: "The owner confirmed the vision: \"Vault keeps an Indian family's documents and emergency details in one place, where every member, including the oldest, can reach them by voice or by number.\""
    status: fact
    confidence: 100
    evidence_ids: [EVD-011]
    investigation: business-vision
  - id: KC-080
    statement: "A nominee can manage an account while its owner is alive, with the owner's approval."
    status: fact
    confidence: 100
    evidence_ids: [EVD-011, EVD-009]
    investigation: hidden-business-rules
  - id: KC-081
    statement: "A nominee also takes over after the owner's death."
    status: inference
    confidence: 85
    evidence_ids: [EVD-011]
    investigation: hidden-business-rules
    notes: "The owner said \"even when the owner is alive\", which implies this but does not state it."
  - id: KC-082
    statement: "Whether Vault will be free or paid is not decided yet."
    status: fact
    confidence: 100
    evidence_ids: [EVD-011]
    investigation: business-vision
```

## EVD-012

```yaml
id: EVD-012
type: repository
source: "VaultApp/ at commit bb6df8d (features read in code, 2026-12-23)"
received: 2026-12-23
summary: "A pass over every screen to see what each feature really does, for the feature-inventory investigation."
pipeline: "repository"
processed: true
claims:
  - id: KC-083
    statement: "Sources can be linked only during setup. The setup screen says \"you can add them later\", but no later screen offers it."
    status: fact
    confidence: 100
    evidence_ids: [EVD-012]
    investigation: feature-inventory
  - id: KC-084
    statement: "Linking a source changes only its label. All 16 sample documents are shown whether or not anything is linked."
    status: fact
    confidence: 100
    evidence_ids: [EVD-012]
    investigation: feature-inventory
  - id: KC-085
    statement: "Search finds documents by title, issuer, number or category name, and every typed word must match."
    status: fact
    confidence: 100
    evidence_ids: [EVD-012]
    investigation: feature-inventory
  - id: KC-086
    statement: "Viewing, sharing and navigating only show a message. The document preview is a placeholder, and saving offline only updates the row's text."
    status: fact
    confidence: 100
    evidence_ids: [EVD-012]
    investigation: feature-inventory
  - id: KC-087
    statement: "The stubs report success for things that did not happen: \"Calling 100\", \"Location and details sent to 3 contacts\" and \"Saved to this phone\"."
    status: fact
    confidence: 100
    evidence_ids: [EVD-012]
    investigation: technical-debt
    notes: "Expected in a demo; dangerous if anyone relies on it in an emergency."
  - id: KC-088
    statement: "The date, last-synced time, \"3 profiles\" and Recently opened list on home are fixed sample text."
    status: fact
    confidence: 100
    evidence_ids: [EVD-012]
    investigation: feature-inventory
  - id: KC-089
    statement: "The app has no reminders for expiring documents, though the sample shows two with 42 and 18 days left. An early design had a \"Needs attention\" list."
    status: fact
    confidence: 100
    evidence_ids: [EVD-012, EVD-002, EVD-003]
    investigation: feature-inventory
  - id: KC-090
    statement: "The Vault tab opens the Identity category. No screen lists all documents."
    status: fact
    confidence: 100
    evidence_ids: [EVD-012]
    investigation: feature-inventory
  - id: KC-091
    statement: "The map is a drawing with six stored places, and routes are stored text. The app does not use the phone's position."
    status: fact
    confidence: 100
    evidence_ids: [EVD-012]
    investigation: feature-inventory
  - id: KC-092
    statement: "There are no screens for signing in, family links, nominees or settings."
    status: fact
    confidence: 100
    evidence_ids: [EVD-012]
    investigation: feature-inventory
```

## Investigation coverage

| Investigation | Claims | Weakest | State |
| --- | --- | --- | --- |
| `repo-structure` | 9 | 100 | Approved: `DISC-REPO-STRUCTURE`. |
| `business-vision` | 11 | 95 | Approved: `DISC-BUSINESS-VISION`. |
| `feature-inventory` | 15 | 75 | Drafted in `DISC-FEATURE-INVENTORY`, waiting for review. |
| `user-journeys` | 9 | 70 | Family access and nominees are decided; how links and nominees start and end is not. |
| `data-model` | 6 | 95 | Clear for one person. Accounts and family links are decided but not modelled. |
| `domain-discovery` | 4 | 65 | Thin: the domain list (KC-039) is an inference. Checked for domain events: none exist (KC-038). |
| `technical-architecture` | 8 | 90 | Ready to draft. Non-functional requirements known: offline and accessibility. None found for performance or security. |
| `hidden-business-rules` | 19 | 75 | Ready to draft. |
| `technical-debt` | 11 | 90 | Ready to draft. |
| `recommendations` | 0 | n/a | Gap on purpose: it sums up the other nine, so it comes last. |

## Open gaps, most blocking first

1. **Nominees after death.** A nominee helps while the owner is alive, with the
   owner's approval (KC-080). Taking over after the owner's death seems
   intended (KC-081), but how the app would learn of it is not known.
   *Would close it:* a few sentences.
2. **Family links.** Not known: how two people link accounts, and how a link or a
   nominee's access ends.
   *Would close it:* a few sentences or a sketch.
3. **Real integrations.** No API documents or partner access for DigiLocker,
   Drive or Parivahan have been supplied; all are stubs (KC-034).
   *Would close it:* any access or API documents, before the demo becomes real.
4. **Real users.** No recording or feedback from a senior user exists
   (KC-061, KC-069).
   *Would close it:* one short session or recording.

**Closed on 2026-12-23 by `EVD-007`:** what family profiles are, whose details SOS
sends, uploads, and whether real documents will be stored.
Also closed, by `EVD-009`: who can help a parent, and what relatives can see.

Because real documents will be stored later, the missing lock and encryption (KC-046) and the fixed SOS location
(KC-045) must be dealt with before any real document goes in.

## Entry check (`OV-000` section 4)

- [x] At least one evidence item is logged.
- [x] Nine areas have fact or inference claims, and `recommendations` has an
      explicit gap entry.
- [x] Gaps that would change the conclusions have been raised with the owner.
