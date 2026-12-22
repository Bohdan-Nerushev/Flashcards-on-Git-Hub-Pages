# AGENTS.md

Single source of truth for AI coding agents working in `Flashcards-on-Git-Hub-Pages`.

## 1. Project Overview

A static, multilingual flashcards Single-Page Application (SPA) built with **Vue 3** (`<script setup>`), **TypeScript**, **Vite**, **Pinia**, **Vue Router** (Hash Mode via `createWebHashHistory`), and **Vanilla CSS** (CSS Custom Properties in `src/styles/` + scoped component styles).

- **Hosting:** Static GitHub Pages under a repository subpath (`/Flashcards-on-Git-Hub-Pages/`). No backend, database, or server-side redirects.
- **Content Authoring:** Vocabulary datasets live in `public/data/topics.json` (topic registry) and `public/data/topics/<topic-id>.json` (word decks).
- **Routing:** Hash Mode (`#/` -> `TopicsView`, `#/topics/:topicId` -> `StudyView`) ensures all HTTP requests hit `index.html` with zero 404 refresh errors. Settings open in `SettingsModal` rather than a separate route.

## 2. Four-Layer SPA Architecture

Maintain strict unidirectional dependencies across the four layers:

1. **Presentation (`src/views/`, `src/components/`)**
   - Views: `src/views/TopicsView.vue`, `src/views/StudyView.vue`
   - Layout: `src/components/layout/AppShell.vue`, `src/components/layout/AppHeader.vue`
   - Topics: `src/components/topics/TopicCard.vue`
   - Study: `src/components/study/FlashcardItem.vue`, `src/components/study/DirectionToggle.vue`, `src/components/study/StudyControls.vue`, `src/components/study/ProgressBar.vue`, `src/components/study/SessionComplete.vue`
   - Settings: `src/components/settings/SettingsModal.vue`
   - Feedback: `src/components/feedback/LoadingState.vue`, `src/components/feedback/EmptyState.vue`, `src/components/feedback/ErrorState.vue`
   - Views and components must stay free of direct `fetch()` or `localStorage` calls.

2. **State (`src/stores/`, `src/composables/`)**
   - Pinia Setup Stores:
     - `src/stores/useSettingsStore.ts` (`sourceLang`, `targetLang`, `uiLang`, `theme`)
     - `src/stores/useTopicsStore.ts` (registry/deck cache and async loading state)
     - `src/stores/useProgressStore.ts` (per-topic sequential `currentIndex` and `updatedAt`)
   - Ephemeral Study Session Composable:
     - `src/composables/useStudySession.ts` (in-memory deck order, `isFlipped`, `isShuffled`, `sessionCursor`, `isCompleted`; Shuffle uses Fisher-Yates in memory without mutating persisted sequential progress).

3. **Data Access (`src/data/repository.ts`, `src/data/validators.ts`)**
   - `src/data/repository.ts`: Fetches `topics.json` and `topics/<topic-id>.json`, caches validated responses in memory per tab, and reconciles `TopicMeta.wordCount` with `validatedWords.length`.
   - `src/data/validators.ts`: Pure TypeScript type guards (`schemaVersion: 1`) that validate registry and deck payloads at runtime. Malformed individual word entries are skipped with a console warning; empty or invalid decks degrade to `EmptyState` or `ErrorState`.

4. **Persistence (`src/data/storage.ts`)**
   - All `localStorage` reads/writes are wrapped in `try/catch` with shape validation and safe in-memory fallback on `SecurityError`, `QuotaExceededError`, or corrupt JSON.
   - Versioned, namespaced keys (required because `*.github.io` shares one origin storage pool):
     - `flashcards:v1:settings`
     - `flashcards:v1:progress`

Supporting modules: `src/types/models.ts`, `src/router/index.ts`, `src/i18n/messages.ts`, `src/styles/tokens.css`, `src/styles/reset.css`, `src/styles/base.css`.

## 3. Working Rules

- **Strict TypeScript:** `tsconfig.json` enforces `"strict": true` and `"noUncheckedIndexedAccess": true`. Handle `undefined` from indexed array/record lookups explicitly without unsafe non-null assertions.
- **TDD (Red -> Green -> Refactor):** Write a failing test first in `tests/unit/` or `tests/components/`, implement the minimal code to pass, then refactor while keeping all tests green.
- **OpenSpec Workflow:** Specifications, proposals, designs, and tasks live in `openspec/` (e.g., `openspec/changes/build-flashcards-app/`). Keep implementation aligned with the active specs and update OpenSpec artifacts as needed.
- **Accessibility (WCAG 2.1 AA):**
  - Maintain `>= 4.5:1` contrast for text and `>= 3:1` for UI controls.
  - Enforce `44x44px` minimum touch targets on interactive elements.
  - Support keyboard navigation (`Space`/`Enter` to flip, `ArrowLeft`/`ArrowRight` to navigate, `Escape` and focus trap in `SettingsModal`), `role="progressbar"` on `ProgressBar`, and polite `aria-live` announcements.
- **Motion & Zero-Flash Transitions:**
  - Respect `@media (prefers-reduced-motion: reduce)` by disabling 3D rotation and falling back to a subtle opacity transition.
  - Prevent translation flash when switching cards (`Next`, `Previous`, `Shuffle`, `DirectionToggle`) while flipped: apply `.no-transition` to `.flashcard-inner`, reset `isFlipped` and swap card data in the same tick, then remove `.no-transition` on the next `requestAnimationFrame`.
- **Subpath-Safe Fetches:** Always fetch static JSON via `${import.meta.env.BASE_URL}data/...` with `{ cache: 'no-cache' }`. Never hardcode root-relative `/data/...` paths.

## 4. Testing & Verification Commands

Run all checks from the repository root:

```bash
npm run lint           # ESLint (eslint .)
npm run type-check     # TypeScript check (vue-tsc --noEmit)
npm run test           # Unit & component tests (vitest run)
npm run validate:data  # Static JSON schema & referential integrity (node scripts/validate-data.mjs)
npm run test:e2e       # Playwright E2E tests (playwright test)
```

## 5. Build & GitHub Pages Deployment

- **Production Subpath Build:**
  ```bash
  VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/ npm run build
  ```
  `vite.config.ts` sets `base: process.env.VITE_BASE_PATH ?? '/'`. Verify locally with `npm run preview` before pushing.
  Note: running `npm run build && npm run test:e2e` without `VITE_BASE_PATH` tests `base: '/'`; to test the subpath build locally, pass `VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/` to both commands (`VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/ npm run build && VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/ npm run test:e2e`).
- **CI/CD Workflow (`.github/workflows/deploy-pages.yml`):**
  - Triggers on `push` to `push-for-deployment`, `pull_request` to `master` and `push-for-deployment`, and `workflow_dispatch`.
  - `quality-and-build` job sets `VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/` at the job level, runs `npm ci`, `npm run lint`, `npm run type-check`, `npm run test`, `npm run validate:data`, builds once (`npm run build`), runs Playwright Chromium E2E tests (`npm run test:e2e`) against that subpath build, and uploads `dist/` via `actions/upload-pages-artifact@v3`.
  - `deploy` job deploys on `push` (to `push-for-deployment`) / `workflow_dispatch` via `actions/deploy-pages@v4`.
- **GitHub Pages Configuration via `gh` CLI:**
  Ensure GitHub Pages is configured to deploy from **GitHub Actions** (`build_type: workflow`):
  ```bash
  gh api repos/{owner}/{repo}/pages -X POST -f build_type=workflow
  # Or update an existing Pages configuration:
  gh api repos/{owner}/{repo}/pages -X PUT -f build_type=workflow
  ```
