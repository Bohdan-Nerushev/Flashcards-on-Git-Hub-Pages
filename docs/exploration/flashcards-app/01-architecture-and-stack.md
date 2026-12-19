# Architecture and Technology Stack

> Status: Exploration Document (Pre-Implementation)
> Scope: Application concept, layered SPA architecture, technology stack evaluation, repository layout, and component inventory.

---

## 1. Application Concept & Purpose

The Flashcards web application is a lightweight, static-first language learning Single Page Application (SPA) designed to run exclusively on GitHub Pages without a backend server, database, or user authentication.

### Core Purpose

- **Thematic Vocabulary Learning:** Learners study vocabulary organized into focused thematic topics (for example, greetings, travel, food, everyday verbs, or grammar-focused sets).
- **Primary Language Pair:** Ships with German and Ukrainian (`de` <-> `uk`) as the default study pair, with instant direction reversal (`DE -> UA` and `UA -> DE`).
- **Multilingual Extensibility:** The data model and UI are language-agnostic from day one, allowing additional languages (such as English, Polish, or French) to be introduced without rewriting application logic.
- **Zero-Code Content Authoring:** Content contributors can expand the app by editing static JSON files alone:
  - Adding a new topic requires only creating `public/data/topics/<topic-id>.json` and registering it in `public/data/topics.json`.
  - Adding a new language requires adding its metadata to `supportedLanguages` in `public/data/topics.json` and adding translation entries to topic JSON files.
- **Frictionless Static Delivery:** Users open the GitHub Pages URL, pick a topic, and start studying immediately. Preferences and study progress are persisted locally in the browser via `localStorage` (`flashcards:v1:settings` and `flashcards:v1:progress`).

---

## 2. Recommended Architecture & Rationale

### Layered SPA Architecture

The application follows a clean, unidirectional **Layered SPA** architecture with strict separation between presentation, state orchestration, data access, and persistence:

```text
+-------------------------------------------------------------------------+
|                           PRESENTATION LAYER                            |
|                                                                         |
|  Views (Route-Level Containers)                                         |
|    - TopicsView (#/)                                                    |
|    - StudyView  (#/topics/:topicId)                                     |
|                                                                         |
|  UI Components (Presentational & Interactive)                           |
|    - AppShell, AppHeader, SettingsModal, DirectionToggle                |
|    - TopicCard, FlashcardItem, StudyControls, ProgressBar               |
|    - SessionComplete, LoadingState, EmptyState, ErrorState              |
+------------------------------------+------------------------------------+
                                     | props / events / composable calls
                                     v
+-------------------------------------------------------------------------+
|                      APPLICATION STATE LAYER                            |
|                                                                         |
|  Vue Composables (Domain Logic & Reactive State)                        |
|    - useSettings()      -> active source/target lang, preferences       |
|    - useTopics()        -> topic registry loading, caching, filtering   |
|    - useStudySession()  -> deck order, shuffle, flip, progress, reset   |
+-------------------+---------------------------------+-------------------+
                    |                                 |
                    v                                 v
+--------------------------------------+  +-------------------------------+
|        DATA ACCESS LAYER             |  |      PERSISTENCE LAYER        |
|                                      |  |                               |
|  Data Repository & Validators        |  |  Storage Adapter              |
|    - fetchTopicsRegistry()           |  |    - read/write JSON safely   |
|    - fetchTopicDeck(topicId)         |  |    - schemaVersion checks     |
|    - runtime schema validation       |  |    - fallback on quota/error  |
+-------------------+------------------+  +---------------+---------------+
                    |                                     |
                    | fetch(${BASE_URL}data/...)          | localStorage
                    v                                     v
+--------------------------------------+  +-------------------------------+
|        STATIC JSON ASSETS            |  |       BROWSER STORAGE         |
|                                      |  |                               |
|  public/data/topics.json             |  |  flashcards:v1:settings       |
|  public/data/topics/<topic-id>.json  |  |  flashcards:v1:progress       |
+--------------------------------------+  +-------------------------------+
```

### Architectural Rationale & Engineering Principles

1. **Separation of Concerns (SoC):**
   - **Views** bind route parameters and composables to layout components; they do not contain raw `fetch()` or `localStorage` calls.
   - **Presentational Components** (`FlashcardItem`, `TopicCard`, `ProgressBar`) receive typed props and emit semantic events, making them reusable and trivial to unit-test.
   - **Composables** encapsulate all stateful rules (card flipping, shuffling, direction swapping, completion detection, progress persistence).
   - **Data Repository & Validators** isolate URL construction (`${import.meta.env.BASE_URL}data/...`), HTTP error handling, and runtime JSON validation so malformed hand-edited JSON fails gracefully with actionable error states.

2. **SOLID Alignment:**
   - **Single Responsibility (SRP):** Each module has one clear reason to change (e.g., storage serialization changes only affect the storage adapter; card flip animation changes only affect `FlashcardItem`).
   - **Open/Closed Principle (OCP):** New topics and languages extend the application purely through data files, without modifying component or composable code.
   - **Dependency Inversion (DIP):** Composables depend on repository and storage interfaces rather than directly coupling to `window.fetch` or `window.localStorage`. This allows clean unit testing with in-memory mocks and keeps a future storage backend (if ever needed) decoupled from UI logic.

3. **DRY Without Over-Engineering:**
   - Shared UI states (`LoadingState`, `EmptyState`, `ErrorState`) are extracted into dedicated components used across both `TopicsView` and `StudyView`.
   - Shared TypeScript interfaces (`TopicsRegistry`, `TopicMeta`, `TopicData`, `WordEntry`, `WordTranslation`, `UserSettings`, `ProgressMap`, `TopicProgress`) serve as the single contract across data validators, composables, and components.
   - No unnecessary state-management boilerplate or abstraction layers are introduced for single-use logic.

---

## 3. Technology Stack Comparison

Each technology choice is evaluated against the project's core constraints: static GitHub Pages hosting, small bundle size, high maintainability, clean TypeScript support, and zero backend complexity.

### 3.1 Frontend Framework

| Option | Pros | Cons | Verdict |
| :--- | :--- | :--- | :--- |
| **Vue 3 (Composition API, `<script setup>`)** | Clean Single-File Components (SFCs) co-locating template, script, and scoped CSS; first-class TypeScript support; fine-grained reactivity; ergonomic `<Transition>` support for card animations; small production runtime (~20 KB gzipped); gentle learning curve. | Smaller ecosystem than React (irrelevant for a self-contained static app). | **CHOSEN** — Best balance of readability, maintainability, scoped styling, and reactivity with minimal boilerplate. |
| **React** | Massive ecosystem, mature TypeScript tooling, wide familiarity. | Requires extra choices for styling/routing/animations; JSX + hooks have more boilerplate (`useMemo`/`useCallback` ceremony); larger baseline runtime than Vue/Svelte. | Rejected — More ceremony than needed for a focused, lightweight static SPA. |
| **Svelte** | Very small compiled bundle; concise reactivity; built-in scoped styles and transitions. | Smaller tooling/testing ecosystem; runes/compiler syntax shifts across major versions; fewer team-standard patterns than Vue 3. | Rejected — Strong runner-up, but Vue 3 offers more mature TypeScript + testing ergonomics. |
| **Vanilla TypeScript** | Zero framework overhead; complete control over DOM and bundle size. | Manual DOM diffing, event listener cleanup, modal focus trapping, routing, and state synchronization quickly turn into ad-hoc framework code. | Rejected — Higher maintenance cost and bug risk as UI states grow. |

### 3.2 Build Tool

| Option | Pros | Cons | Verdict |
| :--- | :--- | :--- | :--- |
| **Vite** | Native ESM dev server with instant HMR; first-class Vue 3 (`@vitejs/plugin-vue`) and TypeScript support; built-in `base` path handling and `import.meta.env.BASE_URL`; clean `public/` static asset copying; seamless Vitest integration. | Production builds use Rollup under the hood (rare edge-case differences between dev and prod if misconfigured). | **CHOSEN** — Industry standard for Vue 3 + TypeScript and ideal for GitHub Pages subpath builds. |
| **Parcel** | Zero-config philosophy; handles HTML/CSS/TS out of the box. | Weaker Vue 3 SFC ecosystem integration; less transparent subpath (`base`) and Vitest integration than Vite. | Rejected — Less aligned with Vue 3 and Vitest tooling. |
| **esbuild (standalone)** | Extremely fast bundling and TypeScript transpilation. | No built-in Vue SFC compiler, dev server HMR, or HTML/asset pipeline without custom glue scripts. | Rejected — Requires maintaining custom build plumbing that Vite already provides. |

### 3.3 Styling Approach

| Option | Pros | Cons | Verdict |
| :--- | :--- | :--- | :--- |
| **Vanilla CSS + CSS Custom Properties** | Zero runtime or build-plugin overhead; native Vue `<style scoped>` isolation; design tokens via `:root` custom properties (easy theming/dark mode); full control over 3D CSS transforms (`perspective`, `transform-style: preserve-3d`, `backface-visibility`) for flashcard flips. | Requires discipline in naming and maintaining a small token stylesheet. | **CHOSEN** — Ideal for clean typography, 3D card flip animations, and zero extra dependencies. |
| **Tailwind CSS** | Rapid utility-first prototyping; built-in responsive and spacing scale. | Verbose HTML templates; extra PostCSS/build configuration; custom 3D flip transforms and complex focus states still require custom CSS or arbitrary classes. | Rejected — Adds dependency and template noise for a focused UI with ~14 components. |
| **CSS Modules** | Strong local scoping and typed class imports in TS. | Redundant with Vue SFC `<style scoped>`; slightly more verbose class bindings (`$style.card`). | Rejected — Vue's built-in `<style scoped>` combined with global CSS custom properties is simpler. |

### 3.4 Routing

| Option | Pros | Cons | Verdict |
| :--- | :--- | :--- | :--- |
| **Vue Router (`createWebHashHistory`)** | Native support for GitHub Pages subpath hosting with zero 404 errors on refresh or deep-linking (`#/`, `#/topics/:topicId`); built-in browser back/forward history, route params, and fallback handling; no `404.html` hack needed. | URLs contain `#/` (purely cosmetic for a learning tool). | **CHOSEN** — Reliable, zero-hack SPA routing on static GitHub Pages. |
| **Vue Router (History Mode + `404.html` hack)** | Clean URLs without `#`. | GitHub Pages returns HTTP 404 on direct deep-link refresh; requires custom `404.html` redirect scripts that pollute `sessionStorage`, break HTTP status semantics, and complicate subpath handling. | Rejected — Fragile workaround with no functional benefit for this app. |
| **State-Based Routing (no router)** | Zero routing dependency. | Loses bookmarkable topic URLs, browser back/forward navigation, and standard deep-link sharing unless re-implemented manually. | Rejected — Poor UX and unnecessary custom history management. |

### 3.5 State Management

| Option | Pros | Cons | Verdict |
| :--- | :--- | :--- | :--- |
| **Vue Composables (`ref`/`reactive` module singletons)** | Zero extra dependencies; idiomatic Vue 3 Composition API; full TypeScript inference; easy to test directly as plain functions; perfectly sized for 3 small state domains (settings, topics cache, study session). | Lacks built-in Pinia DevTools time-travel plugin (unnecessary at this scale). | **CHOSEN** — Simplest, cleanest solution that avoids premature state-library overhead. |
| **Pinia** | Official Vue store library; structured store definitions; DevTools integration. | Additional dependency and boilerplate for an app with only settings, a cached topic list, and an ephemeral study session. | Rejected — Over-engineered for current scope; easy to adopt later if state complexity grows significantly. |

### 3.6 Testing Strategy

| Option | Pros | Cons | Verdict |
| :--- | :--- | :--- | :--- |
| **Vitest + `@vue/test-utils` (+ optional Playwright)** | Shares Vite config and TypeScript setup seamlessly; fast unit/component tests; ideal for testing JSON validators, `localStorage` adapter, composables (`useStudySession`, `useSettings`), and key component interactions. Optional Playwright covers real-browser 3D flip, keyboard shortcuts, and Hash routing smoke tests. | Playwright adds browser binary downloads in CI if enabled. | **CHOSEN** — Vitest + `@vue/test-utils` as required baseline; Playwright optional for E2E smoke tests. |
| **Jest + Testing Library** | Mature and widely known. | Requires separate Babel/ts-jest/vue-jest configuration that duplicates Vite's pipeline; slower feedback loop. | Rejected — Extra config friction compared to native Vitest. |

### Confirmed Stack Summary

| Concern | Confirmed Choice |
| :--- | :--- |
| Framework | Vue 3 (Composition API, `<script setup>`) |
| Language | TypeScript (strict mode) |
| Build Tool | Vite |
| Styling | Vanilla CSS + CSS Custom Properties + Vue `<style scoped>` |
| Routing | Vue Router (`createWebHashHistory`) |
| State Management | Vue Composables (`ref` / `reactive`) |
| Persistence | Browser `localStorage` (`flashcards:v1:settings`, `flashcards:v1:progress`) |
| Unit & Component Testing | Vitest + `@vue/test-utils` |
| Hosting & CI/CD | GitHub Pages + GitHub Actions |

---

## 4. Proposed Directory & File Structure

```text
Flashcards-on-Git-Hub-Pages/
|-- .github/
|   +-- workflows/
|       +-- deploy-pages.yml          # CI quality checks + GitHub Pages deployment
|-- public/
|   +-- data/
|       |-- topics.json               # Centralized topic registry & supportedLanguages
|       +-- topics/
|           |-- greetings.json        # Example topic deck (schemaVersion + words)
|           +-- <topic-id>.json       # Additional topic decks (zero-code extensible)
|-- src/
|   |-- assets/                       # Static icons/SVGs bundled by Vite (if needed)
|   |-- styles/
|   |   |-- tokens.css                # CSS Custom Properties (colors, typography, spacing, radii)
|   |   |-- reset.css                 # Minimal modern CSS reset
|   |   +-- base.css                  # Base typography, focus rings, utility classes, reduced-motion
|   |-- types/
|   |   |-- data.ts                   # TopicsRegistry, TopicMeta, TopicData, WordEntry, WordTranslation
|   |   |-- settings.ts               # UserSettings, StudyDirection, LanguageMeta
|   |   +-- progress.ts               # ProgressMap, TopicProgress
|   |-- data/
|   |   |-- repository.ts             # Static JSON fetching via `${import.meta.env.BASE_URL}data/...`
|   |   |-- validators.ts             # Runtime guards for topics.json and topic deck schemas
|   |   +-- storage.ts                # Safe localStorage adapter (flashcards:v1:settings & progress)
|   |-- composables/
|   |   |-- useSettings.ts            # Singleton reactive settings state + persistence
|   |   |-- useTopics.ts              # Topic registry loader, in-memory cache, error state
|   |   |-- useProgress.ts            # Per-topic progress read/write + reset
|   |   +-- useStudySession.ts        # Deck state: index, flip, shuffle, direction, completion
|   |-- router/
|   |   +-- index.ts                  # Vue Router (createWebHashHistory): #/, #/topics/:topicId
|   |-- components/
|   |   |-- layout/
|   |   |   |-- AppShell.vue          # Top-level page frame (header + main + modal host)
|   |   |   +-- AppHeader.vue         # Brand/home link, contextual back link, Settings trigger
|   |   |-- topics/
|   |   |   +-- TopicCard.vue         # Clickable topic card (title, metadata, progress badge)
|   |   |-- study/
|   |   |   |-- FlashcardItem.vue     # Interactive 3D flip card with front/back linguistic details
|   |   |   |-- StudyControls.vue     # Prev, Flip, Next, Shuffle, Restart action bar
|   |   |   |-- ProgressBar.vue       # Accessible linear progress bar + card counter
|   |   |   +-- SessionComplete.vue   # End-of-deck summary with restart / back-to-topics actions
|   |   |-- settings/
|   |   |   |-- SettingsModal.vue     # Accessible modal dialog for language pair & preferences
|   |   |   +-- DirectionToggle.vue   # Quick source <-> target language swap control
|   |   +-- feedback/
|   |       |-- LoadingState.vue      # Loading skeleton / indicator
|   |       |-- EmptyState.vue        # Graceful empty-deck or no-topics message
|   |       +-- ErrorState.vue        # User-friendly error banner with retry/back actions
|   |-- views/
|   |   |-- TopicsView.vue            # Route #/ : topic catalog grid + status states
|   |   +-- StudyView.vue             # Route #/topics/:topicId : active flashcard session
|   |-- App.vue                       # Root component mounting AppShell + RouterView
|   +-- main.ts                       # App bootstrap: mount Vue, router, base stylesheets
|-- tests/
|   |-- unit/
|   |   |-- validators.spec.ts        # Schema validation tests (valid + malformed JSON)
|   |   |-- storage.spec.ts           # localStorage fallback, corruption, versioning tests
|   |   +-- useStudySession.spec.ts   # Navigation, flip, shuffle, direction, completion tests
|   +-- components/
|       |-- FlashcardItem.spec.ts     # Flip interaction, keyboard activation, metadata rendering
|       +-- SettingsModal.spec.ts     # Modal open/close, Escape key, language swap validation
|-- index.html                        # SPA entry HTML
|-- package.json                      # Scripts (dev, build, preview, test, typecheck, lint)
|-- tsconfig.json                     # Strict TypeScript compiler configuration
+-- vite.config.ts                    # Vite config (base path, Vue plugin, Vitest config)
```

### Key Structural Decisions

- **`public/data/` vs `src/data/`:** Raw vocabulary JSON files live in `public/data/` so Vite copies them verbatim to `dist/data/` without bundling them into the JS chunk. This keeps the initial JS bundle small and enables on-demand loading of individual topics.
- **No `SettingsView` route:** Settings are presented in `SettingsModal`, accessible from `AppHeader` at any time without interrupting the active study route.
- **Co-located domain folders under `src/components/`:** Grouping by feature (`layout`, `topics`, `study`, `settings`, `feedback`) keeps the component tree navigable without deeply nested boilerplate.

---

## 14. Component Inventory & Responsibilities

### Component Hierarchy Overview

```text
App.vue
  +-- AppShell
        |-- AppHeader
        |-- <main> -> RouterView
        |     |-- TopicsView (#/)
        |     |     |-- LoadingState / ErrorState / EmptyState
        |     |     +-- TopicCard (v-for)
        |     +-- StudyView (#/topics/:topicId)
        |           |-- LoadingState / ErrorState / EmptyState
        |           |-- DirectionToggle
        |           |-- ProgressBar
        |           |-- FlashcardItem
        |           |-- StudyControls
        |           +-- SessionComplete
        +-- SettingsModal (teleported / overlay, triggered from AppHeader)
```

### Component Responsibilities Matrix

| Component | Layer / Group | Primary Responsibility | Key Inputs (Props / State) | Key Outputs (Events / Actions) | Accessibility Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`AppShell`** | Layout | Provides the consistent page structure (skip link, header, main content container, modal mount point) across all views. | Slot content (`RouterView`), `isSettingsOpen` state. | Coordinates opening/closing `SettingsModal`. | Provides semantic `<header>` and `<main>` landmarks plus a "Skip to main content" link. |
| **`AppHeader`** | Layout | Displays app title/home link, contextual back link when in `StudyView`, and Settings button. | Current route metadata. | Emits `open-settings`; navigates to `#/`. | Uses `<nav>` landmark, clear `aria-label` on icon buttons, visible focus outlines. |
| **`TopicsView`** | View (`#/`) | Loads and displays the catalog of available topics from `public/data/topics.json`, merged with local progress summaries. | `useTopics()`, `useSettings()`, `useProgress()`. | Navigates to `#/topics/:topicId` on topic selection; triggers retry on error. | Uses `<h1>` page heading; renders topic list as a semantic `<ul>` grid. |
| **`TopicCard`** | Topics | Renders a single topic entry with title, optional description/level tag, word count, and local completion progress. | `topic: TopicMeta`, `progress?: TopicProgress`. | Navigates to `#/topics/:topicId` via `<RouterLink>` or emits `select`. | Entire card is a single keyboard-focusable link with concise accessible name. |
| **`StudyView`** | View (`#/topics/:topicId`) | Orchestrates an active flashcard study session: fetches the topic deck, handles keyboard shortcuts, and switches between active card and completion screen. | Route param `topicId`, `useStudySession()`, `useSettings()`. | Updates `flashcards:v1:progress`; navigates back to `#/`. | Manages focus transitions between card changes and session completion; ignores shortcuts when `SettingsModal` is open. |
| **`FlashcardItem`** | Study | Displays the active flashcard with 3D flip animation: front shows source-language term (with optional `article`); back shows target-language translation plus optional `plural`, `example`, and `notes`. | `card: WordEntry`, `sourceLang`, `targetLang`, `isFlipped: boolean`, `showHints?: boolean`. | Emits `flip` on click/tap or `Space`/`Enter`. | Interactive button/region with `aria-pressed` or clear flip cue; respects `prefers-reduced-motion` by falling back to cross-fade/instant swap. |
| **`StudyControls`** | Study | Renders primary session controls: Previous card, Flip card, Next card, Shuffle deck, and Restart session. | `canPrev: boolean`, `canNext: boolean`, `isFlipped: boolean`, `isShuffled: boolean`. | Emits `prev`, `next`, `flip`, `toggle-shuffle`, `restart`. | All buttons have explicit text or `aria-label`, disabled states (`disabled`), and touch-friendly target sizes (>= 44x44 px). |
| **`ProgressBar`** | Study | Visualizes current position in the deck (e.g., `Card 4 of 20`) and completion percentage. | `current: number`, `total: number`. | Display-only. | Uses `role="progressbar"` with `aria-valuenow`, `aria-valuemin="1"`, `aria-valuemax`, and human-readable text label. |
| **`SessionComplete`** | Study | Displays end-of-deck completion summary (cards reviewed, topic title) and next-step actions. | `topicTitle: string`, `totalCards: number`. | Emits `restart`, `shuffle-restart`, or navigates back to `#/`. | Moves focus to completion heading on mount so keyboard and screen-reader users are informed immediately. |
| **`SettingsModal`** | Settings | Allows users to select `sourceLang` and `targetLang` from `supportedLanguages`, toggle study options (e.g., auto-reset flip, show examples/notes), and reset local progress. | `isOpen: boolean`, `settings: UserSettings`, `supportedLanguages`. | Emits `close`, `update-settings`, `reset-progress`. | Uses `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, focus trap while open, `Escape` to close, and restores focus to trigger button on close. |
| **`DirectionToggle`** | Settings / Study | Placed in `StudyView` to provide one-click reversal of `sourceLang` and `targetLang` (e.g., `DE -> UA` to `UA -> DE`). | `sourceLang: string`, `targetLang: string`. | Emits `swap` (updates `flashcards:v1:settings`). | Descriptive `aria-label` (e.g., "Swap language direction: currently German to Ukrainian") and live feedback. |
| **`ErrorState`** | Feedback | Displays a clear, non-technical error message when a topic JSON fails to fetch, does not exist (404), or fails schema validation. | `title: string`, `message: string`, `canRetry?: boolean`, `showHomeLink?: boolean`. | Emits `retry`; optional link to `#/`. | Uses `role="alert"` so errors are announced immediately by assistive technologies. |
| **`EmptyState`** | Feedback | Displays a friendly message when `topics.json` has no topics or a topic deck contains zero usable words for the selected language pair. | `title: string`, `message: string`, `actionLabel?: string`. | Emits `action` (e.g., back to topics or open settings). | Clear heading hierarchy and actionable recovery button. |
| **`LoadingState`** | Feedback | Indicates ongoing asynchronous loading of `topics.json` or `topics/<topic-id>.json`. | `label?: string` (e.g., "Loading flashcards..."). | Display-only. | Uses `role="status"` and `aria-live="polite"`; spinner animation pauses under `prefers-reduced-motion`. |
