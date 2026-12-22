# Design

## Context

This change (`build-flashcards-app`) builds a greenfield, static multilingual flashcards Single-Page Application (SPA) hosted exclusively on GitHub Pages. See `proposal.md` for user motivation, capabilities, and scope.

### Current State & Constraints

- **Repository State:** Greenfield repository containing OpenSpec scaffolding (`openspec/`) and verified exploration documentation (`docs/exploration/flashcards-app/`). No application code or dependencies exist yet.
- **Static Hosting Only:** Deployed to GitHub Pages under a repository subpath (`https://<username>.github.io/<repo>/`). No backend server, database, server-side redirects, or runtime secrets are available.
- **Shared Origin Storage:** All project sites under `https://<username>.github.io/*` share a single browser `localStorage` origin pool, requiring explicit key namespacing.
- **Zero-Code Content Authoring:** Vocabulary datasets live in static JSON files (`public/data/topics.json` and `public/data/topics/<topic-id>.json`) so contributors can add topics or languages via Git commits without modifying application code.

---

## Goals / Non-Goals

**Goals:**

- Deliver a fast, calm, accessible (WCAG 2.1 AA) flashcards SPA supporting German <-> Ukrainian (`de` <-> `uk`) by default and arbitrary additional languages via JSON data alone.
- Maintain strict separation of concerns across Presentation, State, Data Access, and Persistence layers so each layer is independently unit-testable.
- Guarantee subpath-safe routing and runtime JSON loading on GitHub Pages (`username.github.io/<repo>/`) with zero 404 refresh errors.
- Validate all hand-authored static JSON and persisted `localStorage` data at runtime so malformed inputs degrade gracefully to `ErrorState`, `EmptyState`, or safe defaults.
- Provide smooth 3D card flip physics with `prefers-reduced-motion` fallback and zero accidental translation flash during card transitions.
- Automate quality checks (lint, typecheck, unit/component tests, JSON validation, build) and GitHub Pages deployment via GitHub Actions, complemented by a local Playwright visual verification gate.

**Non-Goals:**

- Backend APIs, databases, user accounts, or cross-device progress synchronization.
- Spaced Repetition System (SRS) scheduling algorithms, audio pronunciation/TTS, or gamification streaks.
- In-app vocabulary editing UI (content authoring is Git/JSON-based).
- History Mode routing with `404.html` redirect hacks.

---

## Decisions

### D1: Frontend Stack — Vue 3 (Composition API) + Vite + TypeScript + Vanilla CSS

- **Choice:** Vue 3 (`<script setup>`), Vite, TypeScript (strict mode), and Vanilla CSS with CSS Custom Properties (`:root` tokens + `[data-theme="dark"]`) and Vue `<style scoped>`.
- **Rationale:** Vue 3 SFCs cleanly co-locate template, typed logic, and scoped styles with minimal runtime overhead (~20 KB gzipped). Vite provides native `base` path handling, `import.meta.env.BASE_URL`, fast HMR, and first-class Vitest integration. Vanilla CSS with custom properties gives full control over 3D CSS transforms (`perspective`, `preserve-3d`, `backface-visibility`) and theme switching (`system` / `light` / `dark`) with zero CSS framework dependencies.
- **Alternatives Considered:**
  - *React + Tailwind CSS:* More boilerplate and build/template overhead for a focused ~14-component study UI where custom 3D card CSS is needed anyway.
  - *Svelte:* Small bundle, but Vue 3 offers more mature TypeScript and Vitest/Vue Test Utils conventions.
  - *Vanilla TypeScript:* Avoids framework overhead but forces manual DOM diffing, focus trapping, and state synchronization.

### D2: Routing — Vue Router Hash Mode (`createWebHashHistory`)

- **Choice:** Vue Router configured with `createWebHashHistory()` and two routes:
  - `#/` -> `TopicsView` (topic catalog)
  - `#/topics/:topicId` -> `StudyView` (active flashcard session)
  - Unknown hash routes fall back cleanly to `#/` or an actionable `ErrorState`.
  - Settings are presented in `SettingsModal` (overlay dialog triggered from `AppHeader`), not a route, so learners can adjust preferences without losing study context.
- **Rationale:** GitHub Pages returns HTTP 404 for unknown deep-link paths. Hash Mode ensures every HTTP request targets `/<repo>/index.html` (`200 OK`), enabling bookmarkable topic URLs, browser Back/Forward history, and hard refreshes with zero server config.
- **Alternatives Considered:**
  - *History Mode + `404.html` redirect hack:* Fragile `sessionStorage` bounce script, broken HTTP 404 semantics, and subpath edge cases.
  - *Manual state routing:* Loses deep-links and native browser history.

### D3: Layered SPA Architecture & Directory Layout

- **Choice:** Unidirectional four-layer SPA architecture separating views/components, state stores/composables, static data repository/validators, and safe `localStorage` persistence:

```text
+-------------------------------------------------------------------------+
| PRESENTATION: Views (TopicsView, StudyView) & UI Components             |
|   AppShell, AppHeader, SettingsModal, TopicCard, FlashcardItem,         |
|   DirectionToggle (in StudyView), StudyControls, ProgressBar,           |
|   SessionComplete, LoadingState, EmptyState, ErrorState                 |
+------------------------------------+------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
| STATE: Pinia Setup Stores (useSettingsStore, useTopicsStore,            |
|        useProgressStore) + Composable (useStudySession)                 |
+-------------------+---------------------------------+-------------------+
                    |                                 |
                    v                                 v
+--------------------------------------+  +-------------------------------+
| DATA ACCESS: src/data/repository.ts  |  | PERSISTENCE:                  |
|              src/data/validators.ts  |  | src/data/storage.ts           |
+-------------------+------------------+  +---------------+---------------+
                    | fetch(${BASE_URL}data/...)          | localStorage
                    v                                     v
+--------------------------------------+  +-------------------------------+
| STATIC JSON: public/data/topics.json |  | BROWSER STORAGE:              |
|   public/data/topics/<topic-id>.json |  |   flashcards:v1:settings      |
|                                      |  |   flashcards:v1:progress      |
+--------------------------------------+  +-------------------------------+
```

- **Key Layout:**
  - `public/data/topics.json` & `public/data/topics/<topic-id>.json` — static vocabulary assets copied verbatim by Vite to `dist/data/`.
  - `src/types/` — shared contracts (`TopicsRegistry`, `TopicMeta`, `TopicData`, `WordEntry`, `WordTranslation`, `UserSettings`, `ProgressMap`, `TopicProgress`).
  - `src/data/` — `repository.ts`, `validators.ts`, `storage.ts`.
  - `src/stores/` — Pinia Setup Stores (`useSettingsStore`, `useTopicsStore`, `useProgressStore`).
  - `src/composables/` — `useStudySession.ts` (ephemeral deck order, flip, shuffle, completion).
  - `src/components/` — grouped by domain (`layout/`, `topics/`, `study/`, `settings/`, `feedback/`).
  - `src/views/` — `TopicsView.vue`, `StudyView.vue`.
  - `src/styles/` — `tokens.css`, `reset.css`, `base.css`.
- **Rationale:** Isolates network fetching, runtime validation, and browser storage behind narrow modules so UI components remain pure and easy to test. Placing `DirectionToggle` inside `StudyView` keeps `AppHeader` minimal (brand/home link + Settings trigger).
- **Alternatives Considered:**
  - *Flat component/logic structure:* Couples `fetch()` and `localStorage` inside views, making edge-case testing difficult.

### D4: Static JSON Repository & Runtime Validation

- **Choice:** Two-tier static JSON layout (`public/data/topics.json` registry + lazy-loaded `public/data/topics/<topic-id>.json` decks) fetched exclusively via `${import.meta.env.BASE_URL}data/...` and validated by pure TypeScript type guards in `src/data/validators.ts`.
- **Key Contracts & Edge-Case Rules:**
  - Both registry and topic files declare `schemaVersion: 1`.
  - Each word uses a multilingual `translations: Record<LangCode, WordTranslation>` map with required `text` and optional `article`, `plural`, `example`, `notes`.
  - Validated `TopicsRegistry` and `TopicData` objects are cached in memory per tab to avoid redundant fetches.
  - After loading a topic deck, `validatedWords.length` is authoritative over `TopicMeta.wordCount` and reconciles the in-memory count.
  - Malformed individual word entries are skipped with a console warning; if 0 valid words remain, `StudyView` transitions to `EmptyState`.
  - Cards missing a translation for the active `sourceLang` or `targetLang` remain in the deck and render a safe inline fallback placeholder (e.g., `"Translation unavailable"`) rather than crashing or displaying `undefined`.
- **Rationale:** GitHub Pages has no directory listing API. Pure TS validators protect the app against hand-edited JSON typos without adding a runtime schema library bundle cost.
- **Alternatives Considered:**
  - *Bundling JSON via static ES imports:* Inflates initial JS bundle and couples vocabulary growth to bundle size.
  - *Zod / Ajv runtime validator:* Adds unnecessary runtime bundle weight for two small, stable schemas.

### D5: State Management & Versioned `localStorage` Persistence

- **Choice:** Partition state into three layers:
  1. **Shared / Persistent Domains (Pinia Setup Stores):** `useSettingsStore` (`sourceLang`, `targetLang`, `uiLang`, `theme`), `useProgressStore` (per-topic sequential `currentIndex` + `updatedAt`), and `useTopicsStore` (registry/deck cache + async status).
  2. **Ephemeral Study Session (`useStudySession` composable):** `isFlipped`, `isShuffled`, `shuffledOrder`, `sessionCursor`, `isCompleted`.
  3. **Safe Persistence (`src/data/storage.ts`):** All reads/writes pass through `try/catch`-wrapped helpers using versioned keys:
     - `flashcards:v1:settings`: `{ sourceLang, targetLang, uiLang, theme }`
     - `flashcards:v1:progress`: `{ [topicId]: { currentIndex, updatedAt } }`
- **Key Invariants:**
  - **Per-Session Shuffle:** Enabling Shuffle generates a Fisher-Yates permutation in memory and advances `sessionCursor` without modifying `flashcards:v1:progress`. Disabling Shuffle or leaving `StudyView` resumes the preserved sequential index.
  - **Index Clamping:** On deck load, `savedIndex` is clamped safely (`NaN` or `< 0` -> `0`; `>= words.length` -> `words.length - 1`; empty deck -> `0`).
  - **Safe Degradation:** `SecurityError`, `QuotaExceededError`, or corrupt JSON silently fall back to defaults/in-memory state without breaking the UI.
- **Rationale:** Pinia Setup Stores provide clean shared state, devtools visibility, and deterministic test isolation (`setActivePinia(createPinia())`), while keeping ephemeral study-session logic scoped to `StudyView` via `useStudySession`.
- **Alternatives Considered:**
  - *Plain module-singleton composables only:* Viable and zero-dependency, but requires manual singleton reset hooks between Vitest test cases; Pinia Setup Stores add ~2 KB gzipped and standardize test isolation.

### D6: Flashcard 3D Flip, Reduced Motion & Zero Translation Flash

- **Choice:** Implement `FlashcardItem` using CSS 3D transforms (`perspective: 1000px`, `transform-style: preserve-3d`, `rotateY(180deg)`, `backface-visibility: hidden` + `-webkit-backface-visibility: hidden`) with two mandatory UX safeguards:
  1. **Reduced-Motion Fallback:** Under `@media (prefers-reduced-motion: reduce)`, disable 3D rotation and swap front/back faces via a subtle `0.15s` opacity transition.
  2. **Flip-Reset Before Card Swap:** When navigating (`Next`, `Previous`, `Shuffle`, or `DirectionToggle`) while `isFlipped === true`, apply `.no-transition` to `.flashcard-inner`, reset `isFlipped = false` and swap card data in the same tick, then remove `.no-transition` on the next `requestAnimationFrame`.
- **Accessibility & Styling:** Warm paper & ink CSS tokens meeting WCAG 2.1 AA (`>= 4.5:1` text, `>= 3:1` UI controls), `44x44px` minimum touch targets, `ProgressBar` with `role="progressbar"` and `aria-valuemin="1"`, keyboard shortcuts (`Space`/`Enter`, `ArrowLeft`/`ArrowRight`, `Escape` in `SettingsModal`), focus trapping in `SettingsModal`, and a polite `aria-live` region announcing card/flip changes.
- **Rationale:** Prevents the classic flashcard bug where the next card's answer flashes briefly while the card flips back, and ensures WebKit/iOS Safari and motion-sensitive users get a reliable experience.
- **Alternatives Considered:**
  - *Waiting 400ms for flip-back animation before changing card:* Feels sluggish during rapid keyboard review.

### D7: Testing Strategy & Visual Verification Gate

- **Choice:** Two-tier verification strategy:
  1. **Automated Unit & Component TDD (Vitest + `@vue/test-utils`):** Test-first coverage for `src/data/validators.ts`, `src/data/storage.ts`, `src/data/repository.ts`, Pinia stores, `useStudySession`, and key interactive components (`FlashcardItem`, `StudyControls`, `SettingsModal`, `TopicsView`, `StudyView`).
  2. **Visual & E2E Verification Gate:** Automated Playwright E2E smoke tests in CI/local plus a local Playwright MCP visual inspection pass against the built app verifying Mobile (`375px`), Tablet (`768px`), and Desktop (`1280px+`), Light and Dark themes, keyboard navigation, modal focus trap, reduced-motion fallback, and zero translation flash.
- **Rationale:** Vitest catches logic, schema, and persistence regressions in milliseconds; Playwright validates real-browser CSS 3D rendering, responsive layout, and Hash routing under subpath preview.
- **Alternatives Considered:**
  - *Unit tests only:* Misses CSS 3D backface glitches, contrast issues, and responsive overflow.

### D8: GitHub Pages CI/CD Pipeline & Caching

- **Choice:** Single GitHub Actions workflow (`.github/workflows/deploy-pages.yml`) with two jobs:
  1. `quality-and-build` (runs on PRs to `master`/`push-for-deployment`, `push` to `push-for-deployment`, `workflow_dispatch`; sets `VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/` at job level): `npm ci` -> lint -> `vue-tsc --noEmit` -> `vitest run` -> static JSON schema/referential integrity check -> single subpath `npm run build` -> Playwright E2E tests (`npm run test:e2e`) -> `actions/upload-pages-artifact` (`dist/`).
  2. `deploy` (runs only on `push` to `push-for-deployment` or `workflow_dispatch`): deploys via `actions/deploy-pages` with minimal permissions (`contents: read`, `pages: write`, `id-token: write`) and concurrency group `pages` (`cancel-in-progress: false`).
- **JSON Caching:** Vite-bundled JS/CSS use content hashes. Unhashed `public/data/*.json` files are fetched with `{ cache: 'no-cache' }` so browsers revalidate via `ETag` (`304 Not Modified` when unchanged, immediate fresh JSON after a deploy).
- **Rationale:** Official GitHub Pages Actions eliminate legacy `gh-pages` branch force-pushes and enforce quality gates before any artifact goes live.
- **Alternatives Considered:**
  - *Manual `gh-pages` branch push:* Error-prone, bypasses CI verification, and pollutes Git history.

---

## Risks / Trade-offs

- **[Subpath `base` path misconfiguration breaks assets or JSON fetches]** -> Drive `base` via `process.env.VITE_BASE_PATH ?? '/'` (with `VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/` set in CI), require `${import.meta.env.BASE_URL}data/...` for all runtime fetches, and verify locally with `vite preview` under the production subpath.
- **[Hand-edited JSON syntax errors or `topics.json` / `wordCount` drift]** -> Enforce runtime guards in `src/data/validators.ts` (graceful `ErrorState` / `EmptyState`, `validatedWords.length` authoritative) plus a CI JSON integrity check script blocking broken PRs.
- **[`localStorage` unavailable, full, corrupted, or colliding on `username.github.io`]** -> Namespace all keys under `flashcards:v1:*`, wrap all reads/writes in `src/data/storage.ts` with `try/catch` + shape validation, and fall back to in-memory state seamlessly.
- **[Translation flash when switching cards or WebKit 3D flip flicker]** -> Reset flip with `.no-transition` + `requestAnimationFrame` before swapping card content; include `-webkit-backface-visibility: hidden` and avoid nested `overflow: hidden` on the 3D wrapper.
- **[Stale JSON served from browser cache after content deploy]** -> Pass `{ cache: 'no-cache' }` on JSON fetches to trigger lightweight `ETag` revalidation, combined with in-memory tab caching.
- **[Missing translations when adding a new language incrementally]** -> Keep the card in the deck and render a safe inline fallback placeholder on the missing face instead of crashing or showing `undefined`.
- **[Client-only storage is device-bound and wiped on site-data clear]** -> Accepted v1 trade-off for zero-backend simplicity; `src/data/storage.ts` isolates persistence so an optional export/import or cloud sync adapter can be added in a future version without rewriting UI code.

---

## Migration Plan

This is a greenfield static deployment with no existing production users or data migrations.

1. **Repository Setup:** Ensure GitHub repository Settings -> Pages -> Build and deployment -> Source is set to **GitHub Actions**.
2. **Pre-Merge Local Verification:** Run `VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/ npm run build && npm run preview`, verify `#/` and `#/topics/:topicId` load with zero HTTP 404s, verify hard refresh on a topic route, and run the Playwright visual gate.
3. **Initial Deployment:** Merge to `main`; `.github/workflows/deploy-pages.yml` runs all quality gates, builds `dist/`, and publishes to `https://<username>.github.io/Flashcards-on-Git-Hub-Pages/`.
4. **Rollback:** Revert the offending commit on `main` (triggering an automated clean redeploy of the previous state) or re-run the last known-good GitHub Actions deployment workflow. Because `localStorage` keys are versioned (`flashcards:v1:*`) and validated on read, rollbacks do not corrupt client state.
