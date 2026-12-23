# Handoff: Personal & Family Digital Vault — Flutter implementation

## Overview
A unified document and emergency-information app for Indian households. One person (typically 25–40) sets it up and also manages their parents' papers; senior citizens are first-class users, so **every screen can be operated by voice or by typing a number**. The app pulls issued documents from DigiLocker / Google Drive / Parivahan, organises them by category, holds a personal-information repository, and provides an emergency profile plus an offline nearby-services map with turn-by-turn routes.

## About the design files
Everything in `design/` is a **design reference built in HTML** — a clickable prototype showing intended look, copy and behaviour. It is not production code and should not be ported line by line. Recreate these designs in Flutter using idiomatic widgets (`Scaffold`, `CustomScrollView`, `ListView`, `GridView`) and the project's chosen state management. Where this document and the HTML disagree, this document wins.

Open the prototype: serve the `design/` folder over any static server (`python3 -m http.server`) and load `Vault Prototype.dc.html`. It runs the full flow — onboarding → home → category → document → emergency → info → nearby → route — plus the voice/keypad layer.

## Fidelity
**High-fidelity.** Colours, type sizes, spacing and copy are final. Reproduce them exactly. The one deliberate placeholder is the **map**: it is schematic geometry (grid lines + two road bands), to be replaced by a real offline map (see *Map* below). Document preview thumbnails are also placeholders (diagonal hatch fill).

---

## Design tokens

The visual language is the "Industry" system: a light technical ground, one steel-blue accent, square corners, hairline borders, and `+` registration marks at the corners of framed objects. **Nothing is rounded. Cards have no fill — they are line drawings.** The one solid object on screen is the primary button.

### Colour
| Token | Hex | Use |
|---|---|---|
| `bg` | `#f2f2f3` | screen ground |
| `text` | `#1d1f20` | body ink |
| `divider` | `#1d1f20` @ 16% | all hairlines (1 px) |
| `accent` | `#5980a6` | number badges, primary button fill, map markers |
| `accent100` | `#eef6ff` | hover / pressed tint, emergency banner card |
| `accent200` | `#d6ebff` | pressed tint, map road fill |
| `accent400` | `#94bce3` | chip + tag borders |
| `accent700` | `#416180` | small accent text (step numbers) |
| `accent800` | `#2c455d` | figure numerals, secondary accent text, active nav |
| `accent900` | `#1d2d3d` | dark headers (home, onboarding, emergency), listening state |
| on-dark ink | `#f2f2f3` | text on `accent900` |

Muted ink is `rgba(29,31,32,.5)` / `.55` / `.6` depending on context (see per-component notes). In Flutter: `Color(0xFF1D1F20).withOpacity(0.55)`.

### Type
Three families, all from Google Fonts:
- **Barlow Condensed** 600 — headings, titles, numerals (`cond`)
- **Barlow** 300/400/500/600 — body (`body`)
- **IBM Plex Mono** 400/500 — labels, metadata, numbers, all-caps chrome (`mono`, letter-spacing `0.04em`)

| Role | Family | Size | Notes |
|---|---|---|---|
| Screen title (dark header) | Cond 600 | 30 | line-height 1.05 |
| Section title (light header) | Cond 600 | 21–22 | line-height 1.1 |
| Tile numeral | Cond 600 | 34 | accent800, right-aligned |
| Card title | Cond 600 | 18 | |
| Body | Barlow 400 | 13.5–15.5 | list rows 15.5 |
| Eyebrow | Mono 500 | 10 | uppercase, letter-spacing 0.14em, ink @50% |
| Metadata | Mono 400/500 | 9.5–12.5 | uppercase where shown |
| Nav label | Mono 500 | 9.5 | uppercase, letter-spacing 0.08em |

**Accessibility floor:** no interactive target below 44 dp. Body text must honour the system text-scale factor up to 1.3× without clipping — lists are vertical, so let rows grow.

### Spacing & geometry
- Screen horizontal padding: **16** (onboarding uses 18)
- Section vertical rhythm: **14–16** between blocks
- Grid gap: **10** (home tiles), **8** (action tiles, service tiles)
- Border radius: **0** everywhere
- Borders: **1 px** divider; badges/markers use a 2–3 px `bg`-coloured outline to separate from the map

### The "blueprint" frame
A recurring container: 1 px divider border, transparent fill, square, with four `+` registration marks at the corners. In Flutter, build one `BlueprintBox({child, padding})` widget — a `Stack` of a bordered `Container` plus four small `+` glyphs (CustomPaint or `Text('+')` in mono, accent, 10 px) positioned at each corner, offset so they straddle the border. Use it for: onboarding cards, source rows, document preview, emergency location card, route stats card, the map figure, and the primary buttons on onboarding/SOS.

---

## Screens

Device frame in the prototype is **412 × 892** (Android). Layout is a single scrolling column with sticky bottom chrome.

### 1. Onboarding (3 steps)
Dark header (`accent900`, padding 20/18/16): mono eyebrow `SETUP {n} OF 3`, Cond 30 title, 13.5 body at 82% opacity, max-width 300.

- **Step 1 — "Set up your vault"** / *"One verification, then your issued documents arrive on their own."*
  Blueprint card: eyebrow `Verify with Aadhaar`; labelled field `AADHAAR NUMBER` with value `XXXX XXXX 4821` (17 px, letter-spacing .08em); note `OTP goes to the mobile registered with UIDAI`. Primary button full width, 15 px vertical padding, `SEND OTP`. Ghost button `Use mobile number instead`.
- **Step 2 — "Bring your documents in"** / *"Link the places your papers already live. Nothing is copied without your consent."*
  Three blueprint rows, each name (Cond 18) + mono note + a right-hand button that toggles `LINK` (primary) ↔ `LINKED` (secondary):
  - DigiLocker — `{n} ISSUED DOCUMENTS · AADHAAR OTP` (n = docs with source DIGILOCKER = 9)
  - Google Drive — `{n} SCANS IN /DOCUMENTS` (n = 6)
  - Parivahan — `RC · DL · PUC · LINKED VIA DIGILOCKER`
  Summary line below: `{k} source(s) linked · 16 documents found`, or `No source linked yet — you can add them later`. `CONTINUE`.
- **Step 3 — "One more thing"** / *"The vault can be operated entirely by number."*
  Blueprint card explaining number access, verbatim: *"Press the blue **SPEAK** button any time. Every card gets a number. Say the number — or the name — and the vault opens it. You can also type the number."* Below it a badge `4` next to `= "four", or "vehicle"`. Primary `OPEN MY VAULT` → home.

The bottom chrome is **hidden** during onboarding.

### 2. Home
Dark header: `SATURDAY 12 SEPTEMBER` eyebrow, `Namaste, Rohit`, meta `16 documents · 3 profiles · last synced 9:12 am` (this line is also the toast slot — a transient action message replaces it for 2.2 s).

Search field, full width, 16 px, placeholder `Search your documents`.

**Category grid** — 2 columns, gap 10. Each tile: 1 px border, padding 14/12/12, number badge pinned at top-left (−1,−1 so it sits on the corner), a large right-aligned count (Cond 34, accent800), name (Cond 18), and a mono sub-line of issuers. Counts are **derived from the document list**, never hard-coded.

**Recently opened** — eyebrow + two rows: `Aadhaar card` (tag DIGILOCKER) and `Sale deed — Plot 118, Ahmedabad` (tag DRIVE).

**Emergency banner** (bottom, above chrome) — blueprint box with `accent100` fill: `Emergency profile`, sub-line `Blood group B+ · 3 contacts · hospital 1.2 km`, and a primary `OPEN` button. Number 9.

### 3. Category
Light header row: back button, Cond 22 category name, mono `{n} DOCUMENTS · {issuers}`. Then a list of document rows: number badge (inline), title 15.5, mono issuer + number, right-aligned mono validity in accent800.

### 4. Document record
Header as above with title + issuer. Then:
- Preview figure: blueprint, height 186, diagonal-hatch fill (`repeating-linear-gradient(45deg, transparent 0 7px, rgba(89,128,166,.16) 7px 8px)`), with two mono chips at the bottom: `DOCUMENT PREVIEW` and the source.
- **Record** spec list — key/value rows, 13.5 body key at 60% ink, mono 12.5 value, 1 px bottom rule (last row none): Number, Issued by, Valid, Held in, Offline copy.
- Three action tiles (equal columns, gap 8, centred): `VIEW` (1), `SHARE` (2), `OFFLINE` (3). Actions raise toasts: *Opening viewer* / *Share sheet — consent required* / *Saved to this phone*.

### 5. Emergency profile (SOS)
Dark header: back, `EMERGENCY PROFILE` eyebrow, `Rohit Sharma, 34`, then three stat pairs — BLOOD `B+`, ALLERGY `Penicillin`, ABHA `••41 9902 7731`.

Order matters here; do not rearrange:
1. **"Where you are — read this out"** blueprint card: address in Cond 21, then a plain-language landmark line, then spec rows Coordinates / Accuracy / Nearest hospital.
2. **"Details the operator will ask for"** — 5 numbered lines (`01`–`05`) of read-aloud script, non-interactive.
3. **Primary action** (number 7 = contacts 3 + services 3 + 1): `SEND LOCATION + DETAILS TO ALL CONTACTS`, full width, blueprint. Note beneath: *"Sends the lines above as a text message. Works on a weak signal."* On tap → toast *Location and details sent to 3 contacts*.
4. **Trusted contacts** — 3 rows, each with a `CALL` secondary button (numbers 1–3).
5. **Services** — 3 tiles, big Cond 24 numerals: 108 AMBULANCE (4), 100 POLICE (5), 101 FIRE (6).

### 6. My information
Header `My information` / `28 records · tap a number to reveal`. Five groups; each group header is a row with a number badge, an eyebrow-styled group name, and a `SHOW`/`HIDE` state label, sitting on a **solid 1 px `text`-coloured rule** (not divider). Items below are spec rows, **masked to `••••••` until the group is revealed**. Reveal is per-group and toggleable.

### 7. Nearby services
Header `Nearby services` / `AHMEDABAD WEST · OFFLINE PACK 42 MB · UPDATED 2 SEP`.

- **Map figure**, blueprint, height 190: hatch ground, 32 px grid, a horizontal road band at 58% and a vertical band at 34% (`accent200` with `accent400` edges), a dark `YOU` dot at their intersection, numbered markers at per-place percentage positions, and an `OFFLINE MAP` chip bottom-right. Markers are tappable and open the route screen.
- **Filter chips**: ALL / HOSPITAL / PHARMACY / POLICE / BLOOD BANK. The active one is filled (`tag-accent`), others outlined. Filtering **renumbers** both the list and the markers.
- **Routes from here** — one row per place: name, mono `{type} · {hours} · VIA {road}`, right-aligned distance (Cond 17, accent800) and minutes.

### 8. Route detail
Header with place name and `{type} · {hours}`. Then a blueprint stats strip — DISTANCE / ON FOOT / CAB / MAP DATA `OFFLINE`. Then **Turn by turn**: numbered (`01`…) instruction lines with a right-aligned leg distance. Then two action tiles: `NAVIGATE` (1) and `CALL {phone}` (2). Footer note: *"Route drawn from the stored map pack — works with no network."* (replaced by the toast when one is active).

---

## The number-access layer (the core of this product)

This is the part most likely to be under-built. Read carefully.

**Persistent bottom chrome** (all screens except onboarding), sticky, `bg` with a 1 px top rule:

- **Nav row**: Home / Vault / Info / SOS / Nearby — mono 9.5 uppercase labels with a 15 px square glyph above. Active tab: `accent800` text, a 2 px top border, and a filled glyph. Nav items are **never numbered** — they stay clean.
- **SPEAK button**: 64 dp wide, full-height, solid accent, animated 3-bar level meter + label `SPEAK`. While listening it turns `accent900` and reads `LISTENING`. In Flutter this is the mic entry point (`speech_to_text`).

**When listening**, a panel opens above the nav (`accent100`, 1 px top rule):
- animated level bars, the heard phrase in Cond 17 (`Listening…` until something is heard, `"four"` after), a `KEYPAD` / `PHRASES` toggle, and `CLOSE`.
- mono hint: `SAY A NUMBER OR A NAME · 0 GOES BACK`
- **Keypad** (when toggled): 3-column grid, digits 1–9 then `0 ←`, 19 px mono, 1 px bordered, ≥44 dp tall.
- **Phrase chips** (default): simulated speech in the prototype. In the real app these become *suggestions*, or drop entirely once real ASR is wired.

**Numbering rules**
1. Numbers are **positional, per screen, starting at 1**, assigned in reading order over the actionable items of that screen only.
2. Numbers are **recomputed on every navigation and every filter change**. Never store a number on a model.
3. `0` is always Back, on every screen. It is never assigned to content.
4. Badges are **hidden by default** and appear only while listening, while a command is pending, or when the "always show numbers" preference is on. The back button label follows the same rule: `←` normally, `← 0` when numbers are visible.
5. Badges sit at the top-left corner of tiles and inline at the start of list rows — they must never overlap content.

**Per-screen target order** (this is the spoken index):
- Home: 6 categories → Aadhaar card → Sale deed → Emergency profile (1–9)
- Category: the documents in list order
- Document: View (1), Share (2), Save offline (3)
- Emergency: 3 contacts (1–3) → 3 services (4–6) → send location (7)
- Nearby: the filtered places, in list order
- Route: Start navigation (1), Call this place (2)
- Info: the 5 groups (1–5), each toggling reveal

**Resolution** — accept, in order: a digit; an English number word (`zero`…`nine`); a substring match against a target's label (case-insensitive); the special words `emergency` / `sos` (jump to the emergency profile from anywhere); `back` / `zero` / `0` → back. No match → show `"{heard}" — not on this screen` and take no action.

**Read-back confirmation** — never act immediately. On a match, show a confirmation strip at the top of the chrome (`accent900`, on-dark ink): the number in a light chip, a mono kicker (`OPENING`, `CALLING`, `CONFIRM SHARE`, `SENDING`, `GOING BACK`, `ROUTE TO`, `REVEALING`, `SAVING`, `STARTING`), the target label in Cond 18, and a `CANCEL` button. A 3 px accent progress bar drains left-to-right over the confirmation window (**default 1900 ms**, tunable 600–4000). When it completes, run the action and close the listening panel. `CANCEL` aborts. In production this window should also be spoken aloud via TTS ("Opening Aadhaar card — cancel?").

**Toasts** are not overlays. Each screen has a designated meta line that is replaced by the message for **2200 ms** (home meta, SOS note, route note, heard label). Keep that pattern in Flutter — a `SnackBar` would cover the chrome.

---

## State

```
screen: onboard | home | category | doc | emergency | info | nearby | route
step: 1..3                     // onboarding
catId, docId, backCat          // navigation context; doc remembers its category for back
placeId, nearFilter            // nearby
linked: {digilocker, drive, parivahan}
listening, keypad, heard, pending {num,label,kicker,run}
openGroups: {groupName: bool}  // info reveal
toast: string|null
```
Preferences: `alwaysShowNumbers` (bool, default false), `readbackMs` (int, default 1900).

Back behaviour: from `doc` → its category (or home if opened from Recents); from `route` → `nearby`; everything else → home. Android hardware back must follow the same rule.

## Data

`seed_data.json` in this bundle carries the exact content used in the prototype — 6 categories, 16 documents, 3 contacts, 3 services, 6 nearby places with turn-by-turn steps, the location block, the 5-line SOS script, and the 5 information groups. Use it verbatim for the demo build. Category counts, source counts and the home meta count are all **derived** from the document list.

## Flutter notes

- **Fonts**: `google_fonts` — `barlowCondensed`, `barlow`, `ibmPlexMono`; or bundle them for offline use (recommended, this app is offline-first).
- **Theme**: `theme.dart` in this bundle is a ready `ThemeData` with the palette and text styles above.
- **Voice**: `speech_to_text` for ASR (en-IN, plus hi-IN worth testing), `flutter_tts` for read-back. Fall back to the keypad whenever recognition is unavailable — the keypad is not an afterthought, it is the guaranteed path.
- **Map**: replace the schematic with `flutter_map` + an offline MBTiles/vector pack for Ahmedabad West, keeping the numbered marker treatment (accent square, `bg` outline, mono numeral) and the `OFFLINE MAP` chip. Routing can stay stored/precomputed for the demo.
- **Integrations to stub**: DigiLocker (OAuth + issued-document pull), Google Drive, Parivahan via DigiLocker, SMS send for the SOS action, `url_launcher` for `tel:`.
- **Widgets worth extracting**: `BlueprintBox`, `NumberBadge`, `SpecRow`, `ListRowTile`, `ActionTile`, `SectionEyebrow`, `BottomChrome` (nav + speak + listening panel + confirmation strip).
- Avoid Material's default rounding and elevation — set `shape: RoundedRectangleBorder(borderRadius: BorderRadius.zero)` and `elevation: 0` globally; there are no shadows in this design.

## Assets
None to license. Icons are 15 px square wireframe glyphs; if you substitute real icons use Lucide at stroke-width 1.5. The document preview and map are placeholders.

## Files in this bundle
- `README.md` — this document
- `seed_data.json` — all prototype content
- `theme.dart` — Flutter `ThemeData` + colour/type constants
- `design/Vault Prototype.dc.html` — the interactive prototype (serve the folder, open this file)
- `design/_ds/…/styles.css` — the Industry design-system stylesheet (source of every token)
- `design/support.js`, `design/android-frame.jsx` — runtime + device frame for the prototype only; do not port
