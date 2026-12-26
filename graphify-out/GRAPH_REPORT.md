# Graph Report - Flashcards-on-Git-Hub-Pages  (2026-12-26)

## Corpus Check
- 175 files · ~592,167 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 5)

## Summary
- 1039 nodes · 1569 edges · 66 communities (63 shown, 3 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 94 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ffa609d7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- openspec/config.yaml
- 11. GitHub Pages Deployment Architecture
- 6.2 Edge-Case and Error Workflows
- ADDED Requirements
- useStudySession
- 13.1 Functional Requirements (FR)
- models.ts
- TopicsView.vue
- package.json
- 9. State & Settings Model
- Requirements
- 10. Design Concept & UX Decisions
- ADDED Requirements
- Requirements
- ADDED Requirements
- deploy-pages.yml
- Design
- Requirements
- validate-data.mjs
- deploy
- AGENTS.md
- StudyView.vue
- messages.ts
- t
- compilerOptions
- EmptyState.vue
- AGENTS.md
- SessionComplete.vue
- AGENTS.md
- TopicCard.vue
- 1. Color Palette
- SettingsModal.vue
- useStudySession.ts
- flashcards.spec.ts
- t
- ADDED Requirements
- Requirements
- StudyControls.vue
- useSettingsStore.ts
- ProgressBar.vue
- validate-data.d.mts
- Proposal
- 02 — UX Tokens, Layout Hierarchy & Mobile Swipes
- useProgressStore.ts
- StudyView.spec.ts
- ADDED Requirements
- Requirement: Card Navigation and Translation-Flash Prevention
- vue
- Requirement: Versioned localStorage persistence for settings and progress
- ADDED Requirements
- Architecture and Technology Stack
- Design: Favorites and UX Improvements
- Tasks: Add Favorites and UX Improvements
- Implementation Tasks: `build-flashcards-app`
- 3. Technology Stack Comparison
- Decisions
- Proposal: Add Favorites and UX Improvements
- flashcards-app/README.md
- 10.5 Page Layout & Composition (Plain ASCII Wireframes)
- Decisions
- Flashcards Web Application -- Exploration Documentation
- 5. Building the Favorites Deck in `StudyView.vue`
- 10.2 Color Palette, Tokens & Iconography
- 10.4 Flashcard Styling, 3D Flip Animation & Transition Safety
- loadTopicWithRegistry

## God Nodes (most connected - your core abstractions)
1. `useSettingsStore` - 34 edges
2. `useStudySession()` - 29 edges
3. `vue` - 27 edges
4. `useI18n()` - 25 edges
5. `vitest` - 21 edges
6. `t()` - 20 edges
7. `compilerOptions` - 16 edges
8. `TopicsRegistry` - 14 edges
9. `useTopicsStore` - 14 edges
10. `TopicData` - 13 edges

## Surprising Connections (you probably didn't know these)
- `4. Virtual "Favorites" Topic & Router Integration` --references--> `TopicMeta`  [INFERRED]
  docs/exploration/favorites-and-ux-improvements/01-favorites-feature.md → src/types/models.ts
- `Origin `topicId` Mapping` --references--> `useStudySession()`  [INFERRED]
  docs/exploration/favorites-and-ux-improvements/01-favorites-feature.md → src/composables/useStudySession.ts
- `Bug Trap 2: `useStudySession` Reset Watcher (`src/composables/useStudySession.ts:231-241`)` --references--> `useStudySession()`  [INFERRED]
  docs/exploration/favorites-and-ux-improvements/01-favorites-feature.md → src/composables/useStudySession.ts
- `Empty State & Progress Store` --references--> `useStudySession()`  [INFERRED]
  docs/exploration/favorites-and-ux-improvements/01-favorites-feature.md → src/composables/useStudySession.ts
- `3. `FlashcardItem.vue` Existing Mechanics to Preserve` --references--> `resetFlipWithoutFlash()`  [INFERRED]
  docs/exploration/favorites-and-ux-improvements/02-ux-tokens-and-swipes.md → src/composables/useStudySession.ts

## Import Cycles
- None detected.

## Communities (66 total, 3 thin omitted)

### Community 1 - "11. GitHub Pages Deployment Architecture"
Cohesion: 0.20
Nodes (10): 11.1 Static Hosting Constraints, 11.2 Vite `base` Path Handling, 11.3 Runtime JSON Fetches via `import.meta.env.BASE_URL`, 11.4 Hash Mode SPA Routing Rationale, 11.5 GitHub Actions CI/CD Workflow Design, 11.6 Caching Considerations for JSON Updates, 11.7 Local Preview Testing, 11. GitHub Pages Deployment Architecture (+2 more)

### Community 2 - "6.2 Edge-Case and Error Workflows"
Cohesion: 0.07
Nodes (27): 5.1 Global Chrome: `AppShell` and `AppHeader`, 5.2 Topics Page (`TopicsView`, Route `#/`), 5.3 Flashcards Study Page (`StudyView`, Route `#/topics/:topicId`), 5.4 Settings (`SettingsModal`), 5. Detailed Page & Component Descriptions, 6.1 Primary Happy Path (11 Steps), 6.2 Edge-Case and Error Workflows, 6. Complete User Workflows (+19 more)

### Community 3 - "ADDED Requirements"
Cohesion: 0.07
Nodes (28): ADDED Requirements, Flashcard Study, Purpose, Requirement: Accessibility and Responsive Study Experience, Requirement: Card Flip Interaction and Motion Accessibility, Requirement: Card Navigation and Translation-Flash Prevention, Requirement: Flashcard Content Display and Optional Linguistic Metadata, Requirement: Per-Session Shuffle Mode (+20 more)

### Community 4 - "useStudySession"
Cohesion: 0.24
Nodes (17): Component Responsibilities Matrix, 9.1 Separation of Concerns (Three State Layers), State Inventory & Ownership, 4. Study Session Engine, 7. Flashcards Study Screen, fisherYatesShuffle(), resolveFace(), useStudySession() (+9 more)

### Community 5 - "13.1 Functional Requirements (FR)"
Cohesion: 0.06
Nodes (31): 12.1 Risk Assessment Matrix, 12.2 Concrete Mitigation Strategies, 12.3 Resilient Data & Storage Flow (ASCII), 13.1 Functional Requirements (FR), 13.2 Non-Functional Requirements (NFR), 15.1 Confirmed Decisions (Locked from Discovery), 15.2 Explicit Assumptions, 15.3 Remaining Open Questions for Refinement (+23 more)

### Community 6 - "models.ts"
Cohesion: 0.08
Nodes (50): Architectural Rationale & Engineering Principles, 8.2 Data Loading Lifecycle, D3: Layered SPA Architecture & Directory Layout, D4: Static JSON Repository & Runtime Validation, 2. Domain Types, Runtime JSON Validation & Data Repository, UseStudySessionReturn, buildDataUrl(), clearRepositoryCache() (+42 more)

### Community 7 - "TopicsView.vue"
Cohesion: 0.15
Nodes (10): defaultLang, hasError, isEmpty, isLoading, progressStore, router, settingsStore, { t } (+2 more)

### Community 8 - "package.json"
Cohesion: 0.06
Nodes (40): devDependencies, eslint@^10.17.0, eslint-plugin-vue@^10.13.0, globals@^17.15.0, jsdom@^31.3.0, @playwright/test@^1.66.1, @types/node@^22.13.10, typescript@^5.7.3 (+32 more)

### Community 9 - "9. State & Settings Model"
Cohesion: 0.07
Nodes (27): 02 - Data Model, Registry Mechanism & State Management, 7.1 Data Modeling Principles, 7.2 `public/data/topics.json` - Registry Schema & Example, 7.3 Topic Word File (`public/data/topics/<topic-id>.json`) - Schema & Example, 7.4 TypeScript Interface Blueprint (Documentation Reference), 7.5 Runtime JSON Validation Strategy, 7. JSON Data Structures, 8.1 Why GitHub Pages Requires a Centralized Manifest (+19 more)

### Community 10 - "Requirements"
Cohesion: 0.07
Nodes (28): Flashcard Study Specification, Purpose, Requirement: Accessibility and Responsive Study Experience, Requirement: Card Flip Interaction and Motion Accessibility, Requirement: Card Navigation and Translation-Flash Prevention, Requirement: Flashcard Content Display and Optional Linguistic Metadata, Requirement: Per-Session Shuffle Mode, Requirement: Progress Counter and Accessible Progress Bar (+20 more)

### Community 11 - "10. Design Concept & UX Decisions"
Cohesion: 0.22
Nodes (8): 10.1 Visual Style & Aesthetic Direction, 10.3 Typography & Scale, 10.6 Responsive Behavior & Breakpoints, 10.7 Accessibility (WCAG 2.1 AA), 10.8 Visual Verification Gate (Post-Implementation), 10. Design Concept & UX Decisions, Design System, Visual Concept, and UX Decisions, Touch Targets and Gesture Considerations

### Community 12 - "ADDED Requirements"
Cohesion: 0.08
Nodes (23): ADDED Requirements, Purpose, Requirement: Accessible settings modal overlay, Requirement: Clamp out-of-bounds persisted card index, Requirement: Configure study language pair, UI language, and theme, Requirement: Live application of settings without losing study context, Requirement: Safe degradation when browser storage is unavailable, full, or corrupt, Requirement: Versioned localStorage persistence for settings and progress (+15 more)

### Community 13 - "Requirements"
Cohesion: 0.08
Nodes (23): Purpose, Requirement: Accessible settings modal overlay, Requirement: Clamp out-of-bounds persisted card index, Requirement: Configure study language pair, UI language, and theme, Requirement: Live application of settings without losing study context, Requirement: Safe degradation when browser storage is unavailable, full, or corrupt, Requirement: Versioned localStorage persistence for settings and progress, Requirements (+15 more)

### Community 14 - "ADDED Requirements"
Cohesion: 0.10
Nodes (19): ADDED Requirements, Purpose, Requirement: Display topic cards and resume indicators, Requirement: Handle catalog loading, empty, and error states, Requirement: Load centralized topic registry, Requirement: Navigate to selected topic, Requirement: Reconcile manifest word count with loaded topic data, Requirement: Zero-code topic and language extensibility (+11 more)

### Community 15 - "deploy-pages.yml"
Cohesion: 0.05
Nodes (43): name, on, pull_request, push, workflow_dispatch, branches, branches, 1. Enable GitHub Actions as the Pages Source (+35 more)

### Community 16 - "Design"
Cohesion: 0.29
Nodes (6): Context, Current State & Constraints, Design, Goals / Non-Goals, Migration Plan, Risks / Trade-offs

### Community 17 - "Requirements"
Cohesion: 0.10
Nodes (19): Purpose, Requirement: Display topic cards and resume indicators, Requirement: Handle catalog loading, empty, and error states, Requirement: Load centralized topic registry, Requirement: Navigate to selected topic, Requirement: Reconcile manifest word count with loaded topic data, Requirement: Zero-code topic and language extensibility, Requirements (+11 more)

### Community 18 - "validate-data.mjs"
Cohesion: 0.21
Nodes (14): assertLocalizedTextMap(), isNonEmptyString(), isNonNegativeInteger(), isRecord(), OPTIONAL_TRANSLATION_FIELDS, readJsonFile(), validateDataDirectory(), validateLanguageMeta() (+6 more)

### Community 19 - "deploy"
Cohesion: 0.07
Nodes (30): cancel-in-progress, group, concurrency, environment, if, needs, permissions, runs-on (+22 more)

### Community 20 - "AGENTS.md"
Cohesion: 0.29
Nodes (5): 1. Project Overview, 2. Four-Layer SPA Architecture, 3. Working Rules, 4. Testing & Verification Commands, 5. Build & GitHub Pages Deployment

### Community 21 - "StudyView.vue"
Cohesion: 0.10
Nodes (22): clearPendingAnimationFrames(), currentTopic, handleKeydown(), hasModifierKey(), isDialogOpen(), isEmpty, isError, isLoading (+14 more)

### Community 22 - "messages.ts"
Cohesion: 0.13
Nodes (19): Edge Cases, @vue/test-utils, props, settings, { t }, de, en, I18nInstance (+11 more)

### Community 23 - "t"
Cohesion: 0.20
Nodes (9): displayBackLabel, displayMessage, displayRetryLabel, displayTitle, emit, hasBackAction, props, settings (+1 more)

### Community 24 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, baseUrl, esModuleInterop, isolatedModules, jsx, lib, module, moduleResolution (+9 more)

### Community 25 - "EmptyState.vue"
Cohesion: 0.33
Nodes (5): displayMessage, emit, props, settings, { t }

### Community 26 - "AGENTS.md"
Cohesion: 0.29
Nodes (6): 1. Project Overview, 2. Four-Layer SPA Architecture, 3. Working Rules, 4. Testing & Verification Commands, 5. Build & GitHub Pages Deployment, AGENTS.md

### Community 27 - "SessionComplete.vue"
Cohesion: 0.14
Nodes (12): dependencies, vue@^3.5.13, vue-router@^4.5.0, vue-router, emit, settingsStore, { t }, completedSummary (+4 more)

### Community 28 - "AGENTS.md"
Cohesion: 0.29
Nodes (6): 1. Project Overview, 2. Four-Layer SPA Architecture, 3. Working Rules, 4. Testing & Verification Commands, 5. Build & GitHub Pages Deployment, AGENTS.md

### Community 29 - "TopicCard.vue"
Cohesion: 0.16
Nodes (14): cardCountLabel, description, emit, handleSelect(), hasResume, props, resumeBadgeText, resumePosition (+6 more)

### Community 30 - "1. Color Palette"
Cohesion: 0.20
Nodes (9): 1. Color Palette, 2. Typography, 3. Spacing, Radii & Elevation, 4. Motion & Layout, Dark Theme (Charcoal), Design System — Flashcards on GitHub Pages, German Article Accents, Light Theme (Paper & Ink) (+1 more)

### Community 31 - "SettingsModal.vue"
Cohesion: 0.15
Nodes (15): attachModalEffects(), availableLanguages, DEFAULT_LANGUAGES, detachModalEffects(), dialogRef, emit, FOCUSABLE_SELECTOR, getFocusableElements() (+7 more)

### Community 32 - "useStudySession.ts"
Cohesion: 0.11
Nodes (16): emit, props, settingsStore, sourceLabel, { t }, targetLabel, emit, faces (+8 more)

### Community 33 - "flashcards.spec.ts"
Cohesion: 0.18
Nodes (6): attachNetworkAndErrorWatchers(), getContrastSample(), parseRgb(), relativeLuminance(), resolveOpaqueBg(), VIEWPORTS

### Community 34 - "t"
Cohesion: 0.25
Nodes (9): displayMessage, themeOptions, actionLabel, resumeBadgeAriaLabel, interpolate(), resolveTemplate(), t(), formatFaceAnnouncement() (+1 more)

### Community 35 - "ADDED Requirements"
Cohesion: 0.12
Nodes (16): ADDED Requirements, Purpose, Requirement: Automated CI/CD Quality Gate and GitHub Pages Deployment, Requirement: Hash Mode URL Routing, Requirement: Subpath Base URL Asset and Data Resolution, Requirement: Zero-Backend Static Runtime, Scenario: Application runs from static file hosting, Scenario: Browser Back and Forward navigation (+8 more)

### Community 36 - "Requirements"
Cohesion: 0.12
Nodes (16): Purpose, Requirement: Automated CI/CD Quality Gate and GitHub Pages Deployment, Requirement: Hash Mode URL Routing, Requirement: Subpath Base URL Asset and Data Resolution, Requirement: Zero-Backend Static Runtime, Requirements, Scenario: Application runs from static file hosting, Scenario: Browser Back and Forward navigation (+8 more)

### Community 37 - "StudyControls.vue"
Cohesion: 0.29
Nodes (6): emit, nextLabel, props, settingsStore, shuffleLabel, { t }

### Community 38 - "useSettingsStore.ts"
Cohesion: 0.38
Nodes (9): 3. `DEFAULT_SETTINGS` & Restoration Logic, SUPPORTED_UI_LANGS, DEFAULT_SETTINGS, isSupportedTheme(), isSupportedUiLang(), normalizeStudyLang(), sanitizeSettings(), SUPPORTED_THEMES (+1 more)

### Community 39 - "ProgressBar.vue"
Cohesion: 0.29
Nodes (6): clampedCurrent, percentage, progressLabel, props, settingsStore, { t }

### Community 42 - "Proposal"
Cohesion: 0.25
Nodes (7): Capabilities, Impact, Modified Capabilities, New Capabilities, Proposal, What Changes, Why

### Community 43 - "02 — UX Tokens, Layout Hierarchy & Mobile Swipes"
Cohesion: 0.06
Nodes (27): 02 — UX Tokens, Layout Hierarchy & Mobile Swipes, 1. Design Token & WCAG Contrast Audit (`src/styles/tokens.css`, `src/styles/base.css`, `DESIGN.md`), 2. Current vs. Target Component Diff Table, 3. `FlashcardItem.vue` Existing Mechanics to Preserve, 4. Pointer Events Swipe Design (`FlashcardItem.vue` & `StudyView.vue`), 5. Overflow & Test Impact Inventory, 6. Open Questions, CSS & Child-Element Guardrails (+19 more)

### Community 44 - "useProgressStore.ts"
Cohesion: 0.14
Nodes (21): 01 — Favorites Feature ("Улюблені слова"), 1. Repository Data Facts (`public/data/`), 2. Storage Format Comparison (`src/data/storage.ts:1-4`), 3. Design for `src/stores/useFavoritesStore.ts`, 4. Virtual "Favorites" Topic & Router Integration, 6. Favorite Icon Button in `FlashcardItem.vue`, 7. Edge Cases & Open Questions, 8. Test Impact (+13 more)

### Community 45 - "StudyView.spec.ts"
Cohesion: 0.11
Nodes (11): pinia@^3.0.1, pinia, vitest, app, createAppRouter(), router, routes, MockMediaQueryList (+3 more)

### Community 46 - "ADDED Requirements"
Cohesion: 0.10
Nodes (19): ADDED Requirements, Favorites Persistence Specification, Purpose, Requirement: Dual-Face Card Favorite Toggle Button, Requirement: Ephemeral Favorites Study Session with Snapshot Stability, Requirement: Reserve Favorites Topic ID in Data Validation, Requirement: Selective Multi-Topic Cold Load for Favorites, Requirement: Versioned Favorites Persistence and Sanitization (+11 more)

### Community 47 - "Requirement: Card Navigation and Translation-Flash Prevention"
Cohesion: 0.11
Nodes (17): ADDED Requirements, Flashcard Study Delta Specification, MODIFIED Requirements, Requirement: Accessibility and Responsive Study Experience, Requirement: Card Navigation and Translation-Flash Prevention, Requirement: Quick Study Direction Toggle, Requirement: Scaled Design Tokens, Desktop Card Sizing, and Flip Hint Copy, Scenario: Dedicated localized flip hint copy (+9 more)

### Community 48 - "vue"
Cohesion: 0.17
Nodes (8): vue, applyDocumentTheme(), resolveAppliedTheme(), settingsStore, systemPrefersDark, isSettingsOpen, ThemeMode, SAMPLE_WORDS

### Community 49 - "Requirement: Versioned localStorage persistence for settings and progress"
Cohesion: 0.17
Nodes (11): MODIFIED Requirements, Requirement: Configure study language pair, UI language, and theme, Requirement: Versioned localStorage persistence for settings and progress, Scenario: First-load default UI language is English, Scenario: Persist and restore sequential topic progress, Scenario: Persist and restore settings across reloads, Scenario: Select color theme, Scenario: Select study language pair (+3 more)

### Community 50 - "ADDED Requirements"
Cohesion: 0.18
Nodes (10): ADDED Requirements, MODIFIED Requirements, Requirement: Always-visible virtual Favorites card in catalog grid, Requirement: Display topic cards and resume indicators, Requirement: Expanded desktop catalog container and 4-column grid, Scenario: Catalog layout on wide desktop viewport, Scenario: Topic with no saved progress, Scenario: Topic with saved sequential progress (+2 more)

### Community 51 - "Architecture and Technology Stack"
Cohesion: 0.22
Nodes (9): 14. Component Inventory & Responsibilities, 1. Application Concept & Purpose, 2. Recommended Architecture & Rationale, 4. Proposed Directory & File Structure, Architecture and Technology Stack, Component Hierarchy Overview, Core Purpose, Key Structural Decisions (+1 more)

### Community 52 - "Design: Favorites and UX Improvements"
Cohesion: 0.22
Nodes (8): Context, Design: Favorites and UX Improvements, Goals, Goals / Non-Goals, Migration / Rollback, Non-Goals, Risks / Trade-offs, Visual References (Stitch Mockups)

### Community 53 - "Tasks: Add Favorites and UX Improvements"
Cohesion: 0.22
Nodes (8): 1. Design Tokens & Base CSS, 2. Default UI Language (`'uk'` -> `'en'`) & Settings Simplification, 3. Favorites Store, Types, i18n & Data Validation, 4. Multi-Topic Cold Load & Virtual Favorites Route, 5. Study Controls, Chrome Contrast, FlashcardItem Star & Swipes, 6. E2E Tests & Full Verification, Tasks: Add Favorites and UX Improvements, Workflow follow-up

### Community 54 - "Implementation Tasks: `build-flashcards-app`"
Cohesion: 0.22
Nodes (8): 1. Project Scaffolding & Test Environment Setup, 5. App Shell, Routing, Shared States & Design System, 6. Topics Catalog Screen, 8. Settings Modal, 9. End-to-End Integration, Accessibility & GitHub Pages CI/CD, Implementation Tasks: `build-flashcards-app`, Swarm Parallelization & Dependency Graph, Workflow follow-up

### Community 55 - "3. Technology Stack Comparison"
Cohesion: 0.25
Nodes (8): 3.1 Frontend Framework, 3.2 Build Tool, 3.3 Styling Approach, 3.4 Routing, 3.5 State Management, 3.6 Testing Strategy, 3. Technology Stack Comparison, Confirmed Stack Summary

### Community 56 - "Decisions"
Cohesion: 0.25
Nodes (8): 2. Virtual Favorites Topic & Reserved ID (`TopicsView.vue`, `scripts/validate-data.mjs`), 3. Cold-Load Multi-Topic Fetching & Avoiding `topicRequestGen` Cancellation, 4. Session Snapshot & Avoiding `useStudySession` Reset Watcher, 5. Dual-Face Star Button & Event Isolation (`FlashcardItem.vue`), 6. Design Tokens, Layout & Copy, 7. Pointer Events Swipe Navigation (`FlashcardItem.vue`, `StudyView.vue`), 8. Settings Modal & Default UI Language (`SettingsModal.vue`, `useSettingsStore.ts`, `messages.ts`), Decisions

### Community 57 - "Proposal: Add Favorites and UX Improvements"
Cohesion: 0.25
Nodes (7): Capabilities, Impact, Modified Capabilities, New Capabilities, Proposal: Add Favorites and UX Improvements, What Changes, Why

### Community 58 - "flashcards-app/README.md"
Cohesion: 0.29
Nodes (4): Candidate Free / Stable Options (Future Reference), Future Data Storage Outlook, GitHub Pages Deployment and Operations, Migration Readiness Summary

### Community 59 - "10.5 Page Layout & Composition (Plain ASCII Wireframes)"
Cohesion: 0.29
Nodes (7): 10.5 Page Layout & Composition (Plain ASCII Wireframes), Feedback & Completion State Wireframes (`LoadingState`, `EmptyState`, `ErrorState`, `SessionComplete`), `SettingsModal` -- Desktop (Slide-over Drawer / Centered Dialog) & Mobile (Sheet), Study View (`#/topics/:topicId`) -- Desktop (`> 1024px`), Study View (`#/topics/:topicId`) -- Mobile (`< 640px`), Topics View (`#/`) -- Desktop (`> 1024px`), Topics View (`#/`) -- Mobile (`< 640px`)

### Community 60 - "Decisions"
Cohesion: 0.29
Nodes (7): D1: Frontend Stack — Vue 3 (Composition API) + Vite + TypeScript + Vanilla CSS, D2: Routing — Vue Router Hash Mode (`createWebHashHistory`), D5: State Management & Versioned `localStorage` Persistence, D6: Flashcard 3D Flip, Reduced Motion & Zero Translation Flash, D7: Testing Strategy & Visual Verification Gate, D8: GitHub Pages CI/CD Pipeline & Caching, Decisions

### Community 61 - "Flashcards Web Application -- Exploration Documentation"
Cohesion: 0.33
Nodes (6): Confirmed Decisions Summary, Document Index, Executive Summary, Exploration Coverage Matrix (Deliverables 1-15), Flashcards Web Application -- Exploration Documentation, Next Steps for OpenSpec

### Community 62 - "5. Building the Favorites Deck in `StudyView.vue`"
Cohesion: 0.40
Nodes (5): 5. Building the Favorites Deck in `StudyView.vue`, Bug Trap 1: `topicRequestGen` Cancellation (`src/stores/useTopicsStore.ts:30, 73-99`), Bug Trap 2: `useStudySession` Reset Watcher (`src/composables/useStudySession.ts:231-241`), Empty State & Progress Store, Origin `topicId` Mapping

### Community 63 - "10.2 Color Palette, Tokens & Iconography"
Cohesion: 0.40
Nodes (5): 10.2 Color Palette, Tokens & Iconography, Core Theme Tokens, Example CSS Token Structure, Iconography Contract, Optional German Gender-Article Accent Hints

### Community 64 - "10.4 Flashcard Styling, 3D Flip Animation & Transition Safety"
Cohesion: 0.40
Nodes (5): 10.4 Flashcard Styling, 3D Flip Animation & Transition Safety, 3D Flip Mechanics, Card Dimensions and Styling, Flip-Reset Strategy (Preventing Translation Flash), `prefers-reduced-motion` Fallback

### Community 65 - "loadTopicWithRegistry"
Cohesion: 0.67
Nodes (3): Cold-Load 77-Topic Trap, handleRetry(), loadTopicWithRegistry()

## Knowledge Gaps
- **2 isolated node(s):** `English artifact language rule`, `OpenSpec spec-driven schema`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 580 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useStudySession()` connect `useStudySession` to `useStudySession.ts`, `useSettingsStore.ts`, `02 — UX Tokens, Layout Hierarchy & Mobile Swipes`, `useProgressStore.ts`, `vue`, `StudyView.vue`, `3. Technology Stack Comparison`, `Decisions`, `Decisions`, `5. Building the Favorites Deck in `StudyView.vue``?**
  _High betweenness centrality (0.103) - this node is a cross-community bridge._
- **Are the 18 inferred relationships involving `useStudySession()` (e.g. with `Bug Trap 2: `useStudySession` Reset Watcher (`src/composables/useStudySession.ts:231-241`)` and `Empty State & Progress Store`) actually correct?**
  _`useStudySession()` has 18 INFERRED edges - model-reasoned connections that need verification._
- **What connects `English artifact language rule`, `OpenSpec spec-driven schema` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `6.2 Edge-Case and Error Workflows` be split into smaller, more focused modules?**
  _Cohesion score 0.07142857142857142 - nodes in this community are weakly interconnected._
- **Why does `Architecture and Technology Stack` connect `Architecture and Technology Stack` to `flashcards-app/README.md`, `3. Technology Stack Comparison`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `useI18n()` (e.g. with `Edge Cases` and `Key Traps & Critical Findings`) actually correct?**
  _`useI18n()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `ADDED Requirements` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._