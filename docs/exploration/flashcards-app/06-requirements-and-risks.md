# Requirements, Risks & Open Questions

> Part of the [Flashcards Web Application Exploration](./README.md).
> Covers **Section 12** (Potential Risks & Mitigations), **Section 13** (Functional & Non-Functional Requirements), and **Section 15** (Open Questions & Explicit Assumptions).

---

## Section 12: Potential Risks & Mitigations

Because the application runs exclusively as a static SPA on GitHub Pages with hand-authored JSON content and client-only `localStorage` persistence, its primary failure modes stem from static subpath routing, unvalidated static data, browser storage constraints, and CSS animation edge cases.

### 12.1 Risk Assessment Matrix

| ID | Risk | Category | Likelihood | Impact | Primary Mitigation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `R-01` | GitHub Pages `base` path misconfiguration (`/<repo>/`) | Deployment | High | Critical | Env-driven Vite `base`, `${import.meta.env.BASE_URL}` for all fetches, CI preview verification |
| `R-02` | Broken or malformed JSON contributed by hand | Data Integrity | Medium | High | Runtime schema validator + graceful `ErrorState` + optional CI validation script |
| `R-03` | `topics.json` out of sync with topic files or `wordCount` | Data Integrity | Medium | Medium | Derive study totals from loaded `words.length`, handle 404 per topic, validate in CI |
| `R-04` | `localStorage` unavailable, full, or corrupted | Persistence | Low-Med | Medium | Safe storage wrapper with `try/catch`, schema validation, and in-memory fallback |
| `R-05` | Translation flash during card transition | UX / UI | High | Medium | Reset `isFlipped = false` before swapping card data or disable transition on reset |
| `R-06` | Missing translations when adding a new language | Extensibility | Medium | Medium | Language capability checks in `topics.json` + graceful fallback placeholder per card |
| `R-07` | Mobile 3D CSS flip glitches (especially iOS Safari) | Cross-Browser | Medium | Medium | Explicit `-webkit-backface-visibility`, `translateZ(0)`, and `prefers-reduced-motion` fallback |
| `R-08` | Browser caching stale `topics.json` or topic JSON | Caching / Ops | Medium | Low-Med | `cache: 'no-cache'` (ETag revalidation) or build-hash query param on static JSON fetches |

### 12.2 Concrete Mitigation Strategies

#### `R-01`: GitHub Pages Base Path Misconfiguration
- **Failure Mode:** Deploying to `https://<username>.github.io/<repo>/` with `base: '/'` causes 404s for JS/CSS bundles and runtime JSON fetches (`/data/topics.json` resolves to the domain root instead of `/<repo>/data/topics.json`).
- **Mitigation:**
  1. Configure `base` in `vite.config.ts` from an environment variable (defaulting to `/<repo>/` in GitHub Actions and `/` locally).
  2. Never hardcode leading-slash paths like `/data/topics.json`. Always construct fetch URLs via `${import.meta.env.BASE_URL}data/topics.json` and `${import.meta.env.BASE_URL}data/topics/${file}`.
  3. Use Vue Router Hash Mode (`createWebHashHistory`) so client routes (`#/`, `#/topics/:topicId`) never depend on server-side path rewrites.
  4. Verify subpath asset loading locally with `vite build --base=/<repo>/ && vite preview`.

#### `R-02`: Broken or Malformed JSON Contributed by Hand
- **Failure Mode:** A trailing comma, missing quote, or missing `translations` field in a manually edited JSON file throws a `SyntaxError` or `TypeError` at runtime and crashes the view.
- **Mitigation:**
  1. Parse responses defensively inside a dedicated data repository layer and validate structure with lightweight TypeScript type guards (`schemaVersion`, `words` array, required `id` and `translations` object).
  2. Isolate failures per topic: a malformed `public/data/topics/<topic-id>.json` must only trigger `ErrorState` inside `StudyView` (with Retry and Back to Topics actions), never break `TopicsView`.
  3. Recommended CI enhancement: run a fast Node/Vitest validation check in GitHub Actions on every push/PR that parses all JSON files under `public/data/`.

#### `R-03`: `topics.json` Out of Sync with Topic Files or `wordCount`
- **Failure Mode:** A contributor adds a topic entry to `topics.json` with a typo in `file`, deletes a topic file without removing its manifest entry, or adds/removes words without updating `wordCount`.
- **Mitigation:**
  1. In `StudyView`, always compute the card counter and `ProgressBar` total from the actual loaded `words.length`, never from `topics.json`'s `wordCount`. Treat `topics.json`'s `wordCount` as a display hint for `TopicsView` only.
  2. When a topic file returns HTTP 404, render `ErrorState` explaining the topic data could not be loaded, with a direct link back to `#/`.
  3. Clamp persisted `currentIndex` to `Math.min(savedIndex, words.length - 1)` when a topic shrinks so the user never lands on an out-of-bounds card.
  4. Recommended CI check: assert every `file` referenced in `topics.json` exists on disk and its `words.length` matches `wordCount`.

#### `R-04`: `localStorage` Unavailability, Quota Exhaustion, or Corruption
- **Failure Mode:** Strict browser privacy modes, disabled cookies/storage, `QuotaExceededError`, or manually edited/corrupted JSON under `flashcards:v1:settings` or `flashcards:v1:progress` throw exceptions on `localStorage.getItem` / `setItem` or `JSON.parse`.
- **Mitigation:**
  1. Encapsulate all storage access behind a single safe storage module with `try/catch` around every read and write.
  2. Validate parsed payloads against expected shapes and allowed enum values (`theme`, language codes, non-negative integer `currentIndex`); discard invalid fields and fall back to safe defaults (`de` -> `uk`, `theme: "system"`, `currentIndex: 0`).
  3. If `localStorage` is unavailable, keep state functional in memory for the current session without surfacing blocking errors to the user.

#### `R-05`: Translation Flash During Card Transition
- **Failure Mode:** The user flips Card 1 (showing its translation on the back face) and clicks Next. If the card data updates to Card 2 while the 3D flip animation is still rotating back from `180deg` to `0deg`, Card 2's translation briefly flashes on screen, spoiling the recall exercise.
- **Mitigation:**
  1. Use an instant (zero-duration) flip reset when switching cards, or wait for the flip-back transition to pass the 90-degree midpoint before swapping the bound card payload.
  2. Simplest deterministic approach (recommended): when navigating (`Previous` / `Next`), set `isFlipped = false` and temporarily suppress the CSS flip transition on the card container (or key the card cleanly so the new card mounts unflipped at `0deg` with a subtle opacity/slide transition).
  3. Apply the same unflipped reset when toggling study direction (`DirectionToggle`) mid-session.

#### `R-06`: Missing Translations When Adding a New Language
- **Failure Mode:** A third language (e.g., `en`) is added to `supportedLanguages` in `topics.json`, but older topic files do not yet have `translations.en` for every word.
- **Mitigation:**
  1. Record supported language codes per topic in `topics.json` (`languages: ["de", "uk"]`).
  2. At runtime in `StudyView`, guard every translation lookup: if `word.translations[lang]` is missing or `text` is empty, display an explicit, non-crashing fallback notice (e.g., `[Translation unavailable for <lang>]`) rather than throwing `Cannot read properties of undefined`.
  3. Keep the language policy explicit (see `Q-05` in Section 15.3 for whether partially translated topics should be filtered or flagged).

#### `R-07`: Mobile 3D CSS Flip Glitches
- **Failure Mode:** iOS Safari and older mobile WebViews can render mirrored text, flicker during `rotateY(180deg)`, or cause z-fighting between front and back faces when `backface-visibility` and `transform-style: preserve-3d` are not isolated cleanly.
- **Mitigation:**
  1. Apply both `backface-visibility: hidden` and `-webkit-backface-visibility: hidden` to front and back card faces, with explicit `transform: rotateY(0deg)` on the front face and `transform: rotateY(180deg)` on the back face.
  2. Keep `perspective` on the outer non-transformed wrapper and avoid `overflow: hidden` directly on the `preserve-3d` element.
  3. Implement a `@media (prefers-reduced-motion: reduce)` rule that replaces 3D rotation with a simple opacity cross-fade, solving both accessibility needs and low-power device rendering glitches.

#### `R-08`: Browser Caching Stale JSON After Deployment
- **Failure Mode:** New words or topics are deployed to GitHub Pages, but returning users continue seeing cached `topics.json` or topic JSON files until the browser's HTTP cache expires.
- **Mitigation:**
  1. Fetch JSON files with `fetch(url, { cache: 'no-cache' })` so browsers revalidate via `ETag` / `Last-Modified` headers provided by GitHub Pages CDN (fast `304 Not Modified` when unchanged, fresh payload immediately after deploy).
  2. Optionally append a Vite build-time version query parameter (e.g., `?v=__BUILD_HASH__`) to guarantee cache busting on every new deployment while keeping the in-memory session cache active during a single visit.

### 12.3 Resilient Data & Storage Flow (ASCII)

```text
+------------------+       fetch(BASE_URL + "data/...")        +----------------------+
|  TopicsView /    | ----------------------------------------> |  Static JSON Assets  |
|  StudyView       |                                           |  (GitHub Pages CDN)  |
+------------------+                                           +----------------------+
         |                                                                |
         | 1. Parse + Runtime Schema Guard                                v
         |    - Valid JSON & non-empty?  --> Ready State (render cards)
         |    - Valid JSON & words: []?  --> EmptyState (Back to Topics)
         |    - 404 / Network / Invalid? --> ErrorState (Retry / Back)
         |
         v
+------------------+       try / catch + Schema Check          +----------------------+
|  Storage Wrapper | <---------------------------------------> |    localStorage      |
|  (v1 keys)       |                                           |  settings / progress |
+------------------+                                           +----------------------+
         |
         +--> On error / quota / corrupt JSON: fall back to in-memory defaults
```

---

## Section 13: Functional & Non-Functional Requirements

Requirements are written with clear IDs and testable acceptance criteria so they can be promoted directly into OpenSpec `specs/` capabilities when moving from exploration to specification.

### 13.1 Functional Requirements (FR)

#### Group A: Topics (`TopicsView`, Route `#/`)

| ID | Requirement |
| :--- | :--- |
| `FR-01` | **Topic Registry Display:** On loading `#/`, the app SHALL fetch `public/data/topics.json` via `${import.meta.env.BASE_URL}data/topics.json` and render a `TopicCard` for each valid topic entry displaying its localized title, short description, and word count. |
| `FR-02` | **Resume Indicator:** If `flashcards:v1:progress` contains a saved `currentIndex > 0` for a topic, its `TopicCard` SHALL display a subtle resume indicator (e.g., saved card progress) without cluttering the card layout. |
| `FR-03` | **Topic Navigation:** Activating a `TopicCard` via pointer click/tap or keyboard (`Enter`/`Space`) SHALL navigate to `#/topics/:topicId` (`StudyView`). |
| `FR-04` | **Topics View States:** `TopicsView` SHALL render `LoadingState` while `topics.json` is being fetched, `EmptyState` if the topic list is empty, and `ErrorState` with a Retry action if fetching or validation fails. |
| `FR-05` | **Zero-Code Topic Extensibility:** Adding a new topic JSON file under `public/data/topics/<topic-id>.json` and registering it in `public/data/topics.json` SHALL make the topic discoverable and studyable after rebuild/deploy without modifying any application source code. |

#### Group B: Flashcards Study (`StudyView`, Route `#/topics/:topicId`)

| ID | Requirement |
| :--- | :--- |
| `FR-06` | **Topic Loading & Progress Header:** On entering `#/topics/:topicId`, `StudyView` SHALL load the corresponding topic JSON file, display the topic title, a Back to Topics control (`#/`), a numeric position counter (`current / total`), and a visual `ProgressBar`. |
| `FR-07` | **Card Content Rendering:** `FlashcardItem` SHALL render the source-language `text` on the front face (plus optional `article` and `plural` when present) and the target-language `text` on the back face (plus optional `example` and `notes` when present). Missing optional fields SHALL be omitted cleanly without empty labels or broken spacing. |
| `FR-08` | **Card Flip Interaction:** Users SHALL be able to flip the active `FlashcardItem` between front and back by clicking/tapping the card or pressing `Space` or `Enter` (when focus is not inside an interactive button/modal). |
| `FR-09` | **Sequential Navigation:** Users SHALL be able to move between cards via `StudyControls` (Previous / Next buttons) and `ArrowLeft` / `ArrowRight` keyboard shortcuts. The Previous control SHALL be disabled on the first card (`index === 0`). |
| `FR-10` | **No Translation Flash on Card Change:** Navigating to the next or previous card SHALL reset the card to the unflipped front state before displaying the new card's content so the next card's translation is never briefly exposed. |
| `FR-11` | **Session Completion:** Activating Next on the last card SHALL transition to `SessionComplete`, which displays a completion summary and provides Restart (returns to card 1) and Back to Topics (`#/`) actions. |
| `FR-12` | **Quick Direction Toggle:** `StudyView` SHALL include a `DirectionToggle` control that swaps `sourceLang` and `targetLang` immediately, updates the current card, resets its flip state to front, and persists the updated direction in `flashcards:v1:settings`. |
| `FR-13` | **Per-Session Shuffle Toggle:** `StudyView` SHALL provide an ephemeral Shuffle toggle that randomizes card traversal order in memory for the current session without overwriting the persisted sequential `currentIndex` in `flashcards:v1:progress`. |

#### Group C: Settings (`SettingsModal`)

| ID | Requirement |
| :--- | :--- |
| `FR-14` | **Global Modal Access:** `AppHeader` SHALL provide a Settings trigger on both `TopicsView` and `StudyView` that opens `SettingsModal` as an overlay without changing the active route or losing current study card position. |
| `FR-15` | **Configurable Preferences:** `SettingsModal` SHALL allow selecting the study language pair/direction (defaulting to `de` -> `uk`, extensible to any language in `supportedLanguages`), UI language (`uk`, `en`, `de`), and color theme (`system`, `light`, `dark`). |
| `FR-16` | **Live Application & Persistence:** Changing any option in `SettingsModal` SHALL take effect immediately across the UI without page reload and persist to `flashcards:v1:settings`. |
| `FR-17` | **Accessible Modal Dismissal:** Users SHALL be able to close `SettingsModal` via an explicit close button, backdrop click, or the `Escape` key, returning keyboard focus to the Settings trigger button. |

#### Group D: Data Loading & Error Handling

| ID | Requirement |
| :--- | :--- |
| `FR-18` | **Runtime JSON Validation:** The data layer SHALL validate `topics.json` and topic word files for required structure (`schemaVersion`, arrays, `id`, `translations`) and render `ErrorState` (with Retry and Back to Topics actions) on HTTP 404, network failure, or malformed JSON. |
| `FR-19` | **Unknown Topic Route Handling:** Navigating directly (via bookmark, reload, or manual hash edit) to `#/topics/<unknown-id>` SHALL display a clear `ErrorState` indicating the topic was not found and offer a direct link to `#/`. |
| `FR-20` | **Empty Topic Handling:** Loading a valid topic file with `words: []` SHALL render `EmptyState` with a Back to Topics action and SHALL NOT produce division-by-zero errors or invalid indices in `ProgressBar`. |
| `FR-21` | **Manifest Discrepancy & Missing Translation Resilience:** `StudyView` SHALL derive total card count from loaded `words.length` (overriding any stale `wordCount` in `topics.json`) and SHALL render a safe fallback message if a card lacks a translation for the currently selected source or target language. |

#### Group E: Local Persistence (`localStorage`)

| ID | Requirement |
| :--- | :--- |
| `FR-22` | **Versioned Storage Keys:** The app SHALL store settings under `flashcards:v1:settings` (`{ sourceLang, targetLang, uiLang, theme }`) and per-topic progress under `flashcards:v1:progress` (`{ [topicId]: { currentIndex, updatedAt } }`). |
| `FR-23` | **Progress Restoration & Clamping:** Re-opening a topic SHALL resume at its persisted `currentIndex`, clamped to `[0, words.length - 1]` if the topic's word list has shrunk since the last visit. |
| `FR-24` | **Progress Reset on Restart:** Selecting Restart from `SessionComplete` SHALL reset the topic's session to index `0` and update `flashcards:v1:progress` accordingly. |
| `FR-25` | **Safe Storage Degradation:** All `localStorage` operations SHALL be guarded against exceptions (disabled storage, private mode, quota exceeded) and corrupted JSON, falling back cleanly to in-memory defaults without crashing. |

---

### 13.2 Non-Functional Requirements (NFR)

#### Performance

| ID | Requirement |
| :--- | :--- |
| `NFR-01` | **Lightweight Bundle:** Production gzipped initial JS + CSS payload SHOULD remain at or below 60 KB (excluding static JSON data files), leveraging Vue 3 tree-shaking and zero heavy CSS/UI frameworks. |
| `NFR-02` | **Fast Time to Interactive:** Initial render of `TopicsView` SHOULD reach Time to Interactive (TTI) in under 1.5 seconds on a simulated 4G mid-tier mobile connection. |
| `NFR-03` | **Lazy Data Fetching & Caching:** Only `topics.json` SHALL be fetched on startup; individual `public/data/topics/<topic-id>.json` files SHALL be fetched on demand when selected and cached in memory for the lifetime of the browser session. |

#### Accessibility

| ID | Requirement |
| :--- | :--- |
| `NFR-04` | **WCAG 2.1 AA Contrast:** All text and interactive UI tokens in both Light and Dark themes (including optional German gender-article accents) SHALL meet WCAG 2.1 Level AA contrast ratios (>= 4.5:1 for normal text, >= 3:1 for large text and UI components). |
| `NFR-05` | **Keyboard Operability & Focus Management:** Every interactive control SHALL be reachable and operable via keyboard with visible `:focus-visible` indicators. `SettingsModal` SHALL trap keyboard focus while open. |
| `NFR-06` | **Screen-Reader Semantics:** Pages SHALL use semantic HTML landmarks (`<header>`, `<main>`, `<nav>`, `<button>`), descriptive `aria-label` attributes on icon-only controls, and an `aria-live="polite"` region announcing card changes and flip state. |
| `NFR-07` | **Reduced Motion Support:** When `prefers-reduced-motion: reduce` is active, 3D card flip animations SHALL degrade to a brief opacity cross-fade or instant swap. |

#### Responsiveness

| ID | Requirement |
| :--- | :--- |
| `NFR-08` | **Multi-Viewport Layout:** The UI SHALL adapt cleanly across Mobile (< 640px), Tablet (640px-1024px), and Desktop (> 1024px) viewports with zero unintended horizontal overflow and touch targets of at least 44x44 CSS pixels on touch devices. |

#### Maintainability

| ID | Requirement |
| :--- | :--- |
| `NFR-09` | **Clean Architecture & Minimal Dependencies:** Source code SHALL follow DRY, SOLID, and Separation of Concerns across Views, Components, Pinia Stores, Composables, Data Repository/Validators, and Storage modules, using TypeScript `strict` mode and keeping runtime dependencies minimal (Vue 3 + Vue Router + Pinia). |
| `NFR-10` | **Automated Test Coverage:** Core logic (JSON schema validators, `localStorage` wrapper, Pinia stores, study/shuffle composables, and primary component interactions) SHALL be covered by automated Vitest + `@vue/test-utils` tests, and critical user flows (topic navigation, card flip, keyboard shortcuts, settings modal, Hash routing, and subpath loading) SHALL be covered by automated **Playwright** E2E tests executed in CI. |

#### Reliability

| ID | Requirement |
| :--- | :--- |
| `NFR-11` | **Graceful Error Recovery:** No invalid JSON payload, missing topic file, unknown route hash, or blocked browser storage API SHALL result in an unhandled exception or blank screen; every error state MUST provide a deterministic user recovery action. |

#### Static-Hosting Compatibility

| ID | Requirement |
| :--- | :--- |
| `NFR-12` | **Zero-Backend Static Build:** The application SHALL run 100% client-side as static assets on GitHub Pages with no backend API, database, server-side rendering, or authentication service. |
| `NFR-13` | **Subpath Deployment Compatibility:** All asset references, JSON fetches, and router links SHALL function identically at root (`/`) during local development and under a repository subpath (`/<repo>/`) on GitHub Pages. |
| `NFR-14` | **Automated CI/CD Gate:** GitHub Actions SHALL run type-checking, linting, unit tests, and production build before uploading and deploying the static artifact to GitHub Pages. |

---

## Section 15: Open Questions & Explicit Assumptions

To keep the transition to OpenSpec clean and unambiguous, this section separates locked decisions from working assumptions and open design questions.

### 15.1 Confirmed Decisions (Locked from Discovery)

1. **Core Stack:** Vue 3 (Composition API, `<script setup>`), Vite, TypeScript, Vanilla CSS with CSS Custom Properties, Vue Router (`createWebHashHistory`), Pinia (Setup Stores), Vitest + `@vue/test-utils`, Playwright (E2E).
2. **Hosting Model:** GitHub Pages exclusively (static hosting, no backend/DB/auth, GitHub Actions CI/CD, subpath `username.github.io/<repo>/`).
3. **Routes & Settings UX:** Two routes (`#/` -> `TopicsView`, `#/topics/:topicId` -> `StudyView`); `SettingsModal` accessible from `AppHeader` on any screen, plus a quick `DirectionToggle` on `StudyView`.
4. **Data Architecture:** Centralized `public/data/topics.json` registry + one JSON file per topic (`public/data/topics/<topic-id>.json`), multilingual word schema with optional `article`, `plural`, `example`, `notes`, enabling zero-code topic/language additions.
5. **Persistence & Study Session:** `localStorage` with versioned keys (`flashcards:v1:settings`, `flashcards:v1:progress`); ephemeral per-session Shuffle toggle; `SessionComplete` screen after the last card.
6. **Exploration Deliverable Structure:** Modular 7-file documentation set under `docs/exploration/flashcards-app/`.

### 15.2 Explicit Assumptions

| ID | Assumption | Impact if Changed |
| :--- | :--- | :--- |
| `A-01` | **Content Authoring Workflow:** Topic JSON files are authored and updated via Git commits / Pull Requests; no in-app authoring or admin UI is required in v1. | Would require either an export-JSON editor UI or a backend storage service. |
| `A-02` | **Language Code Standard:** Language keys use ISO 639-1 codes (`de`, `uk`, `en`), while user-facing labels may display common abbreviations (`DE`, `UA`, `EN`) from `supportedLanguages` metadata. | Mixing `ua` and `uk` keys in JSON would cause translation lookup mismatches. |
| `A-03` | **Topic Size Bounds:** Individual topics contain roughly 10 to 300 words (~5 KB to 150 KB JSON), so loading a whole topic file into memory is instantaneous and requires no pagination. | Topics with thousands of words would need chunked loading or search/filtering. |
| `A-04` | **Browser Support Baseline:** Targets modern evergreen browsers (Chrome, Firefox, Safari, Edge) supporting ES2020, CSS Custom Properties, and CSS 3D transforms. Legacy IE11 is out of scope. | Supporting legacy browsers would require polyfills and dropping CSS variable theming. |
| `A-05` | **Single-Browser Scope:** Progress and settings are tied to the current browser profile (`localStorage`); cross-device sync and user accounts are explicitly out of scope for v1. | Cross-device sync would require authentication + external storage (see `05-github-pages-and-ops.md`). |
| `A-06` | **GitHub Pages Configuration:** The repository has GitHub Actions enabled and GitHub Pages configured to deploy from "GitHub Actions" workflow artifacts (not legacy `gh-pages` branch commits). | Would require adjusting the workflow to push built files to a `gh-pages` branch instead. |
| `A-07` | **UI Localization Scope:** Static UI labels (`Topics`, `Settings`, `Previous`, `Next`, error messages) are bundled as small TypeScript/JSON dictionaries (`uk`, `en`, `de`) rather than fetching external i18n bundles. | Adding a new UI language requires adding a small dictionary file, whereas adding a new *study* language remains zero-code via JSON. |

### 15.3 Remaining Open Questions for Refinement

These questions do not block starting an OpenSpec proposal, but should be decided during `openspec propose` / `design.md` creation:

| ID | Open Question | Options / Considerations | Suggested Default |
| :--- | :--- | :--- | :--- |
| `Q-01` | **CI JSON Validation Script:** Should v1 include a Node/Vitest script in GitHub Actions that validates all files in `public/data/` (schema compliance, file existence, `wordCount` sync)? | Low effort (~50 lines), eliminates `R-02` and `R-03` before deployment. | **Yes**, include in v1 CI pipeline. |
| `Q-02` | **Keyboard Shortcut Discoverability:** Should `StudyView` display subtle inline shortcut hints (`Space: Flip`, `<- / ->: Navigate`) on desktop viewports, hide them in `SettingsModal`, or omit them? | Subtle muted hint row below `StudyControls` on pointer/desktop devices improves usability without cluttering mobile. | Subtle desktop-only hint row below `StudyControls`. |
| `Q-03` | **Audio / Text-to-Speech (TTS):** Should pronunciation playback (browser Web Speech API `speechSynthesis` or static MP3 links in word JSON) be planned for v2? | Web Speech API needs zero hosting space but voice quality varies by OS; optional `audio?` URL field in schema is easy to reserve later. | Defer to **v2**; keep v1 schema cleanly extensible. |
| `Q-04` | **Mobile Swipe Gestures:** Should horizontal swipe gestures (swipe left/right for Next/Previous card) be included in v1 or deferred to v1.1? | Adds touch ergonomics on mobile, but requires careful conflict handling with browser back-swipe gestures and vertical scrolling. | Defer to **v1.1**; rely on large thumb-friendly `StudyControls` buttons in v1. |
| `Q-05` | **Partial Translation Policy:** If a user selects a language pair (e.g., `de` -> `en`) where a topic only has `en` translations for 50% of its words, how should the app behave? | (A) Show all cards with a `[Translation unavailable]` fallback; (B) Filter out untranslated cards; (C) Disable unsupported topics in `TopicsView`. | **(A)** fallback display in `StudyView` + language badges on `TopicCard`. |
| `Q-06` | **Manual Progress Reset:** Should `SettingsModal` include a "Reset all progress" action (with confirmation) and/or should `TopicCard` allow resetting a single topic's progress? | Helpful if a user wants to restart a topic mid-way without stepping to the last card. | Include a "Restart topic" button in `StudyView` or `SettingsModal` (confirm during design). |
| `Q-07` | **Self-Grading / Spaced Repetition Mode:** Should v2 introduce "Know / Still Learning" card sorting or lightweight SM-2 scheduling stored in `localStorage`? | Valuable for long-term retention, but significantly increases state complexity compared to v1's calm sequential study loop. | Defer to **v2** as an optional study mode. |
