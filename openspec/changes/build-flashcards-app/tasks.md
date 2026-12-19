# Implementation Tasks: `build-flashcards-app`

> Planning artifact for OpenSpec change `build-flashcards-app`. Every functional task follows strict **TDD (Red -> Green -> Refactor)** and every UI/view/integration task includes a mandatory **local Playwright MCP visual & interactive verification gate**.

## Swarm Parallelization & Dependency Graph

```text
[1.1] Scaffold Vue/Vite/TS/Pinia/Router
  |
  +---> [1.2] Vitest + Vue Test Utils + ESLint + Playwright
  |       |
  |       +---> [2.1] Types & Runtime JSON Validators ----+---> [2.2] JSON Repository & useTopicsStore
  |       |                                               |
  |       +---> [3.1] Safe localStorage Wrapper ----------+---> [3.2] useSettingsStore & useProgressStore
  |       |                                               |
  |       +---> [3.3] UI i18n Dictionary (uk/en/de)       |
  |                                                       v
  +---> [1.3] CSS Tokens & Starter public/data/*.json --> [4.1] useStudySession Composable
                                                            |
          +-------------------------------------------------+
          |
          +---> [5.1] Hash Router + AppShell/AppHeader + Theme
          +---> [5.2] LoadingState / EmptyState / ErrorState
                    |
                    +---> [6.1] TopicCard ----------> [6.2] TopicsView (#/)
                    |
                    +---> [7.1] FlashcardItem ---+
                    +---> [7.2] Study Controls --+--> [7.3] StudyView (#/topics/:topicId)
                    |
                    +---> [8.1] SettingsModal
                                |
                                v
                    [9.1] E2E & Integration Tests
                    [9.2] JSON Integrity Script & GitHub Actions CI/CD
                                |
                                v
                    [9.3] Final Full-App Playwright MCP Visual & A11y Audit
```

**Parallelizable waves:**
- **Wave 1 (after 1.1):** `1.2` and `1.3`
- **Wave 2 (after 1.2 + 1.3):** `2.1`, `3.1`, and `3.3`
- **Wave 3 (after 2.1 + 3.1):** `2.2`, `3.2`, and `4.1`
- **Wave 4 (after Wave 3):** `5.1` and `5.2`
- **Wave 5 (after Wave 4):** `6.1`, `7.1`, `7.2`, and `8.1`
- **Wave 6 (after Wave 5):** `6.2` and `7.3`
- **Wave 7 (after Wave 6):** `9.1` and `9.2`, followed by final gate `9.3`

---

## 1. Project Scaffolding & Test Environment Setup

- [ ] 1.1 Scaffold Vue 3, Vite, TypeScript, Vue Router, and Pinia project — Initialize the greenfield SPA project structure with strict TypeScript and subpath-ready Vite configuration.
  - **Dependencies:** None
  - **Implementation Scope:**
    - Initialize `package.json` with runtime dependencies (`vue`, `vue-router`, `pinia`) and dev dependencies (`vite`, `@vitejs/plugin-vue`, `typescript`, `vue-tsc`).
    - Configure `vite.config.ts` with `base: process.env.VITE_BASE_PATH ?? '/'` so local dev runs at `/` and GitHub Pages builds target `/Flashcards-on-Git-Hub-Pages/`.
    - Configure `tsconfig.json` (`strict: true`, `noUncheckedIndexedAccess: true`), `index.html`, and minimal `src/main.ts` / `src/App.vue` bootstrap.
    - Add npm scripts: `dev`, `build`, `preview`, `type-check`.
  - **Definition of Done (DoD):**
    - `npm run type-check` and `npm run build` succeed with zero errors.
    - `VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/ npm run build` emits `dist/index.html` with `/Flashcards-on-Git-Hub-Pages/assets/...` paths.

- [ ] 1.2 Configure Vitest, Vue Test Utils, ESLint, and Playwright E2E runner — Establish the automated unit, component, lint, and browser E2E test harness.
  - **Dependencies:** Depends on: 1.1
  - **Implementation Scope:**
    - Install and configure `vitest`, `@vue/test-utils`, `jsdom`, `@playwright/test`, and ESLint for Vue 3 + TypeScript.
    - Create `vitest.config.ts` (jsdom environment, setup file clearing `localStorage` and resetting Pinia between tests) and `playwright.config.ts` (targeting `vite preview`).
    - Add npm scripts: `test` (`vitest run`), `test:watch`, `test:e2e`, `lint`.
    - Add a smoke sanity test `tests/unit/setup.spec.ts` verifying Vitest + Pinia + jsdom work cleanly.
  - **Definition of Done (DoD):**
    - `npm run test`, `npm run lint`, and `npm run type-check` all exit `0`.

- [ ] 1.3 Create CSS design tokens, base styles, and starter static JSON datasets — Establish the warm minimalist Light/Dark token system and realistic DE/UK starter vocabulary files under `public/data/`.
  - **Dependencies:** Depends on: 1.1
  - **Implementation Scope:**
    - Create `src/styles/tokens.css` (Light `:root` and `[data-theme="dark"]` CSS Custom Properties meeting WCAG 2.1 AA contrast, including optional `der`/`die`/`das` article accents), `src/styles/reset.css`, and `src/styles/base.css` (including `:focus-visible` and `44x44px` minimum touch target helpers).
    - Create `public/data/topics.json` (`schemaVersion: 1`, `defaultSourceLang: "de"`, `defaultTargetLang: "uk"`, `supportedLanguages` for `de`/`uk`/`en`, and 2–3 starter topics).
    - Create starter topic files under `public/data/topics/` (e.g., `everyday-objects.json`, `common-verbs.json`) demonstrating full metadata (`article`, `plural`, `example`, `notes`) as well as minimal `text`-only entries.
  - **Definition of Done (DoD):**
    - All JSON files parse cleanly with `node -e "JSON.parse(...)"`.
    - `npm run build` copies `public/data/**` verbatim into `dist/data/**`.

---

## 2. Domain Types, Runtime JSON Validation & Data Repository

- [ ] 2.1 Define domain TypeScript contracts and pure runtime JSON validators — Enforce strict runtime type guards for `TopicsRegistry` and `TopicData` so malformed hand-authored JSON never crashes the app.
  - **Dependencies:** Depends on: 1.2
  - **Tests to Write First (Red):** `tests/unit/validators.spec.ts`
    - Valid `TopicsRegistry` passes validation and preserves all required and optional fields.
    - Rejects `TopicsRegistry` with unsupported/missing `schemaVersion`, missing `supportedLanguages`, or non-array `topics`.
    - Valid `TopicData` passes validation including optional `article`, `plural`, `example`, `notes`.
    - Skips individual malformed word entries (missing `id` or `translations`) with a warning while keeping valid words.
    - Returns empty valid `words: []` when all entries are malformed or input `words` is empty.
    - Rejects non-object / `null` / primitive JSON payloads cleanly with a typed validation error.
  - **Implementation & Refactor (Green -> Refactor):**
    - Create `src/types/models.ts` (`TopicsRegistry`, `TopicMeta`, `LanguageMeta`, `TopicData`, `WordEntry`, `WordTranslation`, `UserSettings`, `ProgressMap`, `TopicProgress`).
    - Implement pure validators `validateTopicsRegistry` and `validateTopicData` in `src/data/validators.ts`.
    - Refactor repeated type-guard helpers into small private predicates with cyclomatic complexity <= 3.
  - **Definition of Done (DoD):**
    - `npm run test -- tests/unit/validators.spec.ts` and `npm run type-check` pass with 100% green tests.

- [ ] 2.2 Implement subpath-safe static JSON repository and `useTopicsStore` — Fetch `topics.json` and per-topic decks via `${import.meta.env.BASE_URL}data/...` with `no-cache` revalidation, in-memory caching, and `wordCount` reconciliation.
  - **Dependencies:** Depends on: 2.1, 1.3
  - **Tests to Write First (Red):** `tests/unit/repository.spec.ts` and `tests/unit/useTopicsStore.spec.ts`
    - Fetches `${BASE_URL}data/topics.json` and `${BASE_URL}data/topics/<file>` with `{ cache: 'no-cache' }` under both `/` and `/<repo>/` base paths.
    - Caches validated `TopicsRegistry` and `TopicData` in memory so repeat calls do not re-fetch.
    - Handles HTTP 404, HTTP 500, network rejection, and invalid JSON syntax by throwing typed errors and setting `error` state.
    - Reconciles `TopicMeta.wordCount` in `useTopicsStore` when loaded `words.length` differs from the manifest hint.
    - Retrying after an error clears the error state and re-fetches cleanly.
  - **Implementation & Refactor (Green -> Refactor):**
    - Implement `fetchTopicsRegistry` and `fetchTopicData` in `src/data/repository.ts`.
    - Implement Pinia Setup Store `src/stores/useTopicsStore.ts` managing `registry`, `topicsById`, `status` (`idle | loading | ready | empty | error`), `error`, and `reconcileWordCount`.
    - Refactor URL joining into a single `buildDataUrl(relativePath)` helper.
  - **Definition of Done (DoD):**
    - `npm run test` and `npm run type-check` pass with all repository and store edge cases green.

---

## 3. Local Persistence, Settings, Progress & Localization

- [ ] 3.1 Implement safe versioned `localStorage` wrapper — Isolate all browser storage reads and writes behind `try/catch` guards with JSON validation and graceful in-memory fallback.
  - **Dependencies:** Depends on: 1.2
  - **Tests to Write First (Red):** `tests/unit/storage.spec.ts`
    - Reads and writes valid JSON payloads under `flashcards:v1:settings` and `flashcards:v1:progress`.
    - Returns fallback value when key is absent or contains corrupted/non-JSON strings.
    - Does not throw when `localStorage.getItem` / `setItem` throws `SecurityError` (private mode) or `QuotaExceededError`.
    - Discards payloads failing a caller-provided shape validator and returns the fallback.
  - **Implementation & Refactor (Green -> Refactor):**
    - Create `src/data/storage.ts` exporting versioned key constants (`STORAGE_KEYS.SETTINGS = 'flashcards:v1:settings'`, `STORAGE_KEYS.PROGRESS = 'flashcards:v1:progress'`) and `readStorage` / `writeStorage` helpers.
    - Refactor error handling into minimal single-responsibility helpers.
  - **Definition of Done (DoD):**
    - `npm run test -- tests/unit/storage.spec.ts` and `npm run type-check` pass cleanly.

- [ ] 3.2 Implement `useSettingsStore` and `useProgressStore` Pinia Setup Stores — Manage persisted language pair, UI language, theme, and per-topic sequential progress with hydration validation and index clamping.
  - **Dependencies:** Depends on: 3.1, 2.1
  - **Tests to Write First (Red):** `tests/unit/useSettingsStore.spec.ts` and `tests/unit/useProgressStore.spec.ts`
    - `useSettingsStore` initializes defaults (`de` -> `uk`, `uiLang: 'uk'`, `theme: 'system'`) when storage is empty and hydrates valid saved settings from `flashcards:v1:settings`.
    - Invalid stored `theme`, identical `sourceLang === targetLang`, or unsupported language codes fall back to safe defaults.
    - `swapDirection()` swaps `sourceLang` and `targetLang` and persists immediately.
    - Selecting a `sourceLang` equal to `targetLang` automatically swaps them to prevent duplicates.
    - `useProgressStore` persists `{ currentIndex, updatedAt }` under `flashcards:v1:progress` and restores saved indices.
    - `getClampedIndex(topicId, totalWords)` clamps `savedIndex >= totalWords` to `totalWords - 1`, normalizes `< 0` or `NaN` to `0`, returns `0` for empty decks, and ignores orphaned topic IDs.
    - `resetTopicProgress(topicId)` resets `currentIndex` to `0` and persists.
  - **Implementation & Refactor (Green -> Refactor):**
    - Implement `src/stores/useSettingsStore.ts` and `src/stores/useProgressStore.ts` using Pinia Setup Stores backed by `src/data/storage.ts`.
    - Refactor index clamping into a pure exported helper for clarity and reuse.
  - **Definition of Done (DoD):**
    - `npm run test` and `npm run type-check` pass with zero warnings.

- [ ] 3.3 Implement lightweight UI localization dictionary (`uk`, `en`, `de`) — Provide reactive static UI chrome translations and localized topic title fallback resolution.
  - **Dependencies:** Depends on: 1.2, 2.1
  - **Tests to Write First (Red):** `tests/unit/i18n.spec.ts`
    - Resolves UI strings for `uk`, `en`, and `de` with parameter interpolation (e.g., card count / resume badge).
    - Falls back to `en` if a key or UI locale is unexpectedly missing.
    - `resolveLocalizedText(map, uiLang, defaultLang, fallbackId)` follows exact fallback order: `uiLang` -> `defaultLang` -> `en` -> first available key -> `fallbackId`.
  - **Implementation & Refactor (Green -> Refactor):**
    - Create `src/i18n/messages.ts` containing typed message dictionaries for `uk`, `en`, and `de`, plus `useI18n()` and `resolveLocalizedText()`.
    - Ensure key parity across all three locales at the TypeScript type level.
  - **Definition of Done (DoD):**
    - `npm run test -- tests/unit/i18n.spec.ts` and `npm run type-check` pass.

---

## 4. Study Session Engine

- [ ] 4.1 Implement `useStudySession` composable — Encapsulate deck traversal, flip state, zero-flash flip reset, ephemeral Fisher-Yates Shuffle, completion state, and missing-translation resolution.
  - **Dependencies:** Depends on: 3.2, 2.1
  - **Tests to Write First (Red):** `tests/unit/useStudySession.spec.ts`
    - Initializes at the clamped saved sequential index with `isFlipped === false` and `isCompleted === false`.
    - `flip()` toggles `isFlipped` cleanly.
    - `next()` and `previous()` reset `isFlipped = false` before advancing/retreating, disable/no-op `previous()` at index `0`, and transition to `isCompleted = true` when advancing past `total - 1`.
    - Persists `currentIndex` to `useProgressStore` on sequential navigation.
    - Enabling `toggleShuffle()` creates an in-memory Fisher-Yates permutation, resets `isFlipped = false`, starts at cursor `0`, and does NOT overwrite persisted sequential progress during shuffled navigation.
    - Disabling `toggleShuffle()` restores canonical order, resets `isFlipped = false`, and resumes at the preserved sequential index.
    - `restart()` resets `isCompleted = false`, `isFlipped = false`, cursor to `0`, and resets persisted sequential progress to `0` (when not shuffled).
    - Changing study direction resets `isFlipped = false` while keeping the current card index.
    - Missing translation for `sourceLang` or `targetLang` returns an explicit `{ isMissing: true }` descriptor without throwing.
  - **Implementation & Refactor (Green -> Refactor):**
    - Implement `src/composables/useStudySession.ts` with pure Fisher-Yates shuffle helper and clean reactive getters (`currentWord`, `frontFace`, `backFace`, `position`, `total`, `canGoPrevious`, `isLastCard`).
    - Refactor side-effect callbacks so transition suppression (`suppressFlipTransition`) is deterministic and testable.
  - **Definition of Done (DoD):**
    - `npm run test -- tests/unit/useStudySession.spec.ts` and `npm run type-check` pass with 100% of edge cases covered.

---

## 5. App Shell, Routing, Shared States & Design System

- [ ] 5.1 Configure Vue Router Hash Mode, `AppShell`, `AppHeader`, and live theme synchronization — Wire `#/` and `#/topics/:topicId` routes, fallback handling, global header with Settings trigger, and Light/Dark/System theme binding.
  - **Dependencies:** Depends on: 1.3, 3.2, 3.3
  - **Tests to Write First (Red):** `tests/components/AppShell.spec.ts`
    - Router uses `createWebHashHistory`, resolves `#/` to `TopicsView`, `#/topics/everyday-objects` to `StudyView`, and redirects unknown root hash paths to `#/`.
    - `AppHeader` renders brand/home link and accessible Settings trigger button (without `DirectionToggle`, which belongs in `StudyView`).
    - Theme sync applies `data-theme="light"` / `data-theme="dark"` on `document.documentElement` and reacts to `matchMedia('(prefers-color-scheme: dark)')` when `theme === 'system'`.
  - **Implementation & Refactor (Green -> Refactor):**
    - Create `src/router/index.ts`, `src/components/layout/AppShell.vue`, and `src/components/layout/AppHeader.vue`.
    - Connect theme synchronization in `src/App.vue` using `useSettingsStore`.
  - **Definition of Done (DoD):**
    - `npm run test`, `npm run type-check`, and `npm run build` pass.
    - **Playwright MCP Visual Check:** Open running dev/preview server via local Playwright MCP server; verify `AppHeader` and `AppShell` render cleanly on Desktop (`1280px`) and Mobile (`375px`) in both Light and Dark themes with zero console/network errors.

- [ ] 5.2 Build shared accessible feedback components (`LoadingState`, `EmptyState`, `ErrorState`) — Provide consistent, recoverable UI states across catalog and study views.
  - **Dependencies:** Depends on: 1.3, 3.3
  - **Tests to Write First (Red):** `tests/components/FeedbackStates.spec.ts`
    - `LoadingState` renders accessible status semantics (`role="status"`, `aria-busy="true"`).
    - `EmptyState` renders message and optional action button (e.g., Back to Topics).
    - `ErrorState` renders `role="alert"`, descriptive error copy, emits `retry` when Retry is clicked, and renders optional Back to Topics link.
  - **Implementation & Refactor (Green -> Refactor):**
    - Create `src/components/feedback/LoadingState.vue`, `EmptyState.vue`, and `ErrorState.vue` styled with `tokens.css` variables and `>= 44x44px` buttons.
  - **Definition of Done (DoD):**
    - `npm run test -- tests/components/FeedbackStates.spec.ts` and `npm run type-check` pass.
    - **Playwright MCP Visual Check:** Inspect rendered feedback states via local Playwright MCP server in Light/Dark themes on Desktop and Mobile viewports; confirm contrast, alignment, and zero console errors.

---

## 6. Topics Catalog Screen

- [ ] 6.1 Build `TopicCard` component — Render localized topic title, short description, word count badge, subtle resume indicator (`currentIndex > 0`), and accessible pointer/keyboard activation.
  - **Dependencies:** Depends on: 3.3, 5.1
  - **Tests to Write First (Red):** `tests/components/TopicCard.spec.ts`
    - Renders localized title (with fallback order), short description, and word count badge.
    - Omits resume indicator when `savedIndex === 0` or undefined; displays subtle resume badge (e.g., `5 / 20`) when `savedIndex > 0`.
    - Emits `select` / navigates on click, `Enter`, and `Space` key presses.
  - **Implementation & Refactor (Green -> Refactor):**
    - Create `src/components/topics/TopicCard.vue` using semantic button/link markup, `:focus-visible` ring, and clean spacing.
  - **Definition of Done (DoD):**
    - `npm run test -- tests/components/TopicCard.spec.ts` and `npm run type-check` pass.
    - **Playwright MCP Visual Check:** Verify `TopicCard` hover, focus, resume badge, and Light/Dark contrast on Desktop (`1280px`) and Mobile (`375px`) via local Playwright MCP server.

- [ ] 6.2 Build `TopicsView` (`#/`) — Connect `useTopicsStore` and `useProgressStore` to render the responsive topic grid with loading, empty, and error+retry states.
  - **Dependencies:** Depends on: 2.2, 3.2, 5.2, 6.1
  - **Tests to Write First (Red):** `tests/components/TopicsView.spec.ts`
    - Displays `LoadingState` while `topics.json` is pending, then renders `TopicCard` list in manifest order.
    - Shows `EmptyState` when `topics: []`.
    - Shows `ErrorState` on fetch/validation failure and re-fetches when Retry is activated.
    - Clicking or keyboard-activating a `TopicCard` navigates to `#/topics/<topicId>`.
    - Displays reconciled word count after returning from a study session whose actual `words.length` differed from `topics.json`.
  - **Implementation & Refactor (Green -> Refactor):**
    - Implement `src/views/TopicsView.vue` with responsive CSS grid (`1 col` mobile, `2 cols` tablet, `2-3 cols` desktop).
  - **Definition of Done (DoD):**
    - `npm run test -- tests/components/TopicsView.spec.ts`, `npm run type-check`, and `npm run build` pass.
    - **Playwright MCP Visual Check:** Open `#/` via local Playwright MCP server on Desktop (`1280px`), Tablet (`768px`), and Mobile (`375px`) in Light and Dark themes; verify grid responsiveness, zero horizontal scroll, and zero console/network errors.

---

## 7. Flashcards Study Screen

- [ ] 7.1 Build `FlashcardItem` component — Implement 3D CSS flip card with `-webkit-backface-visibility`, `prefers-reduced-motion` cross-fade fallback, zero-flash `.no-transition` support, optional linguistic metadata, and missing-translation placeholder.
  - **Dependencies:** Depends on: 1.3, 3.3, 4.1
  - **Tests to Write First (Red):** `tests/components/FlashcardItem.spec.ts`
    - Renders front face with language label, optional `article`, primary `text`, and optional `plural`; omits missing optional fields cleanly.
    - Renders back face with target language label, translated `text`, optional `example`, and optional `notes`.
    - Clicking the card or pressing `Space`/`Enter` emits `flip`.
    - Applies `.is-flipped` when flipped and `.no-transition` when transition suppression is active.
    - Renders safe inline fallback notice when `isMissing` is true on either face without crashing.
  - **Implementation & Refactor (Green -> Refactor):**
    - Create `src/components/study/FlashcardItem.vue` with `perspective: 1000px`, `transform-style: preserve-3d`, `backface-visibility: hidden`, `-webkit-backface-visibility: hidden`, and `@media (prefers-reduced-motion: reduce)` opacity fallback.
  - **Definition of Done (DoD):**
    - `npm run test -- tests/components/FlashcardItem.spec.ts` and `npm run type-check` pass.
    - **Playwright MCP Visual Check:** Inspect front/back faces, 3D flip smoothness, optional metadata layout, and reduced-motion emulation via local Playwright MCP server on Desktop and Mobile in Light/Dark themes.

- [ ] 7.2 Build `DirectionToggle`, `ProgressBar`, `StudyControls`, and `SessionComplete` components — Deliver accessible study controls, keyboard-friendly navigation, progress indicator (`aria-valuemin="1"`), shuffle toggle, and completion screen.
  - **Dependencies:** Depends on: 1.3, 3.3
  - **Tests to Write First (Red):** `tests/components/StudyControls.spec.ts`
    - `DirectionToggle` displays active pair (e.g., `DE -> UA`) and emits `swap` on click.
    - `ProgressBar` exposes `role="progressbar"`, `aria-valuemin="1"`, `aria-valuemax="total"`, `aria-valuenow="current"`, and updates visual width proportionally.
    - `StudyControls` disables Previous when `canGoPrevious === false`, emits `previous`, `next`, and `toggle-shuffle`, and exposes `aria-pressed` on Shuffle.
    - `SessionComplete` displays topic title and reviewed card count, emitting `restart` and navigating to `#/` on Back to Topics.
  - **Implementation & Refactor (Green -> Refactor):**
    - Create `src/components/study/DirectionToggle.vue`, `ProgressBar.vue`, `StudyControls.vue`, and `SessionComplete.vue` with `>= 44x44px` touch targets.
  - **Definition of Done (DoD):**
    - `npm run test -- tests/components/StudyControls.spec.ts` and `npm run type-check` pass.
    - **Playwright MCP Visual Check:** Verify controls layout, active/disabled/pressed states, and touch target sizes on Desktop and Mobile viewports via local Playwright MCP server.

- [ ] 7.3 Build `StudyView` (`#/topics/:topicId`) — Integrate `useTopicsStore`, `useSettingsStore`, `useProgressStore`, and `useStudySession` with keyboard shortcuts, `aria-live="polite"` announcements, zero-flash card swaps, and resilient error/empty handling.
  - **Dependencies:** Depends on: 2.2, 4.1, 5.2, 7.1, 7.2
  - **Tests to Write First (Red):** `tests/components/StudyView.spec.ts`
    - Loads topic JSON on route entry, shows `LoadingState`, then renders card, `DirectionToggle`, `ProgressBar`, counter (`X / N`), and `StudyControls`.
    - Keyboard shortcuts (`Space`/`Enter` flip, `ArrowLeft`/`ArrowRight` navigate) work when focus is outside modal/buttons and are ignored when `SettingsModal` is open.
    - Switching cards or toggling direction while flipped resets flip state with zero translation flash (`no-transition` + `requestAnimationFrame`).
    - Advancing past the last card renders `SessionComplete`; clicking Restart resets to card 1 and updates progress.
    - Toggling Shuffle randomizes in memory without overwriting persisted sequential `currentIndex`.
    - Renders `EmptyState` for `words: []` and `ErrorState` (with Retry + Back to Topics) for unknown `:topicId`, 404, or malformed JSON.
    - Updates `aria-live="polite"` region on card change and flip.
  - **Implementation & Refactor (Green -> Refactor):**
    - Implement `src/views/StudyView.vue` coordinating session lifecycle, keyboard listener cleanup on unmount, and route-param changes.
  - **Definition of Done (DoD):**
    - `npm run test -- tests/components/StudyView.spec.ts`, `npm run type-check`, and `npm run build` pass.
    - **Playwright MCP Visual Check:** Exercise a live study session via local Playwright MCP server (flip, Next/Prev, keyboard shortcuts, DirectionToggle, Shuffle, SessionComplete, and an unknown `#/topics/missing` route) on Desktop and Mobile in Light/Dark themes; confirm zero console/network errors.

---

## 8. Settings Modal

- [ ] 8.1 Build accessible `SettingsModal` component — Provide language pair/direction, UI language (`uk`/`en`/`de`), and theme (`system`/`light`/`dark`) controls in a focus-trapped overlay that preserves active study context.
  - **Dependencies:** Depends on: 3.2, 3.3, 5.1
  - **Tests to Write First (Red):** `tests/components/SettingsModal.spec.ts`
    - Opens from `AppHeader` trigger on both `TopicsView` and `StudyView` without altering the active route or card position.
    - Traps keyboard `Tab` / `Shift+Tab` focus inside the modal while open.
    - Closes on `Escape` key, backdrop click, or close button click, restoring focus to the Settings trigger button.
    - Changing study language pair, UI language, or theme updates `useSettingsStore` immediately and persists to `flashcards:v1:settings`.
    - Changing study language pair mid-session resets the active card's flip state cleanly.
    - Prevents selecting identical `sourceLang` and `targetLang`.
  - **Implementation & Refactor (Green -> Refactor):**
    - Create `src/components/settings/SettingsModal.vue` with `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, focus trap, and responsive drawer/modal styling.
    - Wire modal open/close state in `AppShell.vue` / `AppHeader.vue`.
  - **Definition of Done (DoD):**
    - `npm run test -- tests/components/SettingsModal.spec.ts`, `npm run type-check`, and `npm run build` pass.
    - **Playwright MCP Visual Check:** Open `SettingsModal` from both `#/` and `#/topics/:topicId` via local Playwright MCP server; test live theme (`light`/`dark`/`system`), UI language (`uk`/`en`/`de`), and study direction changes, plus `Escape`/backdrop close on Desktop and Mobile; confirm zero console errors.

---

## 9. End-to-End Integration, Accessibility & GitHub Pages CI/CD

- [ ] 9.1 Write full-flow integration and Playwright E2E tests — Verify end-to-end learner journeys, Hash routing reloads, `localStorage` persistence, and subpath deployment preview.
  - **Dependencies:** Depends on: 6.2, 7.3, 8.1
  - **Tests to Write First (Red):** `tests/e2e/flashcards.spec.ts`
    - Complete happy path: open `#/` -> select topic -> flip card via click & `Space` -> navigate with buttons & arrows -> reload page at `#/topics/:topicId` (verifies HTTP 200 and resumed card index) -> complete deck -> Restart -> return to `#/`.
    - Quick `DirectionToggle` swaps languages without flashing translation; Shuffle toggle preserves sequential resume index.
    - `SettingsModal` updates UI language (`uk` -> `en` -> `de`), theme (`dark`), and persists across page reload.
    - Unknown route `#/topics/does-not-exist` renders recoverable `ErrorState` with working Back to Topics link.
    - Built subpath preview (`VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/`) loads all JS, CSS, and JSON assets with HTTP 200 and zero 404s.
  - **Implementation & Refactor (Green -> Refactor):**
    - Implement `tests/e2e/flashcards.spec.ts` and ensure deterministic fixtures/selectors (`data-testid` or ARIA roles).
    - Fix any integration regressions discovered during E2E runs.
  - **Definition of Done (DoD):**
    - `npm run test`, `npm run test:e2e`, `npm run type-check`, and `npm run build` all pass cleanly.
    - **Playwright MCP Visual Check:** Confirm the subpath preview renders identically to local root dev with zero 404s or console errors.

- [ ] 9.2 Add static JSON integrity validation script and GitHub Actions CI/CD workflow — Enforce automated schema/manifest checks, tests, subpath build, and GitHub Pages deployment on `main`.
  - **Dependencies:** Depends on: 1.3, 2.1, 9.1
  - **Tests to Write First (Red):** `tests/unit/validateDataScript.spec.ts`
    - Validates `public/data/topics.json` schema and asserts every referenced `file` exists under `public/data/topics/`.
    - Fails when a topic file has invalid JSON, missing required fields, or a `wordCount` mismatch against `topics.json`.
    - Passes cleanly against the repository's actual `public/data/` files.
  - **Implementation & Refactor (Green -> Refactor):**
    - Add `scripts/validate-data.mjs` (or `.ts`) and npm script `validate:data`.
    - Create `.github/workflows/deploy-pages.yml` with:
      - `quality-and-build` job (on PRs, `push` to `main`, `workflow_dispatch`): `npm ci` -> `npm run lint` -> `npm run type-check` -> `npm run test` -> `npm run validate:data` -> `VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/ npm run build` -> `npm run test:e2e` -> `actions/upload-pages-artifact` (`dist/`).
      - `deploy` job (only on `push` to `main` or `workflow_dispatch`): `actions/deploy-pages` with minimal permissions (`contents: read`, `pages: write`, `id-token: write`) and concurrency group `pages`.
  - **Definition of Done (DoD):**
    - `npm run validate:data`, `npm run test`, `npm run lint`, `npm run type-check`, and subpath `npm run build` all succeed.
    - Workflow YAML is syntactically valid and blocks deployment on any failing check.

- [ ] 9.3 Run final full-app local Playwright MCP visual and WCAG 2.1 AA accessibility audit — Perform comprehensive real-browser visual, responsive, theme, reduced-motion, and accessibility sign-off across the entire application.
  - **Dependencies:** Depends on: 9.1, 9.2
  - **Tests to Write First (Red):** Verify audit checklist before sign-off (any defect found becomes a targeted regression test first):
    - Desktop (`1280x800`), Tablet (`768x1024`), and Mobile (`375x812`) viewports show zero horizontal overflow and `>= 44x44px` interactive targets.
    - Light and Dark themes meet WCAG 2.1 AA contrast across cards, controls, badges, and modal.
    - Full keyboard-only walkthrough (`Tab`, `Enter`, `Space`, `ArrowLeft`, `ArrowRight`, `Escape`) succeeds with visible focus rings and modal focus trap.
    - `prefers-reduced-motion: reduce` disables 3D rotation in favor of cross-fade.
    - Zero console errors, zero uncaught page errors, and zero failed network requests under subpath preview.
  - **Implementation & Refactor (Green -> Refactor):**
    - Fix any visual, spacing, contrast, or a11y defects found during inspection with corresponding regression tests.
  - **Definition of Done (DoD):**
    - All automated suites (`npm run lint`, `npm run type-check`, `npm run test`, `npm run validate:data`, `npm run test:e2e`, subpath `npm run build`) pass `100%`.
    - **Playwright MCP Visual Check:** All Desktop, Tablet, and Mobile views in Light and Dark themes visually verified via local Playwright MCP server with zero defects.

---

## Workflow follow-up

- After all tasks above are implemented and verified, run `openspec verify build-flashcards-app` to validate implementation completeness against `specs/` and `design.md`.
- Once verified and accepted, archive the completed change with `openspec archive build-flashcards-app` to sync delta specs into `openspec/specs/`.
