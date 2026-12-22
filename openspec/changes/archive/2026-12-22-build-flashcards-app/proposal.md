# Proposal

## Why

Learners studying German and Ukrainian vocabulary (`DE <-> UA`) need a fast, calm, distraction-free flashcards web application that works reliably on desktop and mobile without accounts, subscriptions, or server infrastructure. Hosting the entire application as a static Single-Page Application (SPA) on GitHub Pages eliminates backend maintenance and cost, while storing vocabulary decks in plain JSON files enables adding new topics or languages via Git commits without touching application code.

## What Changes

Build a greenfield, 100% static multilingual Flashcards SPA (`build-flashcards-app`) designed for GitHub Pages deployment:

- **Static Topic Catalog & Zero-Code Extensibility:** Introduce a centralized manifest (`public/data/topics.json`) paired with per-topic JSON files (`public/data/topics/<topic-id>.json`) using a multilingual word schema (`translations` with optional `article`, `plural`, `example`, `notes`). Render a browsable topic catalog (`TopicsView` at `#/`) with word counts and resume indicators.
- **Interactive Flashcard Study Experience:** Build `StudyView` (`#/topics/:topicId`) featuring a centered `FlashcardItem` with 3D flip animation (plus `prefers-reduced-motion` fallback and zero translation flash on card switches), keyboard and pointer navigation (`StudyControls`), numeric counter and `ProgressBar`, quick `DirectionToggle`, ephemeral per-session Shuffle, `SessionComplete` screen, and resilient loading/empty/error/missing-translation states.
- **Global Settings & Local Persistence:** Provide an accessible `SettingsModal` triggered from `AppHeader` on any screen to configure study language pair/direction (default `de` -> `uk`), UI language (`uk`, `en`, `de`), and theme (`system`, `light`, `dark`). Persist settings (`flashcards:v1:settings`) and per-topic sequential progress (`flashcards:v1:progress`) in `localStorage` with safe error degradation and out-of-bounds index clamping.
- **GitHub Pages Deployment & Quality Gates:** Configure Hash Mode routing (`createWebHashHistory`), subpath-safe `BASE_URL` asset/data loading for `username.github.io/<repo>/`, automated GitHub Actions CI/CD (typecheck, lint, Vitest unit/component tests, Playwright E2E tests, JSON validation, production build, and GitHub Pages artifact deployment).

## Capabilities

### New Capabilities

- `topic-catalog`: Centralized `topics.json` registry, topic discovery screen (`TopicsView`), word counts, resume indicators, and zero-code topic/language extensibility.
- `flashcard-study`: Interactive flashcard study session (`StudyView`), 3D flip with reduced-motion fallback, direction switching (`DE <-> UA` and extensible pairs), navigation, progress tracking, per-session shuffle, completion state, and empty/error/missing-translation handling.
- `settings-persistence`: Settings modal (`SettingsModal`), language pair/direction, UI localization (`uk`/`en`/`de`), theme (`system`/`light`/`dark`), and versioned `localStorage` persistence (`flashcards:v1:settings`, `flashcards:v1:progress`) with safe degradation and index clamping.
- `static-deployment`: GitHub Pages static SPA hosting, Hash Mode routing (`#/`, `#/topics/:topicId`), subpath `base` URL asset resolution, and automated GitHub Actions CI/CD pipeline.

### Modified Capabilities

None. This is a greenfield application with no existing specs.

## Impact

- **Repository Structure:** Scaffolds a Vue 3 (Composition API, `<script setup>`) + Vite + TypeScript + Vanilla CSS (CSS Custom Properties) + Vue Router + Pinia (Setup Stores) application, static vocabulary datasets under `public/data/`, and CI/CD workflows under `.github/workflows/`.
- **Dependencies:** Minimal production runtime footprint (Vue 3, Vue Router, Pinia); dev tooling for TypeScript, Vite, Vitest + `@vue/test-utils`, and Playwright E2E testing.
- **Hosting & Operations:** Zero backend, database, or authentication footprint. Runs exclusively on GitHub Pages with automated deployment via GitHub Actions.
- **Data & Persistence:** All user state is browser-local (`localStorage` v1 keys); no PII or server-side user data is collected.
- **Documentation Alignment:** Grounded directly in the verified exploration set under `docs/exploration/flashcards-app/` (`README.md` and `01`–`06`).
