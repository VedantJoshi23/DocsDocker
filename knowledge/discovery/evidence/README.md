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
    superseded_by: KC-320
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
    superseded_by: KC-207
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
    superseded_by: KC-093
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
    superseded_by: KC-387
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
    superseded_by: KC-222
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
    notes: "What relatives can open is limited to documents and emergency details. See KC-195."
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
    superseded_by: KC-195
    notes: "Conflicts with the owner's later answer (KC-166). Until they settle it, the working default is documents only."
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
    superseded_by: KC-163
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
    superseded_by: KC-113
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
    superseded_by: KC-205
  - id: KC-084
    statement: "Linking a source changes only its label. All 16 sample documents are shown whether or not anything is linked."
    status: fact
    confidence: 100
    evidence_ids: [EVD-012]
    investigation: feature-inventory
    superseded_by: KC-094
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
    superseded_by: KC-190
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

## EVD-013

```yaml
id: EVD-013
type: repository
source: "VaultApp/ at commit 26fca75, vault_handoff/README.md, seed_data.json and Vault Explorations.dc.html, read again on 2026-12-23"
received: 2026-12-23
summary: "A second reading, after an audit found errors and gaps in this log."
pipeline: "repository"
processed: true
claims:
  - id: KC-093
    statement: "The SOS screen shows a fixed sample address, coordinates, accuracy (\"last fix 9:14 am\") and nearest hospital under \"Where you are — read this out\". SOS would send the address, landmark, coordinates and operator lines. The app does not read the phone's position."
    status: fact
    confidence: 100
    evidence_ids: [EVD-013]
    investigation: hidden-business-rules
    superseded_by: KC-191
  - id: KC-094
    statement: "Linking a source changes only its label and the summary line on the setup screen. All 16 sample documents are shown whether or not anything is linked."
    status: fact
    confidence: 100
    evidence_ids: [EVD-013]
    investigation: feature-inventory
    superseded_by: KC-206
  - id: KC-095
    statement: "By keypad alone, My information, Nearby and the nearby filters cannot be reached, and search results after the ninth cannot be chosen. The handoff calls the keypad \"the guaranteed path\"."
    status: fact
    confidence: 100
    evidence_ids: [EVD-013, EVD-001]
    investigation: feature-inventory
    superseded_by: KC-203
  - id: KC-096
    statement: "Only the Aadhaar OTP, linking, calls and SMS have a service interface. Viewing, sharing and navigating do not, and the source interface can link and unlink but not fetch documents."
    status: fact
    confidence: 100
    evidence_ids: [EVD-013]
    investigation: technical-architecture
  - id: KC-097
    statement: "\"Send OTP\" moves on without a screen to enter the code, and \"Use mobile number instead\" only skips ahead. The handoff has no code screen either."
    status: fact
    confidence: 100
    evidence_ids: [EVD-013, EVD-001]
    investigation: feature-inventory
  - id: KC-098
    statement: "No screen lets a user edit their personal details or emergency contacts."
    status: fact
    confidence: 100
    evidence_ids: [EVD-013]
    investigation: feature-inventory
  - id: KC-099
    statement: "The handoff asks for a real offline map of Ahmedabad West. The app has none, though the screen says \"OFFLINE PACK 42 MB\"."
    status: fact
    confidence: 100
    evidence_ids: [EVD-013, EVD-001, EVD-002]
    investigation: feature-inventory
    superseded_by: KC-214
  - id: KC-100
    statement: "The handoff makes privacy promises: \"Nothing is copied without your consent\", consent before sharing, and personal details masked until revealed."
    status: fact
    confidence: 100
    evidence_ids: [EVD-013, EVD-001, EVD-002]
    investigation: business-vision
    notes: "Non-functional requirement: privacy."
  - id: KC-101
    statement: "The sample data already uses \"Nominee\" in the banking sense: a financial reference naming Meera Sharma."
    status: fact
    confidence: 100
    evidence_ids: [EVD-013, EVD-002]
    investigation: data-model
  - id: KC-102
    statement: "Early direction 1c shows four profiles: Mine, Amma, Appa and Aarav."
    status: fact
    confidence: 100
    evidence_ids: [EVD-013, EVD-003]
    investigation: user-journeys
  - id: KC-103
    statement: "With voice left on, sound may go to Apple or to Android's default recogniser for as long as it stays on, wherever on-device recognition is unavailable."
    status: inference
    confidence: 85
    evidence_ids: [EVD-013]
    investigation: technical-debt
    notes: "Follows from KC-049 and KC-051 together."
```

## EVD-014

```yaml
id: EVD-014
type: conversation
source: "Owner's messages on 2026-12-23 that this log had missed, with what they replied to"
received: 2026-12-23
summary: "Earlier decisions, how far one approval reached, the GitHub repository, and how open questions are now settled."
pipeline: "vision docs / conversation"
processed: true
claims:
  - id: KC-104
    statement: "The route screen shows one travel time, labelled CAB, until real walking times exist."
    status: fact
    confidence: 100
    evidence_ids: [EVD-014]
    investigation: feature-inventory
    notes: "The handoff asked for ON FOOT as well."
  - id: KC-105
    statement: "The app remembers that setup is finished and does not show it again."
    status: fact
    confidence: 100
    evidence_ids: [EVD-014]
    investigation: hidden-business-rules
  - id: KC-106
    statement: "The owner asked for a \"yes\" before calls because someone nearby could trigger one by voice. They were then told that a direct press goes straight ahead, and have not objected."
    status: fact
    confidence: 95
    evidence_ids: [EVD-014]
    investigation: hidden-business-rules
    superseded_by: KC-160
  - id: KC-107
    statement: "The owner's \"vision is right\" answered a question about the one-sentence vision. The rest of the Business Vision document has not been reviewed by them."
    status: fact
    confidence: 100
    evidence_ids: [EVD-014]
    investigation: business-vision
  - id: KC-108
    statement: "The owner created a public GitHub repository, VedantJoshi23/DocsDocker, and asked for the project to be pushed there. The push is waiting for their sign-in."
    status: fact
    confidence: 100
    evidence_ids: [EVD-014]
    investigation: repo-structure
    superseded_by: KC-163
  - id: KC-109
    statement: "The owner asked that a subagent act as their proxy, a second mediate, documents be changed from the result, and questions reach them only as a last resort."
    status: fact
    confidence: 100
    evidence_ids: [EVD-014]
    investigation: recommendations
```

## EVD-015

```yaml
id: EVD-015
type: other
source: "Owner's proxy and mediator (AI agents), NOT the owner, 2026-12-23"
received: 2026-12-23
summary: "Answers to open questions, worked out from the owner's words by one agent and settled by another. The owner has not confirmed any of them, so none may be scored as fact or listed as an observed fact."
pipeline: "conversation"
processed: true
claims:
  - id: KC-110
    statement: "Recommended, not requested: a quiet line in the app for documents near expiry. This needs validity stored as real dates."
    status: assumption
    confidence: 57
    evidence_ids: [EVD-015]
    investigation: feature-inventory
    superseded_by: KC-281
  - id: KC-111
    statement: "Hindi is the next language to test for voice."
    status: inference
    confidence: 72
    evidence_ids: [EVD-015, EVD-001]
    investigation: feature-inventory
  - id: KC-112
    statement: "Gujarati may follow, if real users need it."
    status: assumption
    confidence: 45
    evidence_ids: [EVD-015]
    investigation: feature-inventory
  - id: KC-113
    statement: "The owner probably intends the nominee's role to continue after their death. Proof, access and legal standing are undecided."
    status: inference
    confidence: 65
    evidence_ids: [EVD-015, EVD-011]
    investigation: hidden-business-rules
    superseded_by: KC-187
  - id: KC-114
    statement: "The owner approves a nominee once, when naming them, and can withdraw it at any time."
    status: inference
    confidence: 65
    evidence_ids: [EVD-015, EVD-009, EVD-011]
    investigation: hidden-business-rules
  - id: KC-115
    statement: "The owner can see a list of the changes a nominee made."
    status: assumption
    confidence: 50
    evidence_ids: [EVD-015]
    investigation: hidden-business-rules
    superseded_by: KC-182
  - id: KC-116
    statement: "Both people must agree to a family link."
    status: inference
    confidence: 65
    evidence_ids: [EVD-015, EVD-007]
    investigation: user-journeys
    superseded_by: KC-173
  - id: KC-117
    statement: "One person invites and the other accepts. Either can end the link, which stops online access at once; saved copies go when that phone next connects."
    status: assumption
    confidence: 55
    evidence_ids: [EVD-015]
    investigation: user-journeys
    superseded_by: KC-174
  - id: KC-118
    statement: "There is one nominee at first, who can edit details, emergency contacts and sources."
    status: inference
    confidence: 65
    evidence_ids: [EVD-015, EVD-009]
    investigation: hidden-business-rules
    superseded_by: KC-180
  - id: KC-119
    statement: "A nominee may not share documents out or remove relatives. Linking relatives, naming a nominee and deleting the account stay with the owner."
    status: assumption
    confidence: 52
    evidence_ids: [EVD-015]
    investigation: hidden-business-rules
    superseded_by: KC-181
  - id: KC-120
    statement: "A son or daughter can help set up on the parent's phone, with the parent approving by their own code."
    status: inference
    confidence: 62
    evidence_ids: [EVD-015, EVD-001]
    investigation: user-journeys
  - id: KC-121
    statement: "SOS sends the logged-in user's details even while a relative's account is open."
    status: inference
    confidence: 85
    evidence_ids: [EVD-015, EVD-007]
    investigation: hidden-business-rules
  - id: KC-122
    statement: "The send button and the spoken question should name the person whose details will go."
    status: assumption
    confidence: 55
    evidence_ids: [EVD-015]
    investigation: hidden-business-rules
  - id: KC-123
    statement: "Categories and search are enough; no list of all documents is needed for now."
    status: inference
    confidence: 68
    evidence_ids: [EVD-015, EVD-001]
    investigation: feature-inventory
  - id: KC-124
    statement: "Share sends a copy through the phone's share sheet after consent. Navigate stays inside Vault, using stored routes."
    status: inference
    confidence: 72
    evidence_ids: [EVD-015, EVD-001]
    investigation: feature-inventory
    superseded_by: KC-252
  - id: KC-125
    statement: "Relatives with view-only access may not share someone else's document. Undecided."
    status: assumption
    confidence: 45
    evidence_ids: [EVD-015]
    investigation: hidden-business-rules
    superseded_by: KC-172
  - id: KC-126
    statement: "Before real documents, Vault needs sign-in, a lock, encryption, the phone's real location, working calls and SOS, consent for each link, a privacy-law and source-terms check, and a decision on speech leaving the phone."
    status: inference
    confidence: 78
    evidence_ids: [EVD-015, EVD-007, EVD-012]
    investigation: technical-architecture
    superseded_by: KC-250
  - id: KC-127
    statement: "Proposed measure of success: a senior opens a named document and reaches the emergency screen without help."
    status: assumption
    confidence: 45
    evidence_ids: [EVD-015]
    investigation: business-vision
  - id: KC-128
    statement: "\"3 profiles\" can stay as sample text in the demo. It must become a real count when family accounts exist, and never ship with real documents."
    status: inference
    confidence: 75
    evidence_ids: [EVD-015, EVD-001]
    investigation: feature-inventory
  - id: KC-129
    statement: "Family links join two people. Nobody sees others through someone else. A family group could be built on top later."
    status: inference
    confidence: 62
    evidence_ids: [EVD-015, EVD-007]
    investigation: domain-discovery
    superseded_by: KC-164
  - id: KC-130
    statement: "What relatives can see includes financial references."
    status: inference
    confidence: 85
    evidence_ids: [EVD-015, EVD-009]
    investigation: hidden-business-rules
    superseded_by: KC-171
  - id: KC-131
    statement: "Hiding single items from relatives is not in the first version."
    status: inference
    confidence: 62
    evidence_ids: [EVD-015, EVD-009]
    investigation: feature-inventory
    superseded_by: KC-171
  - id: KC-132
    statement: "Paper documents reach Vault by being scanned into Drive."
    status: inference
    confidence: 80
    evidence_ids: [EVD-015, EVD-001, EVD-007]
    investigation: feature-inventory
    superseded_by: KC-242
  - id: KC-133
    statement: "A person (whose documents they are) and a sign-in (who is using the app) are recorded separately."
    status: inference
    confidence: 65
    evidence_ids: [EVD-015]
    investigation: data-model
  - id: KC-134
    statement: "Vault covers people who cannot sign in themselves, such as a child or a parent without a phone. Undecided."
    status: assumption
    confidence: 45
    evidence_ids: [EVD-015]
    investigation: user-journeys
    superseded_by: KC-165
  - id: KC-135
    statement: "Sharing started by voice or keypad needs a \"yes\", like calls. A direct tap opens the share sheet."
    status: inference
    confidence: 68
    evidence_ids: [EVD-015, EVD-005]
    investigation: hidden-business-rules
  - id: KC-136
    statement: "The keypad must reach every screen, filter and result."
    status: inference
    confidence: 72
    evidence_ids: [EVD-015, EVD-001]
    investigation: feature-inventory
    superseded_by: KC-199
  - id: KC-137
    statement: "Real calls and SOS are never connected while a sample address is shown. Without a position fix, the screen says that location is not available."
    status: inference
    confidence: 75
    evidence_ids: [EVD-015]
    investigation: hidden-business-rules
  - id: KC-138
    statement: "In the demo, the address, accuracy and \"last fix\" on the SOS screen are labelled as sample data."
    status: assumption
    confidence: 57
    evidence_ids: [EVD-015]
    investigation: feature-inventory
    superseded_by: KC-191
  - id: KC-139
    statement: "Once Vault has a lock, the signed-in person's emergency screen opens without unlocking Vault. Everything else, relatives' accounts included, stays locked."
    status: inference
    confidence: 62
    evidence_ids: [EVD-015, EVD-003]
    investigation: hidden-business-rules
    notes: "Means Vault's own lock, not the phone's lock screen."
  - id: KC-140
    statement: "Working name for the nominee role: \"vault manager\", someone an account's owner has approved to manage it. The name gives no legal right to inherit anything."
    status: assumption
    confidence: 55
    evidence_ids: [EVD-015]
    investigation: domain-discovery
    notes: "Chosen to avoid confusion with a bank nominee (EVD-013). The owner can change it."
```

## EVD-016

```yaml
id: EVD-016
type: repository
source: "VaultApp/ at commit ca822b0 and vault_handoff/seed_data.json, read for the remaining investigations, 2026-12-23"
received: 2026-12-23
summary: "Facts about stored data, behaviour that is only visible in code, and platforms."
pipeline: "repository"
processed: true
claims:
  - id: KC-141
    statement: "The same personal fact is stored as separate text in several places. Blood group is in the user record, the SOS script and the home banner line; the ABHA number is in the user record, a document, the SOS script and My information."
    status: fact
    confidence: 100
    evidence_ids: [EVD-016, EVD-002]
    investigation: data-model
  - id: KC-142
    statement: "The copies already disagree. From home's date of 12 September, \"42 days left\" on the licence gives 24 October, but My information says 20 October. The PUC certificate gives 30 September against 26 September."
    status: fact
    confidence: 95
    evidence_ids: [EVD-016, EVD-002]
    investigation: data-model
  - id: KC-143
    statement: "Distances, travel times, dates and identity numbers are stored as display text, some already partly masked. The sample driving licence and vehicle registration numbers are shown in full."
    status: fact
    confidence: 100
    evidence_ids: [EVD-016, EVD-002]
    investigation: data-model
  - id: KC-144
    statement: "The only links between records are a document to its category, Recently opened to its documents, and a source to its documents by the source's name. Contacts, information groups and the SOS script belong to nobody in particular."
    status: fact
    confidence: 100
    evidence_ids: [EVD-016, EVD-002]
    investigation: data-model
  - id: KC-145
    statement: "The three trusted contacts are a wife, a father and a family physician. SOS sends to all of them."
    status: fact
    confidence: 100
    evidence_ids: [EVD-016, EVD-002]
    investigation: data-model
  - id: KC-146
    statement: "Two of the six nearby places, a government health centre and a fire station, match no filter and appear only under ALL."
    status: fact
    confidence: 100
    evidence_ids: [EVD-016, EVD-002]
    investigation: feature-inventory
  - id: KC-147
    statement: "While an ordinary command waits to run, the microphone is off: only CANCEL, or a keypad entry that matches nothing, stops it. While a call or SOS question is open, unrelated talk is ignored."
    status: fact
    confidence: 100
    evidence_ids: [EVD-016]
    investigation: hidden-business-rules
    superseded_by: KC-188
  - id: KC-148
    statement: "Changing screen, changing the list on screen or leaving the app cancels a waiting command, so a number never acts on something it was not said about."
    status: fact
    confidence: 100
    evidence_ids: [EVD-016]
    investigation: hidden-business-rules
  - id: KC-149
    statement: "Revealed personal details are hidden again when the user leaves My information."
    status: fact
    confidence: 100
    evidence_ids: [EVD-016]
    investigation: hidden-business-rules
  - id: KC-150
    statement: "If the microphone is refused, or voice fails three times running, the keypad opens in its place."
    status: fact
    confidence: 100
    evidence_ids: [EVD-016]
    investigation: hidden-business-rules
  - id: KC-151
    statement: "A single digit or number word always means a position on screen, never part of a name. Longer digits must match a whole number, so \"10\" does not reach \"Ambulance 108\"."
    status: fact
    confidence: 100
    evidence_ids: [EVD-016]
    investigation: hidden-business-rules
  - id: KC-152
    statement: "On Android 13 and later, with on-device recognition, the app records the microphone itself and passes the sound to the recogniser. On both platforms the app keeps sound only briefly in memory, and the Android log never contains words."
    status: fact
    confidence: 100
    evidence_ids: [EVD-016]
    investigation: technical-architecture
  - id: KC-153
    statement: "On-device speech recognition is used whenever the phone offers it for Indian English. On Android that needs version 12 or later."
    status: fact
    confidence: 100
    evidence_ids: [EVD-016]
    investigation: technical-architecture
  - id: KC-154
    statement: "The app targets iOS 15.1 and later and Android 7 (API 24) and later. iPhone is portrait."
    status: fact
    confidence: 100
    evidence_ids: [EVD-016]
    investigation: technical-architecture
    superseded_by: KC-387
  - id: KC-155
    statement: "The app asks \"Cancel?\" aloud but is not listening for the answer, so an ordinary command cannot be cancelled by voice."
    status: fact
    confidence: 100
    evidence_ids: [EVD-016]
    investigation: technical-debt
    superseded_by: KC-188
  - id: KC-156
    statement: "Personal details that are open stay revealed if the app only goes to the background."
    status: fact
    confidence: 100
    evidence_ids: [EVD-016]
    investigation: technical-debt
```

## EVD-017

```yaml
id: EVD-017
type: conversation
source: "Owner's messages on 2026-12-23, second pass after review"
received: 2026-12-23
summary: "Requests and decisions the reviews found missing from this log, and how Discovery was run."
pipeline: "vision docs / conversation"
processed: true
claims:
  - id: KC-157
    statement: "When the best guess matches nothing and is not a number, the recogniser's other guesses are tried in order. The owner asked for this. They are never tried for an answer to a call or SOS question."
    status: fact
    confidence: 100
    evidence_ids: [EVD-017, EVD-004]
    investigation: hidden-business-rules
  - id: KC-158
    statement: "Design decisions by the owner: scroll indicators hidden on every screen, home's spacing left as it was, a stronger 7 on the SOS button, and the original navy icon background kept."
    status: fact
    confidence: 100
    evidence_ids: [EVD-017]
    investigation: feature-inventory
  - id: KC-159
    statement: "The owner asked for screens to be built one at a time, stopping after each so they can compare it with the design."
    status: fact
    confidence: 100
    evidence_ids: [EVD-017]
    investigation: recommendations
  - id: KC-160
    statement: "The owner agreed to a \"yes\" before calls and SOS. The reason put to them was that someone nearby could trigger one by voice. They were then told that a direct press goes straight ahead, and have not objected."
    status: fact
    confidence: 95
    evidence_ids: [EVD-017]
    investigation: hidden-business-rules
  - id: KC-161
    statement: "Drafting continued before earlier investigations were Frozen, which departs from the order in OV-001. It was done under the owner's delegation (KC-109). One read-through by the owner covers every unreviewed document."
    status: fact
    confidence: 100
    evidence_ids: [EVD-017]
    investigation: recommendations
  - id: KC-162
    statement: "Speech stopped working completely on the owner's phone on 2026-12-23 while the automated tests were passing."
    status: fact
    confidence: 95
    evidence_ids: [EVD-017, EVD-006]
    investigation: technical-debt
```

## EVD-018

```yaml
id: EVD-018
type: repository
source: "github.com/VedantJoshi23/DocsDocker, checked on 2026-12-23"
received: 2026-12-23
summary: "The state of the public repository after the owner's push."
pipeline: "repository"
processed: true
claims:
  - id: KC-163
    statement: "The owner pushed the project to the public GitHub repository VedantJoshi23/DocsDocker, up to commit ca822b0. Later commits need another push."
    status: fact
    confidence: 100
    evidence_ids: [EVD-018]
    investigation: repo-structure
    superseded_by: KC-192
```

## EVD-019

```yaml
id: EVD-019
type: conversation
source: "Owner's answers on 2026-12-23 at 13:05 UTC"
received: 2026-12-23
summary: "Approval for voice cancel, the demo labels and a push; and answers about family groups, people without a phone, death, what relatives see, nominees and deletion."
pipeline: "vision docs / conversation"
processed: true
claims:
  - id: KC-164
    statement: "Family links are not limited to two people. A family group can be formed."
    status: fact
    confidence: 100
    evidence_ids: [EVD-019]
    investigation: hidden-business-rules
  - id: KC-165
    statement: "Vault should also cover people without a phone. The owner left it to the assistant to work out how their access and data are handled."
    status: fact
    confidence: 100
    evidence_ids: [EVD-019]
    investigation: hidden-business-rules
    notes: "The owner's words were \"sign in people without phone\"."
  - id: KC-166
    statement: "The owner said that family members \"will just only be able to see uploaded documents\"."
    status: fact
    confidence: 95
    evidence_ids: [EVD-019]
    investigation: hidden-business-rules
    superseded_by: KC-195
    notes: "Can mean documents and nothing else, or view-only. It conflicts with the earlier \"Every details\" (KC-076). \"Uploaded\" must mean fetched from connected accounts, because there is no upload screen (KC-063)."
  - id: KC-167
    statement: "Nothing in Vault needs to change when an owner dies. The owner's reason is that Vault only gathers documents, and the accounts they come from handle that separately."
    status: fact
    confidence: 95
    evidence_ids: [EVD-019]
    investigation: hidden-business-rules
  - id: KC-168
    statement: "A nominee can add new documents."
    status: fact
    confidence: 100
    evidence_ids: [EVD-019]
    investigation: hidden-business-rules
  - id: KC-169
    statement: "The owner said \"No deletion is acceptable\"."
    status: fact
    confidence: 95
    evidence_ids: [EVD-019]
    investigation: hidden-business-rules
    notes: "It follows the sentence about nominees, so it might be meant only for nominees and relatives."
  - id: KC-170
    statement: "The owner approved letting people cancel by voice, labelling the SOS address as sample data, and making calls and SOS say that nothing was sent."
    status: fact
    confidence: 100
    evidence_ids: [EVD-019]
    investigation: feature-inventory
```

## EVD-020

```yaml
id: EVD-020
type: other
source: "Owner's proxy and mediator (AI agents), NOT the owner, round 3, 2026-12-23"
received: 2026-12-23
summary: "How to apply the owner's 13:05 answers where they can be read more than one way. The owner has not confirmed any of this."
pipeline: "conversation"
processed: true
claims:
  - id: KC-171
    statement: "Until the owner confirms, relatives see documents only, and cannot change them. My information and the emergency profile stay private. A document still shows the numbers printed on it."
    status: inference
    confidence: 60
    evidence_ids: [EVD-020, EVD-019]
    investigation: hidden-business-rules
    superseded_by: KC-195
    notes: "The narrowest reading, because access is easier to widen than to take back."
  - id: KC-172
    statement: "Relatives may not share someone else's document out of Vault."
    status: inference
    confidence: 60
    evidence_ids: [EVD-020, EVD-019]
    investigation: hidden-business-rules
  - id: KC-173
    statement: "Any member can invite. The newcomer is shown who is in the group and agrees. Two people see each other's documents only once both have agreed: each existing member gets one yes-or-no question about the newcomer, and no answer means no."
    status: inference
    confidence: 62
    evidence_ids: [EVD-020, EVD-019]
    investigation: user-journeys
    superseded_by: KC-237
  - id: KC-174
    statement: "Anyone can leave a group. Online access stops at once, and saved copies go when that phone next connects. A person can be in several groups, and nothing is visible across them."
    status: assumption
    confidence: 55
    evidence_ids: [EVD-020, EVD-019]
    investigation: user-journeys
    superseded_by: KC-238
  - id: KC-175
    statement: "A person without a phone has a profile without a sign-in of its own, looked after by one signed-in relative, the \"keeper\". It moves to their own sign-in if they get one."
    status: inference
    confidence: 62
    evidence_ids: [EVD-020, EVD-019]
    investigation: user-journeys
  - id: KC-176
    statement: "A keeper would add documents for such a profile through a Drive folder, because fetching from DigiLocker needs a code sent to the mobile number registered with that person's Aadhaar."
    status: inference
    confidence: 60
    evidence_ids: [EVD-020, EVD-019, EVD-022]
    investigation: user-journeys
    superseded_by: KC-246
    notes: "The folder belongs to the keeper's Google account, so the stand-in needs access to it too."
  - id: KC-177
    statement: "A keeper names a stand-in at the start and cannot leave until someone takes over. If the keeper dies or loses access, the profile stays viewable and unchanged until the stand-in takes over."
    status: assumption
    confidence: 55
    evidence_ids: [EVD-020, EVD-019]
    investigation: user-journeys
    notes: "A deliberate exception to \"nothing changes at death\": here someone else's profile would be left unattended."
  - id: KC-178
    statement: "SOS sends the keeper's own details unless they first choose the other person, whose name is then shown and spoken."
    status: assumption
    confidence: 55
    evidence_ids: [EVD-020, EVD-019]
    investigation: hidden-business-rules
  - id: KC-179
    statement: "For a nominee, adding documents means linking a source or adding to a linked Drive folder, since Vault has no upload screen."
    status: inference
    confidence: 80
    evidence_ids: [EVD-020, EVD-019]
    investigation: hidden-business-rules
    superseded_by: KC-247
  - id: KC-180
    statement: "There is one nominee at first, who may also edit details and emergency contacts."
    status: inference
    confidence: 60
    evidence_ids: [EVD-020, EVD-019]
    investigation: hidden-business-rules
  - id: KC-181
    statement: "A nominee may not unlink sources, share documents out, manage relatives, name a nominee or close the account."
    status: inference
    confidence: 60
    evidence_ids: [EVD-020, EVD-019]
    investigation: hidden-business-rules
  - id: KC-182
    statement: "The owner can see what a nominee added or changed."
    status: assumption
    confidence: 50
    evidence_ids: [EVD-020, EVD-019]
    investigation: hidden-business-rules
  - id: KC-183
    statement: "Nobody can delete a document in Vault, its owner included."
    status: inference
    confidence: 72
    evidence_ids: [EVD-020, EVD-019]
    investigation: hidden-business-rules
    superseded_by: KC-197
  - id: KC-184
    statement: "Unlinking a source hides its documents in Vault, and the originals stay where they are. Only the account's owner may unlink, or the keeper of a profile, after a warning. A keeper's group is told."
    status: inference
    confidence: 62
    evidence_ids: [EVD-020, EVD-019]
    investigation: hidden-business-rules
    superseded_by: KC-245
  - id: KC-185
    statement: "Clearing a relative's saved copies when their access ends does not count as deletion."
    status: inference
    confidence: 70
    evidence_ids: [EVD-020, EVD-019]
    investigation: hidden-business-rules
    superseded_by: KC-238
  - id: KC-186
    statement: "Only the owner can close their account. That removes Vault's copies, never the originals."
    status: inference
    confidence: 60
    evidence_ids: [EVD-020, EVD-019, EVD-022]
    investigation: hidden-business-rules
  - id: KC-187
    statement: "Vault has no special rule at death. Family links and any existing nominee simply continue."
    status: inference
    confidence: 85
    evidence_ids: [EVD-020, EVD-019]
    investigation: hidden-business-rules
    notes: "For the legal check: nobody can then withdraw the nominee, and documents disappear if the source account closes."
```

## EVD-021

```yaml
id: EVD-021
type: repository
source: "VaultApp/ at commit f568d29, tried on the iOS simulator on 2026-12-23"
received: 2026-12-23
summary: "Voice cancel and the demo labels."
pipeline: "repository"
processed: true
claims:
  - id: KC-188
    statement: "After an ordinary command is read back, the microphone opens for three seconds. \"Cancel\", \"no\" or \"stop\" drops the command at once; other talk is ignored, but can hold the command back by up to three seconds more. CANCEL and the keypad still work."
    status: fact
    confidence: 100
    evidence_ids: [EVD-021, EVD-019]
    investigation: hidden-business-rules
    notes: "The read-back now ends \"Cancel if wrong.\", so that the app cannot hear itself say \"cancel\". The microphone is off while the app speaks."
  - id: KC-189
    statement: "On the iOS simulator, with a computer voice, all nine cancels spoken 0.3 to 1.7 seconds after the read-back worked, and other talk or silence did not cancel. It has not been tried on a real phone or by a person."
    status: fact
    confidence: 95
    evidence_ids: [EVD-021]
    investigation: technical-debt
    superseded_by: KC-204
  - id: KC-190
    statement: "In the demo, a call says \"Demo: 100 was not called\" and SOS says \"Demo: nothing was sent\". Saving offline still says \"Saved to this phone\", though no file is saved."
    status: fact
    confidence: 100
    evidence_ids: [EVD-021, EVD-019]
    investigation: technical-debt
    superseded_by: KC-209
  - id: KC-191
    statement: "The SOS screen still shows a fixed sample address, coordinates, accuracy and nearest hospital, now under \"Sample address — not where you are\". The accuracy and the operator lines are marked as samples too. The app does not read the phone's position."
    status: fact
    confidence: 100
    evidence_ids: [EVD-021, EVD-019]
    investigation: hidden-business-rules
  - id: KC-192
    statement: "The project is in the public GitHub repository VedantJoshi23/DocsDocker. The owner approved a push up to commit 532e8bf on 2026-12-23."
    status: fact
    confidence: 100
    evidence_ids: [EVD-021, EVD-018, EVD-019]
    investigation: repo-structure
    superseded_by: KC-196
```

## EVD-022

```yaml
id: EVD-022
type: other
source: "Public web pages, read as search results on 2026-12-23: developer.apple.com/news/?id=12m75xbj; support.google.com/googleplay/android-developer/answer/13327111; blog.digilocker.gov.in/how-to-sign-up-for-digilocker"
received: 2026-12-23
summary: "Store rules on closing accounts, and how DigiLocker checks who someone is."
pipeline: "vision docs / conversation"
processed: true
claims:
  - id: KC-193
    statement: "Apple and Google Play both require an app that lets people create accounts to let them delete the account from inside the app. Google also asks for a web link, and says that only disabling an account is not enough."
    status: fact
    confidence: 90
    evidence_ids: [EVD-022]
    investigation: technical-architecture
    notes: "Read from search results. Check the full rules before release. This limits how far \"no deletion\" (KC-169) can go."
  - id: KC-194
    statement: "Fetching issued documents from DigiLocker needs Aadhaar, and that code goes to the mobile number registered with Aadhaar. Whether a child can have their own DigiLocker account was not found."
    status: inference
    confidence: 85
    evidence_ids: [EVD-022]
    investigation: technical-architecture
```

## EVD-023

```yaml
id: EVD-023
type: conversation
source: "Owner's answer on 2026-12-23, after the round 3 documents"
received: 2026-12-23
summary: "What relatives may see, and approval of a push."
pipeline: "vision docs / conversation"
processed: true
claims:
  - id: KC-195
    statement: "Relatives can see an owner's documents and emergency details, such as blood group and allergies. They do not see the other personal details, such as ID, bank and insurance numbers."
    status: fact
    confidence: 100
    evidence_ids: [EVD-023, EVD-019]
    investigation: hidden-business-rules
    notes: "The owner chose this from three options: documents only, documents plus emergency details, or everything. A document still shows the numbers printed on it."
  - id: KC-196
    statement: "The project is in the public GitHub repository VedantJoshi23/DocsDocker. The owner has approved each push made by the assistant."
    status: fact
    confidence: 100
    evidence_ids: [EVD-023, EVD-018, EVD-019]
    investigation: repo-structure
```

## EVD-024

```yaml
id: EVD-024
type: conversation
source: "Owner's answers on 2026-12-23, after the documents settled what relatives see"
received: 2026-12-23
summary: "Deletion, who decides about the ABHA number and contacts, trying the app on the phone, and the keypad."
pipeline: "vision docs / conversation"
processed: true
claims:
  - id: KC-197
    statement: "No document in Vault has a delete button, for its owner either, but owners can close their own account."
    status: fact
    confidence: 95
    evidence_ids: [EVD-024, EVD-019]
    investigation: hidden-business-rules
    notes: "The owner said yes to this suggestion. What closing an account removes is still a proposal (KC-186)."
    superseded_by: KC-357
  - id: KC-198
    statement: "The owner asked their proxy to decide whether relatives see the ABHA number and the trusted contacts."
    status: fact
    confidence: 100
    evidence_ids: [EVD-024]
    investigation: hidden-business-rules
  - id: KC-199
    statement: "The owner asked for the keypad gaps to be fixed, so that the keypad reaches every screen, filter and result."
    status: fact
    confidence: 100
    evidence_ids: [EVD-024, EVD-001]
    investigation: feature-inventory
```

## EVD-025

```yaml
id: EVD-025
type: other
source: "Owner's proxy (an AI agent), round 4, 2026-12-23"
received: 2026-12-23
summary: "Two points the owner handed to the proxy (EVD-024). They are the proxy's decisions, not the owner's words."
pipeline: "conversation"
processed: true
claims:
  - id: KC-200
    statement: "Relatives see only the last four digits of the ABHA number. Someone who needs all of it can open the ABHA health card, which is a document."
    status: inference
    confidence: 72
    evidence_ids: [EVD-025, EVD-024]
    investigation: hidden-business-rules
  - id: KC-201
    statement: "Relatives see each trusted contact's name, relationship and a Call button. The phone number stays hidden until tapped."
    status: inference
    confidence: 68
    evidence_ids: [EVD-025, EVD-024]
    investigation: hidden-business-rules
  - id: KC-202
    statement: "In a relative's view, the lines to read to an operator follow the same rules and leave out the insurance policy number. The owner's own emergency screen and SOS message do not change."
    status: inference
    confidence: 65
    evidence_ids: [EVD-025, EVD-024]
    investigation: hidden-business-rules
```

## EVD-026

```yaml
id: EVD-026
type: repository
source: "VaultApp/ at commit 7f18a95, tried on the iOS simulator on 2026-12-23"
received: 2026-12-23
summary: "The keypad."
pipeline: "repository"
processed: true
claims:
  - id: KC-203
    statement: "On every screen after setup, the keypad now reaches every tab, the nearby filters and every search result. A key beside 0 turns the page: 10 and up when there are more than nine items, then tabs and filters by name."
    status: fact
    confidence: 100
    evidence_ids: [EVD-026, EVD-024]
    investigation: feature-inventory
    notes: "Tabs and filters still have no numbers, as the handoff requires."
```

## EVD-027

```yaml
id: EVD-027
type: conversation
source: "Owner's phone test on 2026-12-23 and the phone's speech log"
received: 2026-12-23
summary: "The owner tried cancelling by voice on their Android phone. The log holds timing and counts, never words."
pipeline: "vision docs / conversation"
processed: true
claims:
  - id: KC-204
    statement: "Cancelling by voice works on the owner's Android phone, as they reported for both \"cancel\" and \"no\". In the log, the answers were recognised 1.0 to 1.8 seconds after the microphone opened, and a command with no answer went ahead."
    status: fact
    confidence: 100
    evidence_ids: [EVD-027, EVD-021]
    investigation: technical-debt
    notes: "One person, one phone. The same build passed nine timed cancels on the iOS simulator. It has not been tried by a senior or on a real iPhone."
```

## EVD-028

```yaml
id: EVD-028
type: repository
source: "VaultApp/ at commit 1a5c3f9, tried on the iOS simulator on 2026-12-23"
received: 2026-12-23
summary: "The Connected sources section, which the owner asked for on 2026-12-23."
pipeline: "repository"
processed: true
claims:
  - id: KC-205
    statement: "Sources can be linked and unlinked after setup, in a Connected sources section at the end of My information. Each has a number after the five groups, and can be used by touch, keypad or voice."
    status: fact
    confidence: 100
    evidence_ids: [EVD-028]
    investigation: feature-inventory
  - id: KC-206
    statement: "Linking contacts no real account. The row then says \"LINKED\" and the line below counts \"16 documents found\", but the same 16 sample documents are shown whether or not anything is linked."
    status: fact
    confidence: 100
    evidence_ids: [EVD-028]
    investigation: feature-inventory
    superseded_by: KC-210
  - id: KC-207
    statement: "Two things are saved between launches: that setup is finished, and which sources are linked. Offline marks, the nearby filter and preferences are lost when the app closes."
    status: fact
    confidence: 100
    evidence_ids: [EVD-028]
    investigation: data-model
```

## EVD-029

```yaml
id: EVD-029
type: conversation
source: "Owner's message on 2026-12-23, while the demo labels were being added"
received: 2026-12-23
summary: "The look of the bottom tabs."
pipeline: "vision docs / conversation"
processed: true
claims:
  - id: KC-208
    statement: "The owner asked for icons on the bottom tabs, because keeping everything as boxes would not, in their view, serve the business vision."
    status: fact
    confidence: 95
    evidence_ids: [EVD-029]
    investigation: business-vision
    superseded_by: KC-212
    notes: "The words were about the tabs. \"Everything\" may also cover other plain boxes in the app, which was not asked."
```

## EVD-030

```yaml
id: EVD-030
type: repository
source: "VaultApp/ at commit 037d6c2, tried on the iOS simulator on 2026-12-23"
received: 2026-12-23
summary: "The two demo labels the owner approved, and the tab icons they asked for."
pipeline: "repository"
processed: true
claims:
  - id: KC-209
    statement: "In the demo, a call says \"Demo: 100 was not called\", SOS says \"Demo: nothing was sent\", and saving offline says \"Demo: no file was saved\". The saved date in the document record is marked \"(demo)\"."
    status: fact
    confidence: 100
    evidence_ids: [EVD-030]
    investigation: technical-debt
  - id: KC-210
    statement: "Linking contacts no real account. The row says \"LINKED\", and the line below says \"Demo: no account is connected\". The same 16 sample documents are shown whether or not anything is linked."
    status: fact
    confidence: 100
    evidence_ids: [EVD-030]
    investigation: feature-inventory
  - id: KC-211
    statement: "Each bottom tab has its own icon: a house, a folder, a person, a siren and a map pin. They are Lucide icons with a 1.5 stroke, which the handoff names as the replacement for its plain squares."
    status: fact
    confidence: 100
    evidence_ids: [EVD-030, EVD-001]
    investigation: feature-inventory
    superseded_by: KC-213
```

## EVD-031

```yaml
id: EVD-031
type: conversation
source: "Owner's answer on 2026-12-23, after the tab icons"
received: 2026-12-23
summary: "Icons for the categories on Home, and approval of a push."
pipeline: "vision docs / conversation"
processed: true
claims:
  - id: KC-212
    statement: "The owner asked for icons on the bottom tabs, because keeping everything as boxes would not, in their view, serve the business vision. They then asked for icons on the Home categories too."
    status: fact
    confidence: 95
    evidence_ids: [EVD-031, EVD-029]
    investigation: business-vision
```

## EVD-032

```yaml
id: EVD-032
type: repository
source: "VaultApp/ at commit 77dca43, tried on the iOS simulator on 2026-12-23"
received: 2026-12-23
summary: "The category icons on Home."
pipeline: "repository"
processed: true
claims:
  - id: KC-213
    statement: "Each bottom tab and each category on Home has its own icon, from Lucide with a 1.5 stroke, which the handoff names as the replacement for its plain squares. The category icons stay clear of the number badges."
    status: fact
    confidence: 100
    evidence_ids: [EVD-032, EVD-001, EVD-030]
    investigation: feature-inventory
```

## EVD-033

```yaml
id: EVD-033
type: repository
source: "VaultApp/ at commit d4dbd78, tried on the iOS simulator on 2026-12-23"
received: 2026-12-23
summary: "The demo label on Nearby, which the owner approved."
pipeline: "repository"
processed: true
claims:
  - id: KC-214
    statement: "The handoff asks for a real offline map of Ahmedabad West. The app has none, and Nearby now says so: \"Demo: no map is downloaded\" in the header and \"SAMPLE MAP\" on the map."
    status: fact
    confidence: 100
    evidence_ids: [EVD-033, EVD-001]
    investigation: feature-inventory
  - id: KC-215
    statement: "The route screen still claims an offline map in three places: \"MAP DATA OFFLINE\", \"Route drawn from the stored map pack\", and the message \"Navigating offline\". The route steps are sample text inside the app, and no navigation starts."
    status: fact
    confidence: 100
    evidence_ids: [EVD-033, EVD-002]
    investigation: technical-debt
    superseded_by: KC-216
```

## EVD-034

```yaml
id: EVD-034
type: repository
source: "VaultApp/ at commit 9d2dbff, tried on the iOS simulator on 2026-12-23"
received: 2026-12-23
summary: "The demo labels on the route screen, which the owner approved."
pipeline: "repository"
processed: true
claims:
  - id: KC-216
    statement: "The route screen now says that its map data and directions are samples, and starting navigation says \"Demo: navigation did not start\"."
    status: fact
    confidence: 100
    evidence_ids: [EVD-034]
    investigation: technical-debt
  - id: KC-217
    statement: "Two document actions still read as real: viewing says \"Opening viewer\" and sharing says \"Share sheet — consent required\", though nothing opens. Some sample documents also show an offline copy as \"Saved\" from the start, though no file exists."
    status: fact
    confidence: 100
    evidence_ids: [EVD-034, EVD-002]
    investigation: technical-debt
```

## EVD-035

```yaml
id: EVD-035
type: conversation
source: "Owner's message on 2026-12-23, closing the demo"
received: 2026-12-23
summary: "What happens after the demo."
pipeline: "vision docs / conversation"
processed: true
claims:
  - id: KC-218
    statement: "The owner asked for the demo to be marked with a tag on GitHub, and said that work towards a real product starts the next day, 2026-12-24."
    status: fact
    confidence: 95
    evidence_ids: [EVD-035]
    investigation: business-vision
    superseded_by: KC-219
```

## EVD-036

```yaml
id: EVD-036
type: conversation
source: "Owner's message late on 2026-12-23, asking for the real-product plan"
received: 2026-12-23
summary: "What the real app is for, what it may cost, and how the plan is to be decided."
pipeline: "vision docs / conversation"
processed: true
claims:
  - id: KC-219
    statement: "The demo is finished and tagged, and work towards a real product starts on 2026-12-24. Its main purpose is for the owner and their family to use it."
    status: fact
    confidence: 100
    evidence_ids: [EVD-036, EVD-035]
    investigation: business-vision
  - id: KC-220
    statement: "The owner wants a free implementation. Paid services are considered only once there are customers, whom the owner will look for later."
    status: fact
    confidence: 100
    evidence_ids: [EVD-036]
    investigation: business-vision
  - id: KC-221
    statement: "The owner wants creative workarounds where something is not allowed, and solutions that carry few legal duties."
    status: fact
    confidence: 100
    evidence_ids: [EVD-036]
    investigation: business-vision
  - id: KC-222
    statement: "Adding an image or PDF directly in Vault is acceptable to the owner. They gave an upload screen as an example of what to do if DigiLocker cannot be connected."
    status: fact
    confidence: 95
    evidence_ids: [EVD-036, EVD-007]
    investigation: feature-inventory
    notes: "Replaces the earlier statement that no upload screen is required."
  - id: KC-223
    statement: "The owner asked for another round of the proxy to decide these topics, and to be shown the final plan."
    status: fact
    confidence: 100
    evidence_ids: [EVD-036]
    investigation: recommendations
```

## EVD-037

```yaml
id: EVD-037
type: other
source: "Official pages of DigiLocker, UIDAI, Google, Android, Apple, Firebase and Supabase, read on 2026-12-23; other sources are named in the notes"
received: 2026-12-23
summary: "Rules and limits that decide what a free family app can do."
pipeline: "vision docs / conversation"
processed: true
claims:
  - id: KC-224
    statement: "DigiLocker lets only registered organisations fetch documents. They must apply from an official email address, may not keep documents beyond the permitted time, and need a yearly audit by an approved auditor. There is no fee today."
    status: fact
    confidence: 95
    evidence_ids: [EVD-037]
    investigation: technical-architecture
    notes: "DigiLocker Terms for Requesters, June 2025."
  - id: KC-225
    statement: "DigiLocker users can view, download and share their own documents from its app or website."
    status: inference
    confidence: 85
    evidence_ids: [EVD-037]
    investigation: technical-architecture
    notes: "DigiLocker FAQ. Sharing from its Android app into Vault has not been tried."
  - id: KC-226
    statement: "Aadhaar OTP checks are for organisations that UIDAI has appointed by agreement, so a family app cannot use them."
    status: inference
    confidence: 80
    evidence_ids: [EVD-037]
    investigation: technical-architecture
    notes: "UIDAI documents, read from search results."
  - id: KC-227
    statement: "India's privacy law (DPDP Act 2023, section 3) does not apply to personal data that an individual processes for a personal or domestic purpose. For everyone else, the main duties start in mid-May 2027."
    status: inference
    confidence: 80
    evidence_ids: [EVD-037]
    investigation: technical-architecture
    notes: "The section was read on a third-party copy. This is not legal advice, and it stops fitting once outside families use the app."
  - id: KC-228
    statement: "Google Drive gives 15 GB free per account. The permission that avoids a heavy Google review shows Vault only the files it made for that same person, so relatives cannot see each other's files even in a shared folder."
    status: inference
    confidence: 85
    evidence_ids: [EVD-037]
    investigation: technical-architecture
    notes: "The last part comes from developer forums, not from an official page."
  - id: KC-229
    statement: "Google allows a phone to be connected to a Drive account with a short code approved on another phone, so the password need not be shared."
    status: fact
    confidence: 90
    evidence_ids: [EVD-037]
    investigation: technical-architecture
  - id: KC-230
    statement: "Free servers have limits that hurt a small family app: Supabase pauses a project after a week of low activity, and Firebase file storage needs a billing account."
    status: fact
    confidence: 90
    evidence_ids: [EVD-037]
    investigation: technical-architecture
  - id: KC-231
    statement: "Android apps can be installed from a file. Google will require developers to be registered, worldwide from 2027. A free registration without a government ID covers up to 50 devices."
    status: fact
    confidence: 90
    evidence_ids: [EVD-037]
    investigation: technical-architecture
  - id: KC-232
    statement: "An iPhone app installed with a free Apple account stops working after 7 days. Giving it to other people needs Apple's paid programme."
    status: fact
    confidence: 95
    evidence_ids: [EVD-037]
    investigation: technical-architecture
  - id: KC-233
    statement: "An Android app can open the dialler with an emergency number filled in, but cannot place that call itself."
    status: inference
    confidence: 85
    evidence_ids: [EVD-037]
    investigation: technical-architecture
  - id: KC-234
    statement: "An app installed from a file can send SMS itself, but on recent Android versions the user must first allow \"restricted settings\" for it, once per phone."
    status: inference
    confidence: 75
    evidence_ids: [EVD-037]
    investigation: technical-architecture
    notes: "From developer write-ups. It must be tried on a real phone."
    superseded_by: KC-284
  - id: KC-235
    statement: "Android can open Google Maps on a search such as \"hospitals\" near the user, free and without an account key."
    status: fact
    confidence: 95
    evidence_ids: [EVD-037]
    investigation: technical-architecture
```

## EVD-038

```yaml
id: EVD-038
type: other
source: "Owner's proxy and mediator (AI agents), NOT the owner, round 5, 2026-12-23"
received: 2026-12-23
summary: "The plan for a free, real app for one family. The owner asked for this round (EVD-036) but has not yet approved the result."
pipeline: "conversation"
processed: true
claims:
  - id: KC-236
    statement: "Each phone keeps its own encrypted documents. There is no server and no shared account."
    status: inference
    confidence: 78
    evidence_ids: [EVD-038, EVD-036, EVD-037]
    investigation: technical-architecture
    superseded_by: KC-273
  - id: KC-237
    statement: "Family sharing works by an encrypted file, the \"family pack\", sent through WhatsApp or any app and opened in Vault. The sender chooses who gets it, so nobody's documents are seen unless they send them."
    status: inference
    confidence: 72
    evidence_ids: [EVD-038, EVD-036]
    investigation: user-journeys
    notes: "Phones first exchange QR codes, face to face or on a video call. Opening a pack from WhatsApp has not been tried."
    superseded_by: KC-275
  - id: KC-238
    statement: "A relative keeps what they were sent. Vault cannot take it back, and must say so plainly."
    status: inference
    confidence: 80
    evidence_ids: [EVD-038]
    investigation: user-journeys
    superseded_by: KC-277
  - id: KC-239
    statement: "Each pack is signed. A phone accepts changes to a person's records only from that person, their keeper or their nominee, and no pack can delete anything."
    status: inference
    confidence: 76
    evidence_ids: [EVD-038]
    investigation: hidden-business-rules
    superseded_by: KC-276
  - id: KC-240
    statement: "If sending packs becomes a nuisance, phones can exchange the same encrypted files through one Google account made for the family."
    status: inference
    confidence: 68
    evidence_ids: [EVD-038, EVD-037]
    investigation: technical-architecture
    notes: "Risks: any phone could empty it, and Google might lock an account used on many phones."
    superseded_by: KC-273
  - id: KC-241
    statement: "Documents are added by sharing them into Vault from DigiLocker, WhatsApp, Gmail or Drive, or by picking an image or PDF. Linking to DigiLocker, Drive and Parivahan is dropped."
    status: inference
    confidence: 80
    evidence_ids: [EVD-038, EVD-036, EVD-037]
    investigation: feature-inventory
  - id: KC-242
    statement: "Paper documents are photographed with the phone's camera app and shared into Vault. Scanning inside Vault can come later."
    status: inference
    confidence: 72
    evidence_ids: [EVD-038]
    investigation: feature-inventory
  - id: KC-243
    statement: "A document says who added it and from where, never that it is verified."
    status: inference
    confidence: 72
    evidence_ids: [EVD-038]
    investigation: feature-inventory
  - id: KC-244
    statement: "Instead of a delete button there is \"Replace\", which keeps the old version, and \"Archive\", which hides a document from lists and packs."
    status: inference
    confidence: 74
    evidence_ids: [EVD-038]
    investigation: hidden-business-rules
    superseded_by: KC-357
  - id: KC-245
    statement: "With no linked sources, there is nothing to unlink."
    status: inference
    confidence: 78
    evidence_ids: [EVD-038]
    investigation: hidden-business-rules
  - id: KC-246
    statement: "A keeper adds documents for the person they look after in the same way as their own."
    status: inference
    confidence: 74
    evidence_ids: [EVD-038]
    investigation: user-journeys
  - id: KC-247
    statement: "A nominee adds documents to the owner's records on their own phone, and sends them back in a pack."
    status: inference
    confidence: 74
    evidence_ids: [EVD-038]
    investigation: hidden-business-rules
    superseded_by: KC-282
  - id: KC-248
    statement: "Setup asks for a name, uses the phone's own fingerprint or PIN, and teaches voice and numbers. There is no OTP. The phone owner's emergency screen opens without unlocking Vault."
    status: inference
    confidence: 76
    evidence_ids: [EVD-038]
    investigation: user-journeys
    superseded_by: KC-278
  - id: KC-249
    statement: "No real document goes in until an encrypted backup has been restored on another phone. It opens with recovery words kept on paper."
    status: inference
    confidence: 78
    evidence_ids: [EVD-038]
    investigation: technical-architecture
  - id: KC-250
    statement: "Before real documents, Vault needs the lock, encryption, and a backup that has been restored. Before real calls and SOS, it needs the phone's real position and the owner's own details."
    status: inference
    confidence: 76
    evidence_ids: [EVD-038]
    investigation: technical-architecture
  - id: KC-251
    statement: "After the \"yes\", Vault sends the SOS messages itself, with the position and its age, and shows whether each was sent. If that fails, it opens the SMS app filled in. For 100, 108 and 112 the person presses the dialler's call button."
    status: inference
    confidence: 72
    evidence_ids: [EVD-038, EVD-037]
    investigation: hidden-business-rules
    superseded_by: KC-292
  - id: KC-252
    statement: "Sharing a document outside the family uses the phone's share sheet, after consent. Directions open in Google Maps. The sample map and route screen go, and Nearby shows the family's saved places first."
    status: inference
    confidence: 68
    evidence_ids: [EVD-038, EVD-037]
    investigation: feature-inventory
    superseded_by: KC-279
  - id: KC-253
    statement: "Speech is recognised on the phone by default. Where the phone cannot, Vault starts with the keypad and asks once before sound may leave the phone."
    status: inference
    confidence: 62
    evidence_ids: [EVD-038]
    investigation: hidden-business-rules
  - id: KC-254
    statement: "The real app has its own app id and no sample data. The demo stays under its tag."
    status: inference
    confidence: 85
    evidence_ids: [EVD-038]
    investigation: technical-architecture
  - id: KC-255
    statement: "The real app is for Android first. A relative with an iPhone gets ordinary shared files."
    status: inference
    confidence: 76
    evidence_ids: [EVD-038, EVD-037]
    investigation: technical-architecture
    superseded_by: KC-386
  - id: KC-256
    statement: "The repository is public, so signing keys, family details and real documents must never be put in it. Losing the signing key would make updates impossible."
    status: inference
    confidence: 85
    evidence_ids: [EVD-038]
    investigation: technical-debt
  - id: KC-257
    statement: "Before any outside family uses Vault, it needs legal advice, a privacy notice, real erasure, a security review and a support contact."
    status: inference
    confidence: 76
    evidence_ids: [EVD-038]
    investigation: technical-architecture
```

## EVD-039

```yaml
id: EVD-039
type: conversation
source: "Owner's messages on 2026-12-24 about the plan for the real app"
received: 2026-12-24
summary: "Three objections to the first plan, two additions, and the owner's approval of the revised plan."
pipeline: "conversation"
processed: true
claims:
  - id: KC-258
    statement: "The owner wants Supabase, so that documents and accounts can be reached from several devices and a copy stays on a server."
    status: fact
    confidence: 100
    evidence_ids: [EVD-039]
    investigation: technical-architecture
  - id: KC-259
    statement: "The owner wants offline maps from OpenStreetMap or similar, showing emergency services near the user with turn-by-turn navigation, as in their other app, Kairos."
    status: fact
    confidence: 100
    evidence_ids: [EVD-039]
    investigation: feature-inventory
  - id: KC-260
    statement: "The owner wants details such as expiry dates read automatically from the PDFs and images a user adds."
    status: fact
    confidence: 100
    evidence_ids: [EVD-039]
    investigation: feature-inventory
  - id: KC-261
    statement: "The owner wants local notifications for reminders."
    status: fact
    confidence: 100
    evidence_ids: [EVD-039]
    investigation: feature-inventory
  - id: KC-262
    statement: "On 2026-12-24 the owner approved the revised plan with Supabase hosted by Supabase, and asked for the documents to be updated and step 1 started."
    status: fact
    confidence: 100
    evidence_ids: [EVD-039]
    investigation: recommendations
  - id: KC-263
    statement: "The owner has created a Supabase account, and has a Google Play registration and a paid account."
    status: fact
    confidence: 95
    evidence_ids: [EVD-039]
    investigation: technical-architecture
    notes: "Read as a paid Google Play developer account. No keys or account details are kept here."
```

## EVD-040

```yaml
id: EVD-040
type: other
source: "Official pages of Supabase, Android, Google Play and ML Kit, project pages of Valhalla Mobile and Notifee, the Kairos repository, and OpenStreetMap, read on 2026-12-24"
received: 2026-12-24
summary: "Limits and facts behind the revised plan."
pipeline: "vision docs / conversation"
processed: true
claims:
  - id: KC-264
    statement: "Supabase's free plan gives 1 GB of files, 50 MB for one file, 500 MB of database and 5 GB of downloads a month. It has no automatic backups. A project pauses after a week of low activity and can be restored for up to a year."
    status: fact
    confidence: 95
    evidence_ids: [EVD-040]
    investigation: technical-architecture
  - id: KC-265
    statement: "Running Supabase on one's own server needs at least 4 GB of memory, 2 processor cores and a 40 GB disk, and makes security, updates and backups the operator's job. Kairos's documents say its server has about 2.4 GB of memory free."
    status: fact
    confidence: 93
    evidence_ids: [EVD-040]
    investigation: technical-architecture
  - id: KC-266
    statement: "Google will require apps on certified Android phones to be registered by their developer, worldwide from 2027. A Play Console account can also register apps given out outside Google Play. Unregistered apps can still be installed after a one-time setup with a 24-hour wait."
    status: fact
    confidence: 90
    evidence_ids: [EVD-040]
    investigation: technical-architecture
    notes: "The 24-hour wait comes from press reports. This does not mean an app must be on Google Play."
  - id: KC-267
    statement: "Kairos works out its routes online. Offline it keeps following the last route. Its offline map packs are specified but have no code yet. Its own turn-by-turn engine is plain Kotlin under the Apache-2.0 licence."
    status: fact
    confidence: 92
    evidence_ids: [EVD-040]
    investigation: technical-architecture
    notes: "Read from a copy of the public repository."
    superseded_by: KC-317
  - id: KC-268
    statement: "Valhalla Mobile is a free library that works out routes on the phone, from OpenStreetMap data stored there."
    status: fact
    confidence: 90
    evidence_ids: [EVD-040]
    investigation: technical-architecture
    notes: "From its own project page."
  - id: KC-269
    statement: "In OpenStreetMap, an area covering Ahmedabad and Gandhinagar lists 868 hospitals (46 with a phone number), 34 police stations, 7 fire stations, 12 pharmacies (none with opening hours) and no ambulance stations."
    status: fact
    confidence: 95
    evidence_ids: [EVD-040]
    investigation: feature-inventory
    notes: "Counted on 2026-12-24."
  - id: KC-270
    statement: "Google's ML Kit reads text in pictures on the phone, free, in Latin and Devanagari script but not Gujarati. It adds about 4 MB to the app for each script and processor type."
    status: fact
    confidence: 90
    evidence_ids: [EVD-040]
    investigation: technical-architecture
  - id: KC-271
    statement: "Notifee, a well-known notification library for React Native, is no longer maintained. Its page points to expo-notifications and to a community fork, react-native-notify-kit."
    status: fact
    confidence: 95
    evidence_ids: [EVD-040]
    investigation: technical-architecture
  - id: KC-272
    statement: "Google Play limits the SMS permission, but lists sending SMS alerts in an emergency as a use it may allow after review."
    status: fact
    confidence: 90
    evidence_ids: [EVD-040]
    investigation: technical-architecture
```

## EVD-041

```yaml
id: EVD-041
type: other
source: "The revised plan as shown to the owner on 2026-12-24"
received: 2026-12-24
summary: "What was decided. The owner approved the plan as a whole (KC-262); lower confidence marks details that were not put to them one by one."
pipeline: "conversation"
processed: true
claims:
  - id: KC-273
    statement: "Documents are encrypted on the phone before they are uploaded to Supabase, which holds only scrambled files. It still sees account emails, file sizes and sync times. Each phone keeps its own copy for offline use."
    status: fact
    confidence: 95
    evidence_ids: [EVD-041, EVD-039]
    investigation: technical-architecture
  - id: KC-274
    statement: "A new phone needs the sign-in, and either the recovery words or a phone that is already connected. A password reset alone cannot open documents."
    status: fact
    confidence: 95
    evidence_ids: [EVD-041, EVD-039]
    investigation: technical-architecture
  - id: KC-275
    statement: "Family sharing is automatic through Supabase. Each person chooses which relatives see their documents and emergency details."
    status: inference
    confidence: 85
    evidence_ids: [EVD-041, EVD-039]
    investigation: user-journeys
    notes: "Automatic sharing was approved. Choosing who sees them carries on from the earlier proposal."
  - id: KC-276
    statement: "Only the person, their keeper or their nominee can change that person's records. The server's access rules and a signature on each change both enforce it, and nothing in sync deletes a document."
    status: inference
    confidence: 76
    evidence_ids: [EVD-041, EVD-038]
    investigation: hidden-business-rules
  - id: KC-277
    statement: "Removing a relative stops anything new from reaching them. What is already on their phone cannot be guaranteed to disappear, and Vault must say so plainly."
    status: inference
    confidence: 80
    evidence_ids: [EVD-041, EVD-038]
    investigation: user-journeys
  - id: KC-278
    statement: "Setup signs in to a Supabase account, uses the phone's own fingerprint or PIN, and teaches voice and numbers. There is no Aadhaar OTP. The phone owner's emergency screen opens without unlocking Vault."
    status: inference
    confidence: 78
    evidence_ids: [EVD-041, EVD-038]
    investigation: user-journeys
    notes: "Whether the sign-in uses a password or an emailed code is not decided."
  - id: KC-279
    statement: "The map and route screens stay and become real: a saved map of the family's area, routes worked out on the phone and spoken directions. The family can add missing places, and 100, 108 and 112 stay the main buttons."
    status: fact
    confidence: 92
    evidence_ids: [EVD-041, EVD-039]
    investigation: feature-inventory
  - id: KC-280
    statement: "Details are read on the phone, directly from PDFs with real text and by ML Kit from pictures. The person confirms them, and no expiry date is saved without that. No online AI is used."
    status: fact
    confidence: 95
    evidence_ids: [EVD-041, EVD-039]
    investigation: feature-inventory
  - id: KC-281
    statement: "The phone sets its own reminders for 30 days, 7 days and 1 day before a document expires, and on the day. The lock screen does not name the document, and Home shows what is expiring as well."
    status: fact
    confidence: 95
    evidence_ids: [EVD-041, EVD-039]
    investigation: feature-inventory
  - id: KC-282
    statement: "A nominee adds documents to the owner's records from their own phone, and they reach the owner through sync."
    status: inference
    confidence: 74
    evidence_ids: [EVD-041, EVD-038]
    investigation: hidden-business-rules
  - id: KC-283
    statement: "Sharing a document outside the family uses the phone's share sheet, after consent."
    status: inference
    confidence: 72
    evidence_ids: [EVD-041, EVD-038]
    investigation: feature-inventory
```

## EVD-042

```yaml
id: EVD-042
type: repository
source: "phone-checks/, a small test app, run on 2026-12-24 on an Android 17 emulator with made-up documents"
received: 2026-12-24
summary: "Step 1 of ADR-0002: what a phone lets Vault do."
pipeline: "conversation"
processed: true
claims:
  - id: KC-284
    statement: "An app installed from a file is refused the SMS permission until the user opens App info, the three-dot menu and \"Allow restricted settings\", once per phone. After that Android asks as usual, and the app can send an SMS and learn whether it went."
    status: fact
    confidence: 92
    evidence_ids: [EVD-042, EVD-037]
    investigation: technical-architecture
    notes: "Sent inside the emulator only. Not tried with a real SIM, and phone makers may word the menu differently."
  - id: KC-285
    statement: "A PDF or picture can be shared into an app of ours through Android's share menu. Tried from the Files app."
    status: fact
    confidence: 95
    evidence_ids: [EVD-042]
    investigation: technical-architecture
    notes: "Not tried from DigiLocker or WhatsApp, which are not on the emulator."
  - id: KC-286
    statement: "With flight mode on, the phone read a text PDF, a scanned PDF, a clear photo and a tilted photo of made-up documents, and found the right kind, number and expiry date in each. Gujarati text came out as nonsense."
    status: fact
    confidence: 92
    evidence_ids: [EVD-042]
    investigation: feature-inventory
    notes: "The first try missed the numbers and the tilted photo's date; both were fixed. Real documents are messier and have not been tried."
  - id: KC-287
    statement: "Some PDFs are locked with a password. Vault can open one if the user types the password."
    status: fact
    confidence: 90
    evidence_ids: [EVD-042]
    investigation: feature-inventory
    notes: "Tried with a made-up locked PDF."
  - id: KC-288
    statement: "With flight mode on, the phone worked out a 9.6 km route across Ahmedabad with 25 written steps in about 0.1 seconds, the same route as on a computer."
    status: fact
    confidence: 95
    evidence_ids: [EVD-042]
    investigation: technical-architecture
    notes: "The quality of the directions has not been checked on the road."
  - id: KC-289
    statement: "Route data for Ahmedabad and Gandhinagar takes 34 MB, or 12 MB to download. For the whole western zone of India it takes 670 MB, or 256 MB to download. The map picture is extra and has not been measured."
    status: fact
    confidence: 95
    evidence_ids: [EVD-042]
    investigation: technical-architecture
  - id: KC-290
    statement: "ML Kit does not send pictures or their text to Google, but it does send usage statistics. The test app has no internet permission, so it sends nothing; the real app will need internet, so this has to be switched off or told to the user."
    status: fact
    confidence: 90
    evidence_ids: [EVD-042]
    investigation: technical-architecture
    notes: "From Google's ML Kit terms."
    superseded_by: KC-310
```

## EVD-043

```yaml
id: EVD-043
type: conversation
source: "The test app on the owner's Android 17 phone, and the owner's answers, 2026-12-24"
received: 2026-12-24
summary: "What a real phone in India allows, and the owner's decision on SOS."
pipeline: "conversation"
processed: true
claims:
  - id: KC-291
    statement: "On a real phone, Google Play Protect refused to install the test app from a file while it asked for permission to send SMS, and offered no way past. The same app without that permission installed."
    status: fact
    confidence: 95
    evidence_ids: [EVD-043]
    investigation: technical-architecture
    notes: "Google's published list names reading and receiving SMS, notification access and accessibility, but not sending. The app has to install from a file for the family, so this decides the design."
  - id: KC-292
    statement: "The owner decided that SOS opens the phone's messaging app with the message written and every contact filled in, and the person presses send. For 100, 108 and 112 the person presses the dialler's call button."
    status: fact
    confidence: 100
    evidence_ids: [EVD-043]
    investigation: hidden-business-rules
    notes: "Vault still asks for the \"yes\" first. It cannot tell whether the message was sent, so it must never say that it was."
  - id: KC-293
    statement: "On a real Android 17 phone, the test app read all six made-up documents correctly and worked out the offline route in about 0.14 seconds."
    status: fact
    confidence: 95
    evidence_ids: [EVD-043]
    investigation: technical-architecture
    notes: "Run as background tests, without real documents."
  - id: KC-294
    statement: "Vault could send SOS messages by itself again if it were given to the family through Google Play's private testing, for up to 100 people, and Google approved the SMS permission. The review can take several weeks and may refuse."
    status: inference
    confidence: 78
    evidence_ids: [EVD-043, EVD-040]
    investigation: technical-architecture
    notes: "From Google's help pages. Not tried."
```

## EVD-044

```yaml
id: EVD-044
type: conversation
source: "The test app on the owner's Android 17 phone and the owner's message, 2026-12-24"
received: 2026-12-24
summary: "The last open checks of step 1, on a real phone."
pipeline: "conversation"
processed: true
claims:
  - id: KC-295
    statement: "On a real phone, a document shared from DigiLocker into the test app was received and read. The owner reported a pass with one identity card."
    status: fact
    confidence: 95
    evidence_ids: [EVD-044]
    investigation: technical-architecture
    notes: "The phone's log names DigiLocker as the sender. The document itself was not looked at or kept here."
  - id: KC-296
    statement: "On a real phone, the test app opened the messaging app for an SOS message."
    status: fact
    confidence: 92
    evidence_ids: [EVD-044]
    investigation: technical-architecture
    notes: "Seen in the phone's log. Nothing was sent."
```

## EVD-045

```yaml
id: EVD-045
type: code
source: "VaultApp/src/lock, VaultApp/App.tsx and VaultApp/android, 2026-12-24"
received: 2026-12-24
summary: "How the lock of the real app is built. Details chosen while building, not put to the owner one by one."
pipeline: "code"
processed: true
claims:
  - id: KC-297
    statement: "The real app has its own app id, io.github.vedantjoshi23.vault, so it installs beside the demo. The demo's start file is kept as DemoApp.tsx, and only its tests use it."
    status: fact
    confidence: 95
    evidence_ids: [EVD-045]
    investigation: repo-structure
    superseded_by: KC-318
  - id: KC-298
    statement: "A random 256-bit key is made on the phone and kept in Android's secure storage, which hands it over only after the phone's fingerprint or PIN. Vault holds it in memory only while it is open."
    status: fact
    confidence: 95
    evidence_ids: [EVD-045]
    investigation: technical-architecture
    notes: "Nothing is stored with it yet. Encrypted storage is the second half of step 2."
    superseded_by: KC-303
  - id: KC-299
    statement: "Vault closes after more than 60 seconds out of sight, or if the clock was set back meanwhile. Its content is covered as soon as it leaves the screen, and release builds block screenshots."
    status: fact
    confidence: 95
    evidence_ids: [EVD-045]
    investigation: hidden-business-rules
    notes: "The 60 seconds are a first guess, long enough to pick a file."
  - id: KC-300
    statement: "If the phone's own lock is switched off, Android destroys the key, and what Vault kept on that phone can no longer be read."
    status: inference
    confidence: 85
    evidence_ids: [EVD-045]
    investigation: hidden-business-rules
    notes: "From Android's documented behaviour. Not tried yet. The backup in step 4 is the way back."
```

## EVD-046

```yaml
id: EVD-046
type: conversation
source: "The owner's message after trying the lock on their phone, 2026-12-24"
received: 2026-12-24
summary: "The lock is accepted, and encrypted storage was asked for."
pipeline: "conversation"
processed: true
claims:
  - id: KC-301
    statement: "The owner tried the lock on their own phone and confirmed that it works."
    status: fact
    confidence: 95
    evidence_ids: [EVD-046]
    investigation: technical-architecture
    notes: "The case where the phone's own lock is removed was not part of it (KC-300)."
```

## EVD-047

```yaml
id: EVD-047
type: code
source: "VaultApp/src/storage, VaultApp/src/lock and VaultApp/storage-check, with the check's run on the owner's Android 17 phone, 2026-12-24"
received: 2026-12-24
summary: "How Vault stores things, and the proof that the files are unreadable without the key."
pipeline: "code"
processed: true
claims:
  - id: KC-302
    statement: "Vault keeps everything, records and files alike, in one database on the phone, encrypted by SQLCipher through the library op-sqlite. A build without encryption refuses to open a vault."
    status: fact
    confidence: 95
    evidence_ids: [EVD-047]
    investigation: technical-architecture
    notes: "One file is one thing to lock and to back up. Neither documents nor their records are stored yet; that is step 3."
  - id: KC-303
    statement: "The random 256-bit key is made on the phone and kept in Android's secure storage, which hands it over only after the fingerprint or PIN. Vault passes it to the database and does not keep it itself."
    status: fact
    confidence: 93
    evidence_ids: [EVD-047]
    investigation: technical-architecture
    notes: "The database holds the key in memory while the vault is open."
  - id: KC-304
    statement: "On a real phone, neither a sample text nor the key could be found in any file the app had written. A wrong key was refused and harmed nothing. A 10 MB file took 0.12 seconds to save and 0.07 to read."
    status: fact
    confidence: 95
    evidence_ids: [EVD-047]
    investigation: technical-architecture
    notes: "Run as a separate app with made-up data. A file without encryption was searched too, to show that the search works."
  - id: KC-305
    statement: "Each new key gets a storage file of its own. If a key is lost, the old file is left where it is, unreadable, and never overwritten."
    status: fact
    confidence: 95
    evidence_ids: [EVD-047]
    investigation: hidden-business-rules
    notes: "Follows the rule that nothing is deleted (KC-169)."
```

## EVD-048

```yaml
id: EVD-048
type: code
source: "VaultApp at commit c6a595f: its tests, its release build, and the checks in VaultApp/storage-check run on the owner's Android 17 phone, 2026-12-24"
received: 2026-12-24
summary: "What was built in steps 3 to 7 without a server, and what was shown to work."
pipeline: "code"
processed: true
claims:
  - id: KC-306
    statement: "A document can be shared into Vault or picked. The person looks at it, and no detail is saved before they confirm it. Replacing keeps the old file, archiving hides a document, and the database itself refuses to delete either."
    status: fact
    confidence: 95
    evidence_ids: [EVD-048]
    investigation: feature-inventory
    notes: "The screens are covered by automated tests, and reading and storing by checks on a phone. Nobody has tried the finished screens on a phone yet."
  - id: KC-307
    statement: "On a real phone, a reminder set by Vault appeared on the right morning, once."
    status: fact
    confidence: 93
    evidence_ids: [EVD-048]
    investigation: feature-inventory
    notes: "A check with a made-up date, without the real app's screens."
  - id: KC-308
    statement: "A backup is one encrypted file that opens only with 12 words. On a real phone, one with a picture was written in 0.46 seconds and brought back into a second vault in 0.35 seconds; wrong words were refused."
    status: fact
    confidence: 95
    evidence_ids: [EVD-048]
    investigation: technical-architecture
    notes: "Both vaults were on the same phone. Moving a backup to a second phone has not been tried."
  - id: KC-309
    statement: "Bringing back a backup failed every time until the check on a real phone found the fault. The automated tests replace that step, so they could not show it."
    status: fact
    confidence: 95
    evidence_ids: [EVD-048]
    investigation: technical-debt
    notes: "Fixed in commit fd350e1. The check on a phone has to be run before each release."
  - id: KC-310
    statement: "Vault cuts off ML Kit's usage statistics. After reading a document on a real phone, there were none waiting to be sent."
    status: fact
    confidence: 93
    evidence_ids: [EVD-048]
    investigation: technical-architecture
  - id: KC-311
    statement: "A copy of the emergency details is kept in Android's secure storage without asking for the fingerprint, so that they can be shown while Vault is closed: name, birth date, blood group, allergies, illnesses, medicines, the last 4 digits of the ABHA number, home address and contacts. Documents and full ID numbers are never in it."
    status: fact
    confidence: 95
    evidence_ids: [EVD-048]
    investigation: hidden-business-rules
    notes: "Anyone holding the phone can read these details. That is their purpose."
  - id: KC-312
    statement: "Calls open the dialler and SOS opens the messaging app, with everything filled in. Vault never says that a message was sent."
    status: fact
    confidence: 90
    evidence_ids: [EVD-048]
    investigation: feature-inventory
    notes: "The app's own version has not been tried on a phone, and some messaging apps may separate several numbers differently."
  - id: KC-313
    statement: "People without a phone have a profile with their own details, contacts and documents. Without contacts of their own, the owner's are used."
    status: fact
    confidence: 93
    evidence_ids: [EVD-048]
    investigation: feature-inventory
  - id: KC-314
    statement: "The map holds 1,134 places for Ahmedabad and Gandhinagar: 866 hospitals, 192 clinics, 32 police stations, 25 blood banks, 13 pharmacies and 6 fire stations. 115 have a phone number. People can add their own places."
    status: fact
    confidence: 95
    evidence_ids: [EVD-048]
    investigation: feature-inventory
  - id: KC-315
    statement: "The map picture takes 12 MB and the roads 34 MB. With them the app is 102 MB for current phones."
    status: fact
    confidence: 95
    evidence_ids: [EVD-048]
    investigation: technical-architecture
  - id: KC-316
    statement: "On a real phone, Vault's planner found a 4.9 km route from the road data in the app in 0.5 to 1.1 seconds the first time, and a new one in 0.03 seconds."
    status: fact
    confidence: 93
    evidence_ids: [EVD-048]
    investigation: technical-architecture
    notes: "The drawn map and spoken directions have only automated tests so far; nobody has driven with them."
  - id: KC-317
    statement: "Kairos works out its routes online, and its engine is made for trip alarms, not for spoken turns. Vault therefore follows the route with code of its own."
    status: fact
    confidence: 90
    evidence_ids: [EVD-048]
    investigation: technical-architecture
  - id: KC-318
    statement: "The demo's code is removed. It stays available under the git tag demo-v1. The real app's id is io.github.vedantjoshi23.vault."
    status: fact
    confidence: 98
    evidence_ids: [EVD-048]
    investigation: repo-structure
  - id: KC-319
    statement: "The app has 107 TypeScript source files with no circular imports, about 1,800 lines of Kotlin, 274 automated tests, 22 Android unit tests and 13 checks for a real phone. All passed on 2026-12-24."
    status: fact
    confidence: 97
    evidence_ids: [EVD-048]
    investigation: repo-structure
    superseded_by: KC-332
  - id: KC-320
    statement: "The app has a README of its own. There is still no CI, so checks run only when somebody starts them."
    status: fact
    confidence: 98
    evidence_ids: [EVD-048]
    investigation: technical-debt
  - id: KC-321
    statement: "The ios folder does not build the current app, because the new Android parts have no iPhone version."
    status: inference
    confidence: 88
    evidence_ids: [EVD-048]
    investigation: repo-structure
    notes: "Not tried."
    superseded_by: KC-387
```

## EVD-049

```yaml
id: EVD-049
type: conversation
source: "The owner's message after trying the finished screens on their phone, 2026-12-24"
received: 2026-12-24
summary: "One fault, one success, and the details of the Supabase project."
pipeline: "conversation"
processed: true
claims:
  - id: KC-322
    statement: "On the owner's phone, documents can be reached by voice. The SOS page closed the app once the location was allowed, so the SOS message could not be tried."
    status: fact
    confidence: 97
    evidence_ids: [EVD-049]
    investigation: feature-inventory
    notes: "The cause is in KC-324."
  - id: KC-323
    statement: "The owner has a Supabase project. For tests they offer a friend's iPhone, or an Android phone if an iPhone is not feasible."
    status: fact
    confidence: 97
    evidence_ids: [EVD-049]
    investigation: technical-architecture
    notes: "An iPhone would need a new version of all of Vault's Android parts, so the tests use an Android phone. The project's address is not recorded here."
```

## EVD-050

```yaml
id: EVD-050
type: code
source: "VaultApp at commit 9445ee9: src/sync, server/1-sync.sql and its check, the unit tests, and the checks run on the owner's Android 17 phone, 2026-12-24"
received: 2026-12-24
summary: "The cause of the fault, and how a person's phones are kept the same."
pipeline: "code"
processed: true
claims:
  - id: KC-324
    statement: "The SOS and Nearby pages closed the app because the app's bundler chose a list of places over the code of the same name. The tests choose the other way round. It is fixed, and a test now refuses such pairs of names."
    status: fact
    confidence: 97
    evidence_ids: [EVD-050]
    investigation: technical-debt
    notes: "Found from the crash report on the phone. The nearest hospital is now also looked up in the checks on a phone."
  - id: KC-325
    statement: "Every change is encrypted on the phone and added to a list on the server. The server's rules let a signed-in person add to and read their own list, and nobody change or delete anything. 32 checks of these rules pass in a Postgres on the computer."
    status: fact
    confidence: 95
    evidence_ids: [EVD-050]
    investigation: technical-architecture
    notes: "The rules have not been run in the real project yet."
  - id: KC-326
    statement: "The sign-in is an email and a password. The owner makes the accounts in Supabase, and public sign-up is meant to be switched off, so that no stranger can use the project and no emails are needed."
    status: fact
    confidence: 90
    evidence_ids: [EVD-050]
    investigation: technical-architecture
    notes: "A detail chosen while building, not by the owner."
  - id: KC-327
    statement: "The 12 words of the backup also open the account on a new phone, so there is one paper to keep."
    status: fact
    confidence: 95
    evidence_ids: [EVD-050]
    investigation: hidden-business-rules
  - id: KC-328
    statement: "ID, bank and insurance details, notes and the ABHA number are encrypted with a second key, so that relatives can later get the first key without it."
    status: fact
    confidence: 95
    evidence_ids: [EVD-050]
    investigation: technical-architecture
    notes: "A document still shows the numbers printed on it (KC-195)."
  - id: KC-329
    statement: "If two phones change the same thing, all phones show the later change, and the server keeps both. What was removed after it was sent stays on the server, encrypted."
    status: fact
    confidence: 95
    evidence_ids: [EVD-050]
    investigation: hidden-business-rules
    notes: "Later is counted in changes, not by the clock."
  - id: KC-330
    statement: "On a real phone, two vaults became the same after exchanging 43 changes, encrypted and opened in under 0.1 seconds. No server was part of it."
    status: fact
    confidence: 93
    evidence_ids: [EVD-050]
    investigation: technical-architecture
  - id: KC-331
    statement: "Signatures on changes and joining by QR code are not built. They matter once somebody else can change a person's records, so they belong to family sharing."
    status: fact
    confidence: 95
    evidence_ids: [EVD-050]
    investigation: technical-architecture
    superseded_by: KC-343
  - id: KC-332
    statement: "The app has 115 TypeScript source files, 291 automated tests, 26 Android unit tests and 13 checks for a real phone. All passed on 2026-12-24."
    status: fact
    confidence: 95
    evidence_ids: [EVD-050]
    investigation: repo-structure
    superseded_by: KC-336
```

## EVD-051

```yaml
id: EVD-051
type: conversation
source: "The owner's message after trying the app again, 2026-12-24"
received: 2026-12-24
summary: "What works for the owner, and one fault."
pipeline: "conversation"
processed: true
claims:
  - id: KC-333
    statement: "The owner says that everything works for them, except that the Nearby page shows no map."
    status: fact
    confidence: 97
    evidence_ids: [EVD-051]
    investigation: feature-inventory
    notes: "They did not list what they tried. An SOS message that arrived, and records shared between two phones, are not named."
```

## EVD-052

```yaml
id: EVD-052
type: code
source: "VaultApp at commit c3f53b0: the map's style, the map engine's version, and the checks run on a Motorola phone with Android 15, 2026-12-24"
received: 2026-12-24
summary: "The cause of the missing map."
pipeline: "code"
processed: true
claims:
  - id: KC-334
    statement: "The map was missing because version 13.6.1 of the map engine cannot read a part of a file kept inside the app. Vault now sets version 13.8.1 itself, which is newer than the one the map library asks for."
    status: fact
    confidence: 97
    evidence_ids: [EVD-052]
    investigation: technical-debt
    notes: "The engine's list of changes names the fault as fixed in 13.7.1. Remove the setting once the map library asks for 13.7.1 or newer."
  - id: KC-335
    statement: "The map's style also filled the middle lines of rivers and canals, which showed water over dry parts of the city. It now fills only areas."
    status: fact
    confidence: 95
    evidence_ids: [EVD-052]
    investigation: technical-debt
    notes: "Hidden until the map could be drawn."
  - id: KC-336
    statement: "The app has 115 TypeScript source files, 292 automated tests, 26 Android unit tests and 14 checks for a real phone. All passed on 2026-12-24. The new check draws the map without a screen."
    status: fact
    confidence: 95
    evidence_ids: [EVD-052]
    investigation: repo-structure
    notes: "The map on the page itself has to be looked at by a person."
    superseded_by: KC-347
```

## EVD-053

```yaml
id: EVD-053
type: conversation
source: "The owner's answer to two questions about their try-out, 2026-12-24"
received: 2026-12-24
summary: "Two results that only a person could confirm, and the start of family sharing."
pipeline: "conversation"
processed: true
claims:
  - id: KC-337
    statement: "An SOS message sent from Vault reached a relative."
    status: fact
    confidence: 95
    evidence_ids: [EVD-053]
    investigation: feature-inventory
    notes: "The owner's word. Which phones and app were used is not recorded."
  - id: KC-338
    statement: "A record added on one of the owner's phones showed up on the other, through the real server."
    status: fact
    confidence: 95
    evidence_ids: [EVD-053]
    investigation: technical-architecture
    notes: "The owner's word."
  - id: KC-339
    statement: "The owner asked for family sharing to be started."
    status: fact
    confidence: 100
    evidence_ids: [EVD-053]
    investigation: feature-inventory
```

## EVD-054

```yaml
id: EVD-054
type: code
source: "VaultApp with family sharing, and its automated tests, server checks and phone checks, 2026-12-24"
received: 2026-12-24
summary: "Family sharing and the nominee as built. Not yet tried by two people on two phones."
pipeline: "code"
processed: true
claims:
  - id: KC-340
    statement: "A person lets a relative see their vault by scanning the QR code on the relative's phone and confirming the name. The code holds only public keys, an invitation and the name, and lets nobody in by itself."
    status: fact
    confidence: 95
    evidence_ids: [EVD-054]
    investigation: user-journeys
    notes: "The relative needs an account and Vault on their own phone."
  - id: KC-341
    statement: "A relative sees the whole vault, including people looked after in it, but not ID, bank and insurance lines, and only the last 4 digits of the ABHA number. They can change nothing and share nothing out. The lines they may not see are locked with a second key that they never get."
    status: fact
    confidence: 95
    evidence_ids: [EVD-054]
    investigation: hidden-business-rules
    notes: "Sharing only some documents is not possible. This was not put to the owner."
  - id: KC-342
    statement: "One relative can be the nominee. They get the second key, and may add and change documents, details, contacts and lines. The owner sees a list of what they did, and can take the right back at any time."
    status: fact
    confidence: 95
    evidence_ids: [EVD-054]
    investigation: hidden-business-rules
  - id: KC-343
    statement: "Once a person shares, each change carries an Ed25519 signature. Phones ignore changes signed by anybody but the person or their current nominee, and the server refuses unsigned ones. All of the person's own phones then need this version of Vault."
    status: fact
    confidence: 95
    evidence_ids: [EVD-054]
    investigation: technical-architecture
    notes: "The first permission has every entry sent again, signed."
  - id: KC-344
    statement: "When sharing ends, the server gives nothing more, and Vault deletes the copy on the relative's phone the next time it reaches the server. The keys are not changed, and Vault says that nobody can be sure that a copy is gone."
    status: fact
    confidence: 95
    evidence_ids: [EVD-054]
    investigation: technical-architecture
    notes: "New keys after each removal would mean sending all files again."
  - id: KC-345
    statement: "A relative cannot leave a shared vault by themselves. Only its owner can end the sharing."
    status: fact
    confidence: 95
    evidence_ids: [EVD-054]
    investigation: hidden-business-rules
    notes: "A gap, not a decision."
  - id: KC-346
    statement: "The QR code is read by Google Play services, so Vault does not ask for the camera. The first time, the reader may need the internet."
    status: fact
    confidence: 92
    evidence_ids: [EVD-054]
    investigation: technical-architecture
    notes: "Not tried on a phone yet."
    superseded_by: KC-349
  - id: KC-347
    statement: "The app has 124 TypeScript source files, 304 automated tests, 28 Android unit tests, 81 checks of the server's rules and 14 checks for a real phone. All passed on 2026-12-24."
    status: fact
    confidence: 95
    evidence_ids: [EVD-054]
    investigation: repo-structure
    superseded_by: KC-356
```

## EVD-055

```yaml
id: EVD-055
type: conversation
source: "The owner's message after trying family sharing on their two phones, 2026-12-24"
received: 2026-12-24
summary: "Family sharing works between two accounts on two phones."
pipeline: "conversation"
processed: true
claims:
  - id: KC-348
    statement: "Sharing a vault, the nominee, ending the sharing and two people sharing with each other all worked for the owner, on a Nothing and a Motorola phone with two accounts and the real server."
    status: fact
    confidence: 95
    evidence_ids: [EVD-055]
    investigation: feature-inventory
    notes: "The owner's word. They played both people; no relative has tried it yet."
  - id: KC-349
    statement: "The QR code is read by Google Play services, so Vault does not ask for the camera. Joining worked on the owner's phones."
    status: fact
    confidence: 93
    evidence_ids: [EVD-054, EVD-055]
    investigation: technical-architecture
    notes: "That the code was scanned follows from sharing having worked: there is no other way to join."
```

## EVD-056

```yaml
id: EVD-056
type: code
source: "VaultApp/android/app/build.gradle and VaultApp/scripts/make-signing-key.sh, tried with a throwaway key, 2026-12-24"
received: 2026-12-24
summary: "How Vault gets the owner's own signing key."
pipeline: "code"
processed: true
claims:
  - id: KC-350
    statement: "Until now every build was signed with React Native's debug key, which is in the public repository. Anybody could make an app that a phone takes as an update of Vault."
    status: fact
    confidence: 98
    evidence_ids: [EVD-056]
    investigation: technical-debt
    notes: "Real documents wait until this is replaced on both phones."
  - id: KC-351
    statement: "The build uses the owner's own key once it exists, from a folder outside the project. The owner has not made it yet. Changing the key means removing Vault from each phone, which erases its vault, so a backup has to be opened on another phone first."
    status: fact
    confidence: 96
    evidence_ids: [EVD-056]
    investigation: technical-debt
    superseded_by: KC-353
```

## EVD-057

```yaml
id: EVD-057
type: conversation
source: "The owner's messages about the backup and the new build, 2026-12-24"
received: 2026-12-24
summary: "A backup opened on a second phone."
pipeline: "conversation"
processed: true
claims:
  - id: KC-352
    statement: "The owner opened a backup file from one phone on their other phone with the 12 words, and says that it worked as expected. They also restored it on the Motorola with the build signed by their own key."
    status: fact
    confidence: 95
    evidence_ids: [EVD-057]
    investigation: technical-architecture
    notes: "The owner's word. It was done with test documents."
```

## EVD-058

```yaml
id: EVD-058
type: code
source: "The build signed with the owner's key, and its installation on the owner's two phones, 2026-12-24"
received: 2026-12-24
summary: "The debug key is no longer on the owner's phones."
pipeline: "code"
processed: true
claims:
  - id: KC-353
    statement: "The owner has made their own signing key, and both of their phones have a build signed with it. The key is outside the project. Vault on each phone was removed first, because Android does not let the key change."
    status: fact
    confidence: 98
    evidence_ids: [EVD-058]
    investigation: technical-debt
    notes: "Whether the owner has copied the key to two safe places is not known."
```

## EVD-059

```yaml
id: EVD-059
type: conversation
source: "The owner's message after restoring the Nothing phone, 2026-12-24"
received: 2026-12-24
summary: "A gap in Replace, and a question about deleting."
pipeline: "conversation"
processed: true
claims:
  - id: KC-354
    statement: "The owner found that Vault offers no way to see past versions of a document, and asked whether it will have a way to delete one."
    status: fact
    confidence: 98
    evidence_ids: [EVD-059]
    investigation: feature-inventory
    notes: "A question. The rule that no document has a delete button (KC-197) still stands."
```

## EVD-060

```yaml
id: EVD-060
type: code
source: "VaultApp with the page of older versions, 2026-12-24"
received: 2026-12-24
summary: "Older versions can be opened."
pipeline: "code"
processed: true
claims:
  - id: KC-355
    statement: "A document that was replaced has a page with all its versions, and each can be opened. An old one is marked as older while it is on the screen."
    status: fact
    confidence: 95
    evidence_ids: [EVD-060]
    investigation: feature-inventory
    notes: "Whoever may see the document may see its older versions too."
  - id: KC-356
    statement: "The app has 126 TypeScript source files, 304 automated tests, 28 Android unit tests, 81 checks of the server's rules and 14 checks for a real phone."
    status: fact
    confidence: 95
    evidence_ids: [EVD-060]
    investigation: repo-structure
    superseded_by: KC-360
```

## EVD-061

```yaml
id: EVD-061
type: conversation
source: "The owner's answer about deleting documents, 2026-12-24"
received: 2026-12-24
summary: "One narrow exception to the rule that nothing is deleted."
pipeline: "conversation"
processed: true
claims:
  - id: KC-357
    statement: "A document can be deleted for ever, by the vault's owner only, from the archived documents, after a warning and a second yes. It goes from the owner's phones, the relatives' phones and the server. Nothing else can be deleted, and owners can still close their own account."
    status: fact
    confidence: 98
    evidence_ids: [EVD-061]
    investigation: hidden-business-rules
    notes: "The owner was shown this proposal, with its limits for backups and copies, and said to build it this way."
```

## EVD-062

```yaml
id: EVD-062
type: code
source: "VaultApp and server/3-delete.sql with deleting for ever, 2026-12-24"
received: 2026-12-24
summary: "How deleting works."
pipeline: "code"
processed: true
claims:
  - id: KC-358
    statement: "Deleting leaves a signed mark with an id and a time. The phone's database refuses to delete a document without one. The mark wins over any later change, also from a phone that was away, and a nominee's is not accepted."
    status: fact
    confidence: 95
    evidence_ids: [EVD-062]
    investigation: hidden-business-rules
  - id: KC-359
    statement: "The owner's phones remove the files and entries of a deleted document from the server, and keep trying until none is left. It needs server/3-delete.sql, which lets a signed-in person remove their own files and entries and nobody else's."
    status: fact
    confidence: 95
    evidence_ids: [EVD-062]
    investigation: technical-architecture
    notes: "Whoever gets hold of a person's sign-in could empty their part of the server, but not read it or reach the phones. The script has not been run in the real project yet."
  - id: KC-360
    statement: "The app has 126 TypeScript source files, 309 automated tests, 28 Android unit tests, 94 checks of the server's rules and 14 checks for a real phone."
    status: fact
    confidence: 95
    evidence_ids: [EVD-062]
    investigation: repo-structure
    notes: "The phone checks have a new part for deleting, which has not run on a phone yet."
    superseded_by: KC-362
```

## EVD-063

```yaml
id: EVD-063
type: code
source: "Checks of deleting for ever on a phone, an emulator and the real project, 2026-12-25"
received: 2026-12-25
summary: "Deleting works outside the automated tests too."
pipeline: "code"
processed: true
claims:
  - id: KC-361
    statement: "server/3-delete.sql has been run in the real Supabase project. Its function exists there and refuses anybody who is not signed in."
    status: fact
    confidence: 95
    evidence_ids: [EVD-063]
    investigation: technical-architecture
    notes: "The owner ran it. Asked from outside without signing in. Removing a real entry there has not been watched yet."
  - id: KC-362
    statement: "The app has 126 TypeScript source files, 310 automated tests, 28 Android unit tests, 94 checks of the server's rules and 14 checks for a real phone. All of them pass, those for deleting included."
    status: fact
    confidence: 95
    evidence_ids: [EVD-063]
    investigation: repo-structure
    notes: "The phone checks ran on a Nothing A142 with Android 17. On an emulator, a made-up document with two versions was archived and deleted in the real app, and was still gone after a restart."
    superseded_by: KC-369
```

## EVD-064

```yaml
id: EVD-064
type: conversation
source: "The owner's messages of 2026-12-25 after trying deleting"
received: 2026-12-25
summary: "Deleting works on two devices. Three things are missing."
pipeline: "conversation"
processed: true
claims:
  - id: KC-363
    statement: "Deleting a document reached the owner's second device, through the real server."
    status: fact
    confidence: 95
    evidence_ids: [EVD-064]
    investigation: feature-inventory
    notes: "A Nothing phone and an Android emulator, tried by the owner."
  - id: KC-364
    statement: "The owner wants to send their QR code from Vault, to choose a relative's code from the photos, and to log out of an account. They asked whether the still maps are intended."
    status: fact
    confidence: 98
    evidence_ids: [EVD-064]
    investigation: feature-inventory
```

## EVD-065

```yaml
id: EVD-065
type: code
source: "VaultApp with sending codes, the large map and logging out, 2026-12-25"
received: 2026-12-25
summary: "How the three work."
pipeline: "code"
processed: true
claims:
  - id: KC-365
    statement: "A person can send their code as a picture through the phone's share menu, and choose a relative's code from the phone's photos. Vault draws and reads the picture on the phone and gets only the picture that is chosen. A name in a code proves nothing, so Vault warns when it came as a picture."
    status: fact
    confidence: 95
    evidence_ids: [EVD-065]
    investigation: technical-architecture
    notes: "ML Kit's barcode reader is part of the app now, which adds about 5 MB."
  - id: KC-366
    statement: "The small maps stay still, because a moving one would catch the finger that scrolls the page. A press opens a large map that can be moved and zoomed, also by number and voice. While driving, the map can be moved too, and follows the phone again when asked."
    status: fact
    confidence: 95
    evidence_ids: [EVD-065]
    investigation: feature-inventory
    superseded_by: KC-384
  - id: KC-367
    statement: "Logging out takes the vault, its key, the vaults of relatives, the emergency card and the reminders off the phone. Vault refuses while anything has not reached the account. Another account can then be used on the phone."
    status: fact
    confidence: 95
    evidence_ids: [EVD-065]
    investigation: technical-architecture
  - id: KC-368
    statement: "A person can end the sign-in of all their other phones from one of them. Those phones stop getting anything new within an hour, but what they hold stays on them."
    status: inference
    confidence: 85
    evidence_ids: [EVD-065]
    investigation: technical-architecture
    notes: "The hour comes from how long a Supabase sign-in lasts by default. Not yet watched on the real server."
    superseded_by: KC-371
  - id: KC-369
    statement: "The app has 128 TypeScript source files, 315 automated tests, 28 Android unit tests, 94 checks of the server's rules and 18 checks for a real phone. All of them passed on 2026-12-25."
    status: fact
    confidence: 95
    evidence_ids: [EVD-065]
    investigation: repo-structure
    superseded_by: KC-373
```

## EVD-066

```yaml
id: EVD-066
type: conversation
source: "The owner's message of 2026-12-25 after trying sharing by picture and logging out"
received: 2026-12-25
summary: "One works, one does not."
pipeline: "conversation"
processed: true
claims:
  - id: KC-370
    statement: "Sharing the QR code from Vault worked for the owner. Logging out the other phone from the emulator did not: the Nothing phone stayed open."
    status: fact
    confidence: 95
    evidence_ids: [EVD-066]
    investigation: feature-inventory
```

## EVD-067

```yaml
id: EVD-067
type: code
source: "VaultApp with phones that notice being logged out, 2026-12-25, and the source of Supabase's sign-in server"
received: 2026-12-25
summary: "Why it did not work, and what happens now."
pipeline: "code"
processed: true
claims:
  - id: KC-371
    statement: "Supabase ends the other sign-ins at once, but a pass that was given out stays good for up to an hour, and Vault did not ask whether its sign-in still existed. Now it asks before every compare. A phone that was logged out covers the whole vault until the person signs in, also after a restart and without the internet."
    status: fact
    confidence: 92
    evidence_ids: [EVD-067]
    investigation: technical-architecture
    notes: "Read in Supabase's source and tested with a stand-in server. Not yet watched on the real one."
    superseded_by: KC-376
  - id: KC-372
    statement: "A phone that was logged out keeps its documents, encrypted, until somebody takes the vault off it there. Vault does not erase it by itself, because something on it may not have reached the account."
    status: inference
    confidence: 85
    evidence_ids: [EVD-067]
    investigation: feature-inventory
    notes: "A choice made while building. The owner has not decided on it."
  - id: KC-373
    statement: "The app has 129 TypeScript source files, 318 automated tests, 28 Android unit tests, 94 checks of the server's rules and 18 checks for a real phone."
    status: fact
    confidence: 95
    evidence_ids: [EVD-067]
    investigation: repo-structure
    notes: "The phone checks last ran before this change, which has no Android code in it."
    superseded_by: KC-380
```

## EVD-068

```yaml
id: EVD-068
type: conversation
source: "The owner's message of 2026-12-25 after trying the logged-out notice"
received: 2026-12-25
summary: "Two faults seen on the phones."
pipeline: "conversation"
processed: true
claims:
  - id: KC-374
    statement: "Headings lost the bottoms of letters such as g. Comparing did not log out the Nothing phone, nor the emulator."
    status: fact
    confidence: 95
    evidence_ids: [EVD-068]
    investigation: feature-inventory
```

## EVD-069

```yaml
id: EVD-069
type: code
source: "VaultApp and Supabase's own sign-in server v2.200.0, run on the Mac with made-up accounts, 2026-12-25"
received: 2026-12-25
summary: "What the real sign-in server answers, and what Vault does with it."
pipeline: "code"
processed: true
claims:
  - id: KC-375
    statement: "Supabase lets only a living sign-in end the others: a phone that was itself logged out gets 403 session_not_found, and nothing happens to the other phones. Vault now closes such a phone and says so. Before, it only asked to sign in again."
    status: fact
    confidence: 97
    evidence_ids: [EVD-069]
    investigation: technical-architecture
    notes: "Run against the real server software with the app's own code, in both directions, also with a pass that had run out. The hosted project may run another version."
  - id: KC-376
    statement: "Supabase ends the other sign-ins at once, but a pass that was given out stays good for up to an hour. Vault therefore asks before every compare whether its sign-in still exists. A phone that was logged out covers the whole vault until the person signs in, also after a restart and without the internet."
    status: fact
    confidence: 96
    evidence_ids: [EVD-069]
    investigation: technical-architecture
  - id: KC-377
    statement: "What the person asks for on the account screen waits for a compare that is running. Before, it was dropped without a word."
    status: fact
    confidence: 95
    evidence_ids: [EVD-069]
    investigation: technical-architecture
  - id: KC-378
    statement: "On the owner's phones the likely reason was that the emulator still had the version without this check, and that its own sign-in had been ended first."
    status: inference
    confidence: 75
    evidence_ids: [EVD-068, EVD-069]
    investigation: feature-inventory
    notes: "The emulator's version was looked up. The order of the presses was not."
  - id: KC-379
    statement: "The heading font needs a line height of 1.2 times its size. Headings had 1.05 to 1.15, so Android cut off the bottoms of g, p and y on every screen with such a heading."
    status: fact
    confidence: 95
    evidence_ids: [EVD-068, EVD-069]
    investigation: technical-architecture
  - id: KC-380
    statement: "The app has 129 TypeScript source files, 321 automated tests, 28 Android unit tests, 94 checks of the server's rules and 18 checks for a real phone."
    status: fact
    confidence: 95
    evidence_ids: [EVD-069]
    investigation: repo-structure
    notes: "The phone checks last ran before the last two changes, which have no Android code in them."
    superseded_by: KC-385
```

## EVD-070

```yaml
id: EVD-070
type: conversation
source: "The owner's messages of 2026-12-25 on logging out, version 1.0 and the numbers on the map"
received: 2026-12-25
summary: "One works, one does not."
pipeline: "conversation"
processed: true
claims:
  - id: KC-381
    statement: "Logging out the other phones worked for the owner on both devices. The owner called this version ready for Android phones; it is tagged android-v1.0."
    status: fact
    confidence: 95
    evidence_ids: [EVD-070]
    investigation: feature-inventory
  - id: KC-382
    statement: "A tap on a number selects that place, on the small map and on the large one. Only the button for the full screen opens the large map."
    status: fact
    confidence: 95
    evidence_ids: [EVD-070]
    investigation: feature-inventory
```

## EVD-071

```yaml
id: EVD-071
type: code
source: "VaultApp 1.1 and the source of its map library, tried on an emulator without any real data, 2026-12-25"
received: 2026-12-25
summary: "Why the numbers did not work, and how they do now."
pipeline: "code"
processed: true
claims:
  - id: KC-383
    statement: "The numbers on the map never heard a finger on a real phone: the map library puts them in a holder without a size, and React Native finds nothing in it. The library reports the tap on the marker itself, and passes it on to the map. Vault now listens to that report."
    status: fact
    confidence: 97
    evidence_ids: [EVD-071]
    investigation: technical-architecture
    notes: "Read in the source of both. The tests before called the number directly and could not notice."
  - id: KC-384
    statement: "The small maps stay still, because a moving one would catch the finger that scrolls the page. The button opens a large map that can be moved and zoomed, also by number and voice. While driving, the map can be moved too, and follows the phone again when asked. Of numbers close together, the one nearest to the finger opens."
    status: fact
    confidence: 96
    evidence_ids: [EVD-070, EVD-071]
    investigation: technical-architecture
    notes: "All six numbers were tapped on both maps on the emulator, two pairs of them overlapping, and each opened its own place."
  - id: KC-385
    statement: "The app has 129 TypeScript source files, 323 automated tests, 28 Android unit tests, 94 checks of the server's rules and 18 checks for a real phone."
    status: fact
    confidence: 95
    evidence_ids: [EVD-071]
    investigation: repo-structure
    notes: "The phone checks last ran before the last three changes, which have no Android code in them."
    superseded_by: KC-391
```

## EVD-072

```yaml
id: EVD-072
type: conversation
source: "The owner's messages of 2026-12-25 on version 1.1 and the iPhone"
received: 2026-12-25
summary: "Android 1.1 is accepted, and the iPhone comes next."
pipeline: "conversation"
processed: true
claims:
  - id: KC-386
    statement: "The owner approved Android 1.1 and asked for the iPhone version to be checked and built next."
    status: fact
    confidence: 95
    evidence_ids: [EVD-072]
    investigation: feature-inventory
    notes: "Which iPhone to use, and whether there is a paid Apple developer account, is not known yet."
    superseded_by: KC-394
```

## EVD-073

```yaml
id: EVD-073
type: code
source: "VaultApp for iPhone, built with Xcode 27.1 and tried on a simulator with iOS 18.3 and made-up documents, 2026-12-25"
received: 2026-12-25
summary: "What the iPhone version does, and what a simulator cannot show."
pipeline: "code"
processed: true
claims:
  - id: KC-387
    statement: "The current app builds and runs on an iPhone simulator, from the same screens as on Android and with an iPhone version of every native part. It needs iOS 16.4 or later, and uses the same app id and version number as on Android."
    status: fact
    confidence: 97
    evidence_ids: [EVD-073]
    investigation: technical-architecture
  - id: KC-388
    statement: "On the simulator these worked: setting up the encrypted vault, adding a photo and a PDF, reading their details, sharing into Vault with a locked PDF, a backup and its return into a new installation, reminders, the emergency page, choosing a contact, the offline map, a route with its turns, numbers and the keypad."
    status: fact
    confidence: 95
    evidence_ids: [EVD-073]
    investigation: feature-inventory
    notes: "The text of pictures is read by Apple's own reader, on the phone."
  - id: KC-389
    statement: "Not tried, because they need a real iPhone: Face ID on a real phone, taking the passcode away, calls, messages, scanning a code with the camera, voice in daily use, directions while moving, and sharing from WhatsApp or DigiLocker. Sync and the family were not tried on the iPhone version either."
    status: fact
    confidence: 95
    evidence_ids: [EVD-073]
    investigation: technical-debt
  - id: KC-390
    statement: "The try-out found three faults that the automated tests could not see: a shared file was ignored, a second letter typed quickly could get lost and make a right password wrong, and a vault that came from a backup or another phone never asked to send reminders. All three are fixed; the last one was there on Android too."
    status: fact
    confidence: 95
    evidence_ids: [EVD-073]
    investigation: technical-architecture
    notes: "The lost letter comes from React Native 0.89. The fix is in KeepTyping.m, and can go when React Native no longer needs it."
  - id: KC-391
    statement: "The app has 130 TypeScript source files, 326 automated tests, 28 Android and 42 iPhone unit tests, 94 checks of the server's rules and 18 checks for a real Android phone."
    status: fact
    confidence: 95
    evidence_ids: [EVD-073]
    investigation: repo-structure
    notes: "The phone checks last ran before the iPhone work."
    superseded_by: KC-397
```

## EVD-074

```yaml
id: EVD-074
type: conversation
source: "The owner's messages of 2026-12-25 about the voice, and about when the iPhone matters"
received: 2026-12-25
summary: "One voice on every phone is wanted, and the iPhone waits."
pipeline: "conversation"
processed: true
claims:
  - id: KC-392
    statement: "The owner does not like how Vault sounds, and that it sounds different on each phone. They want one voice that reads English naturally and pronounces names well, without mocking or favouring any accent."
    status: fact
    confidence: 95
    evidence_ids: [EVD-074]
    investigation: feature-inventory
  - id: KC-393
    statement: "Of five ways to do this, the owner chose Google's own voices on the phone, with a Voice setting to choose one by ear."
    status: fact
    confidence: 95
    evidence_ids: [EVD-074]
    investigation: feature-inventory
    notes: "Google's newer human-like voices were looked at too. They run on a few recent phones only and have no Indian English, as of 2026-12-25."
  - id: KC-394
    statement: "The iPhone version is kept but not used until the owner sees that people accept the app. Work goes on for Android."
    status: fact
    confidence: 95
    evidence_ids: [EVD-074]
    investigation: feature-inventory
```

## EVD-075

```yaml
id: EVD-075
type: code
source: "VaultApp with the Voice setting, 2026-12-25"
received: 2026-12-25
summary: "How Vault chooses its voice, and how it words what it says."
pipeline: "code"
processed: true
claims:
  - id: KC-395
    statement: "Vault speaks with an Indian English voice that works without the internet, from Google's speech app if the phone has it, or else from the phone's own. The person can choose another voice and one of three speeds on the Voice screen, and hears each choice at once. The choice stays on that phone."
    status: fact
    confidence: 95
    evidence_ids: [EVD-075]
    investigation: feature-inventory
    notes: "Voices are called Voice 1, Voice 2 and so on, never by accent. Which voices exist depends on the phone, so the same voice on every phone is likely but not certain."
  - id: KC-396
    statement: "Directions are reworded before they are spoken: two steps become one flowing sentence, a road is called by its name and not also by its number, and short forms such as NH and Dr. are said in full."
    status: fact
    confidence: 95
    evidence_ids: [EVD-075]
    investigation: technical-architecture
    notes: "The written directions stay as they are. The wording is in src/map/wording.ts."
  - id: KC-397
    statement: "The app has 132 TypeScript source files, 347 automated tests, 32 Android and 42 iPhone unit tests, 94 checks of the server's rules and 18 checks for a real Android phone."
    status: fact
    confidence: 95
    evidence_ids: [EVD-075]
    investigation: repo-structure
    notes: "The phone checks and the iPhone unit tests last ran before the Voice setting."
    superseded_by: KC-403
```

## EVD-076

```yaml
id: EVD-076
type: conversation
source: "The owner's message of 2026-12-25 on using the voice where other people talk"
received: 2026-12-25
summary: "Other people's words must not steer Vault."
pipeline: "conversation"
processed: true
claims:
  - id: KC-398
    statement: "Where others are talking, their words are taken for commands, and a chance \"yes\" or \"cancel\" counts as an answer. The owner wants answers of their own choosing that can replace yes and no, and wants to open the keypad and end listening by voice."
    status: fact
    confidence: 95
    evidence_ids: [EVD-076]
    investigation: feature-inventory
  - id: KC-399
    statement: "The owner suggested a small language model on the phone that picks out the right person's commands. It is not used: it reads text and cannot tell who spoke. Models that compare voices are often wrong on speech as short as one word, about 8 to 10 times in 100 for one second in a published test, before noise is added."
    status: inference
    confidence: 80
    evidence_ids: [EVD-076]
    investigation: technical-architecture
    notes: "From arXiv 2609.25007, read in a summary only and not tried here. It may be worth another look if the name and the own words are not enough."
```

## EVD-077

```yaml
id: EVD-077
type: code
source: "VaultApp with the Noisy places screen, 2026-12-25"
received: 2026-12-25
summary: "What Vault takes as a command or an answer."
pipeline: "code"
processed: true
claims:
  - id: KC-400
    statement: "On the Noisy places screen a person can choose that only what follows the word Vault counts as a command. \"Emergency\" and \"SOS\" work without it, and so does everything on the emergency page. Until it is chosen, everything heard counts, as before."
    status: fact
    confidence: 95
    evidence_ids: [EVD-077]
    investigation: hidden-business-rules
  - id: KC-401
    statement: "A person can choose their own words for yes and no, of two or more words each. They then replace yes, no and cancel, or count beside them if the person wants that. Vault shows the words on the screen when it asks and never reads them out. A tap on YES or CANCEL always works, and silence is still never a yes."
    status: fact
    confidence: 95
    evidence_ids: [EVD-077]
    investigation: hidden-business-rules
    notes: "The words guard against chance, not against someone who can read the screen. They are kept on the phone outside the vault, so that they work on the emergency page while the vault is closed."
  - id: KC-402
    statement: "\"Keypad\" opens the keypad, and \"close\" or \"stop listening\" ends listening, both at once and without a read-back."
    status: fact
    confidence: 95
    evidence_ids: [EVD-077]
    investigation: hidden-business-rules
  - id: KC-403
    statement: "The app has 135 TypeScript source files, 387 automated tests, 32 Android and 42 iPhone unit tests, 94 checks of the server's rules and 18 checks for a real Android phone."
    status: fact
    confidence: 95
    evidence_ids: [EVD-077]
    investigation: repo-structure
    notes: "The phone checks and the iPhone unit tests last ran before the Voice setting."
    superseded_by: KC-410
```

## EVD-078

```yaml
id: EVD-078
type: conversation
source: "The owner's message of 2026-12-25 after using Vault in noisy places, and the voice names in the phone's log"
received: 2026-12-25
summary: "The voice settings work in real use."
pipeline: "conversation"
processed: true
claims:
  - id: KC-404
    statement: "The owner tried the voice settings in noisy places on their Nothing phone, and they worked perfectly."
    status: fact
    confidence: 95
    evidence_ids: [EVD-078]
    investigation: feature-inventory
  - id: KC-405
    statement: "That phone has four Indian English voices from Google that work without the internet."
    status: fact
    confidence: 95
    evidence_ids: [EVD-078]
    investigation: technical-architecture
    notes: "en-in-x-ena-local, en-in-x-enc-local, en-in-x-end-local and en-in-x-ene-local."
```

## EVD-079

```yaml
id: EVD-079
type: conversation
source: "The owner's messages of 2026-12-25 on being found on Google Play"
received: 2026-12-25
summary: "A new name and a new icon."
pipeline: "conversation"
processed: true
claims:
  - id: KC-406
    statement: "The owner renamed the app from Vault to Oritra, from Orion and Mitra, two things they associate themselves with. They wanted a catchy word of their own that has nothing to do with what the app does."
    status: fact
    confidence: 95
    evidence_ids: [EVD-079]
    investigation: business-vision
    notes: "A first look found no app of that name on Google Play in India. The trademark register was not searched. oritra.com belongs to someone else since 2018; oritra.in was free on that day."
  - id: KC-407
    statement: "The icon is a crystal ring with the three stars of Orion's belt, made by the owner with an image generator, and used uncropped with the generator's mark painted out."
    status: fact
    confidence: 95
    evidence_ids: [EVD-079]
    investigation: business-vision
    notes: "The artwork is in brand/final."
```

## EVD-080

```yaml
id: EVD-080
type: code
source: "Oritra after the rename, 2026-12-25"
received: 2026-12-25
summary: "What the new name changed and what it did not."
pipeline: "code"
processed: true
claims:
  - id: KC-408
    statement: "The app calls itself Oritra everywhere. The place where a person's papers are kept is still called the vault. The app id, the signing key, the folders of the code and the .vault ending of backup files keep the old name, so that phones with Vault get Oritra as an update and keep their data."
    status: fact
    confidence: 95
    evidence_ids: [EVD-080]
    investigation: technical-architecture
  - id: KC-409
    statement: "Where the name has to come first, Oritra answers to its new name in the several ways a recogniser may write it, and to Vault as before."
    status: fact
    confidence: 90
    evidence_ids: [EVD-080]
    investigation: technical-architecture
    notes: "The spellings are a guess, tested with written sentences only. How a phone really writes the word was not heard yet."
  - id: KC-410
    statement: "The app has 135 TypeScript source files, 409 automated tests, 32 Android and 42 iPhone unit tests, 94 checks of the server's rules and 18 checks for a real Android phone."
    status: fact
    confidence: 95
    evidence_ids: [EVD-080]
    investigation: repo-structure
    notes: "The phone checks and the iPhone unit tests last ran before the Voice setting, and the iPhone version was not built after the rename."
```

## Investigation coverage

| Investigation | Current claims | Weakest | State |
| --- | --- | --- | --- |
| `repo-structure` | 11 | 95 | Approved: `DISC-REPO-STRUCTURE`. |
| `business-vision` | 20 | 45 | Draft: `DISC-BUSINESS-VISION`. The owner has confirmed its one-sentence vision only. |
| `feature-inventory` | 68 | 45 | Draft: `DISC-FEATURE-INVENTORY`. |
| `user-journeys` | 17 | 55 | Draft: `DISC-USER-JOURNEYS`. |
| `data-model` | 13 | 65 | Draft: `DISC-DATA-MODEL`. |
| `domain-discovery` | 5 | 55 | Draft: `DISC-DOMAIN-DISCOVERY`. Checked for events: none exist. |
| `technical-architecture` | 83 | 76 | Draft: `DISC-TECHNICAL-ARCHITECTURE`. |
| `hidden-business-rules` | 65 | 50 | Draft: `DISC-HIDDEN-BUSINESS-RULES`. |
| `technical-debt` | 22 | 85 | Draft: `DISC-TECHNICAL-DEBT`. |
| `recommendations` | 5 | 100 | Draft: `DISC-RECOMMENDATIONS`. It sums up the other nine; its claims are about process. |

## Open gaps

**Held for the owner's read-through**

1. The steps proposed for people without a phone and nominees (KC-175, KC-180).
   The plan itself, `ADR-0001` and `ADR-0002`, was approved on 2026-12-24 (KC-262).
2. The rest of Business Vision, the Feature Inventory, the measure of success (KC-127) and the name "vault
   manager" (KC-140).

**Before real documents go in**

3. The lock, encryption and real position listed in KC-250. A check of the
   law by someone qualified is needed before any outside family uses Vault
   (KC-257).
4. A working backup and restore, and a working sync, tried on a second phone
   (KC-249, KC-273).
5. Today's app has no lock or encryption (KC-046), and its SOS address is
   fixed (KC-191).

**Whenever possible**

6. One short session with a senior user. There has been none (KC-061).

## Entry check (`OV-000` section 4)

- [x] At least one evidence item is logged.
- [x] Nine areas have fact or inference claims, and `recommendations`
      sums them up.
- [x] Gaps that would change the conclusions have been raised with the owner.
