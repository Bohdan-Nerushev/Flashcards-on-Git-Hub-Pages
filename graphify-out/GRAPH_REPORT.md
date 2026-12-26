# Graph Report - Flashcards-on-Git-Hub-Pages  (2026-12-26)

## Corpus Check
- 177 files · ~599,299 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 5)

## Summary
- 1084 nodes · 1687 edges · 61 communities (57 shown, 4 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 97 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2e4509fe`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- openspec/config.yaml
- 3. Technology Stack Comparison
- 6.2 Edge-Case and Error Workflows
- ADDED Requirements
- useStudySession
- 13.1 Functional Requirements (FR)
- useTopicsStore.ts
- models.ts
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
- useSettingsStore.ts
- t
- compilerOptions
- EmptyState.vue
- AGENTS.md
- SessionComplete.vue
- AGENTS.md
- TopicCard.vue
- 1. Color Palette
- SettingsModal.vue
- FlashcardItem.vue
- flashcards.spec.ts
- messages.ts
- ADDED Requirements
- Requirements
- StudyControls.vue
- validators.ts
- ProgressBar.vue
- validate-data.d.mts
- Proposal
- 02 — UX Tokens, Layout Hierarchy & Mobile Swipes
- TopicsView.vue
- StudyView.spec.ts
- ADDED Requirements
- Requirement: Card Navigation and Translation-Flash Prevention
- vue
- Requirement: Versioned localStorage persistence for settings and progress
- ADDED Requirements
- 02 — UX Tokens, Layout Hierarchy & Mobile Swipes
- Design: Favorites and UX Improvements
- Tasks: Add Favorites and UX Improvements
- Implementation Tasks: `build-flashcards-app`
- DirectionToggle.vue
- Decisions
- Proposal: Add Favorites and UX Improvements
- LoadingState.vue
- TopicsView.spec.ts
- Decisions

## God Nodes (most connected - your core abstractions)
1. `useSettingsStore` - 34 edges
2. `useStudySession()` - 30 edges
3. `vue` - 30 edges
4. `useI18n()` - 25 edges
5. `t()` - 22 edges
6. `vitest` - 22 edges
7. `compilerOptions` - 16 edges
8. `useTopicsStore` - 14 edges
9. `TopicsRegistry` - 14 edges
10. `TopicData` - 13 edges

## Surprising Connections (you probably didn't know these)
- `2. Default UI Language (`'uk'` -> `'en'`) & Settings Simplification` --references--> `useI18n()`  [INFERRED]
  openspec/changes/add-favorites-and-ux-improvements/tasks.md → src/i18n/messages.ts
- `3. Favorites Store, Types, i18n & Data Validation` --references--> `sanitizeFavoritesMap()`  [INFERRED]
  openspec/changes/add-favorites-and-ux-improvements/tasks.md → src/stores/useFavoritesStore.ts
- `Prioritized Open Questions` --references--> `useStudySession()`  [INFERRED]
  docs/exploration/favorites-and-ux-improvements/README.md → src/composables/useStudySession.ts
- `3.5 State Management` --references--> `useStudySession()`  [INFERRED]
  docs/exploration/flashcards-app/01-architecture-and-stack.md → src/composables/useStudySession.ts
- `4. Session Snapshot & Avoiding `useStudySession` Reset Watcher` --references--> `useStudySession()`  [INFERRED]
  openspec/changes/add-favorites-and-ux-improvements/design.md → src/composables/useStudySession.ts

## Import Cycles
- None detected.

## Communities (61 total, 4 thin omitted)

### Community 1 - "3. Technology Stack Comparison"
Cohesion: 0.05
Nodes (38): 14. Component Inventory & Responsibilities, 1. Application Concept & Purpose, 2. Recommended Architecture & Rationale, 3.1 Frontend Framework, 3.2 Build Tool, 3.3 Styling Approach, 3.4 Routing, 3.5 State Management (+30 more)

### Community 2 - "6.2 Edge-Case and Error Workflows"
Cohesion: 0.07
Nodes (27): 5.1 Global Chrome: `AppShell` and `AppHeader`, 5.2 Topics Page (`TopicsView`, Route `#/`), 5.3 Flashcards Study Page (`StudyView`, Route `#/topics/:topicId`), 5.4 Settings (`SettingsModal`), 5. Detailed Page & Component Descriptions, 6.1 Primary Happy Path (11 Steps), 6.2 Edge-Case and Error Workflows, 6. Complete User Workflows (+19 more)

### Community 3 - "ADDED Requirements"
Cohesion: 0.07
Nodes (28): ADDED Requirements, Flashcard Study, Purpose, Requirement: Accessibility and Responsive Study Experience, Requirement: Card Flip Interaction and Motion Accessibility, Requirement: Card Navigation and Translation-Flash Prevention, Requirement: Flashcard Content Display and Optional Linguistic Metadata, Requirement: Per-Session Shuffle Mode (+20 more)

### Community 4 - "useStudySession"
Cohesion: 0.21
Nodes (14): 5. Building the Favorites Deck in `StudyView.vue`, Bug Trap 1: `topicRequestGen` Cancellation (`src/stores/useTopicsStore.ts:30, 73-99`), Bug Trap 2: `useStudySession` Reset Watcher (`src/composables/useStudySession.ts:231-241`), Empty State & Progress Store, Origin `topicId` Mapping, 9.1 Separation of Concerns (Three State Layers), State Inventory & Ownership, resolveFace() (+6 more)

### Community 5 - "13.1 Functional Requirements (FR)"
Cohesion: 0.06
Nodes (31): 12.1 Risk Assessment Matrix, 12.2 Concrete Mitigation Strategies, 12.3 Resilient Data & Storage Flow (ASCII), 13.1 Functional Requirements (FR), 13.2 Non-Functional Requirements (NFR), 15.1 Confirmed Decisions (Locked from Discovery), 15.2 Explicit Assumptions, 15.3 Remaining Open Questions for Refinement (+23 more)

### Community 6 - "useTopicsStore.ts"
Cohesion: 0.16
Nodes (17): buildDataUrl(), clearRepositoryCache(), fetchJson(), fetchTopicData(), fetchTopicsRegistry(), RepositoryError, RepositoryErrorCode, resolveTopicRelativePath() (+9 more)

### Community 7 - "models.ts"
Cohesion: 0.24
Nodes (18): Architectural Rationale & Engineering Principles, 8.2 Data Loading Lifecycle, D3: Layered SPA Architecture & Directory Layout, D4: Static JSON Repository & Runtime Validation, 2. Domain Types, Runtime JSON Validation & Data Repository, CardFaceDescriptor, UseStudySessionOptions, UseStudySessionReturn (+10 more)

### Community 8 - "package.json"
Cohesion: 0.05
Nodes (44): dependencies, pinia@^3.0.1, vue@^3.5.13, vue-router@^4.5.0, devDependencies, eslint@^10.17.0, eslint-plugin-vue@^10.13.0, globals@^17.15.0 (+36 more)

### Community 9 - "9. State & Settings Model"
Cohesion: 0.07
Nodes (27): 02 - Data Model, Registry Mechanism & State Management, 7.1 Data Modeling Principles, 7.2 `public/data/topics.json` - Registry Schema & Example, 7.3 Topic Word File (`public/data/topics/<topic-id>.json`) - Schema & Example, 7.4 TypeScript Interface Blueprint (Documentation Reference), 7.5 Runtime JSON Validation Strategy, 7. JSON Data Structures, 8.1 Why GitHub Pages Requires a Centralized Manifest (+19 more)

### Community 10 - "Requirements"
Cohesion: 0.07
Nodes (28): Flashcard Study Specification, Purpose, Requirement: Accessibility and Responsive Study Experience, Requirement: Card Flip Interaction and Motion Accessibility, Requirement: Card Navigation and Translation-Flash Prevention, Requirement: Flashcard Content Display and Optional Linguistic Metadata, Requirement: Per-Session Shuffle Mode, Requirement: Progress Counter and Accessible Progress Bar (+20 more)

### Community 11 - "10. Design Concept & UX Decisions"
Cohesion: 0.08
Nodes (24): 10.1 Visual Style & Aesthetic Direction, 10.2 Color Palette, Tokens & Iconography, 10.3 Typography & Scale, 10.4 Flashcard Styling, 3D Flip Animation & Transition Safety, 10.5 Page Layout & Composition (Plain ASCII Wireframes), 10.6 Responsive Behavior & Breakpoints, 10.7 Accessibility (WCAG 2.1 AA), 10.8 Visual Verification Gate (Post-Implementation) (+16 more)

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
Cohesion: 0.05
Nodes (44): Cold-Load 77-Topic Trap, TopicsStoreStatus, activeError, activeStatus, assembleFavoritesDeck(), clearPendingAnimationFrames(), currentFavoriteRef, currentOriginTopicId (+36 more)

### Community 22 - "useSettingsStore.ts"
Cohesion: 0.16
Nodes (17): 3. `DEFAULT_SETTINGS` & Restoration Logic, pinia, vitest, @vue/test-utils, Messages, MESSAGES, DEFAULT_SETTINGS, isSupportedTheme() (+9 more)

### Community 23 - "t"
Cohesion: 0.13
Nodes (17): displayBackLabel, displayMessage, displayRetryLabel, displayTitle, emit, hasBackAction, props, settings (+9 more)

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
Cohesion: 0.33
Nodes (5): completedSummary, emit, props, settingsStore, { t }

### Community 28 - "AGENTS.md"
Cohesion: 0.29
Nodes (6): 1. Project Overview, 2. Four-Layer SPA Architecture, 3. Working Rules, 4. Testing & Verification Commands, 5. Build & GitHub Pages Deployment, AGENTS.md

### Community 29 - "TopicCard.vue"
Cohesion: 0.24
Nodes (10): description, emit, handleSelect(), hasResume, props, resumePosition, settings, { t } (+2 more)

### Community 30 - "1. Color Palette"
Cohesion: 0.20
Nodes (9): 1. Color Palette, 2. Typography, 3. Spacing, Radii & Elevation, 4. Motion & Layout, Dark Theme (Charcoal), Design System — Flashcards on GitHub Pages, German Article Accents, Light Theme (Paper & Ink) (+1 more)

### Community 31 - "SettingsModal.vue"
Cohesion: 0.14
Nodes (16): attachModalEffects(), availableLanguages, DEFAULT_LANGUAGES, detachModalEffects(), dialogRef, emit, FOCUSABLE_SELECTOR, getFocusableElements() (+8 more)

### Community 32 - "FlashcardItem.vue"
Cohesion: 0.17
Nodes (19): cardStyle, dragOffsetX, emit, faces, handleFlip(), handleKeydown(), handlePointerCancel(), handlePointerDown() (+11 more)

### Community 33 - "flashcards.spec.ts"
Cohesion: 0.18
Nodes (6): attachNetworkAndErrorWatchers(), getContrastSample(), parseRgb(), relativeLuminance(), resolveOpaqueBg(), VIEWPORTS

### Community 34 - "messages.ts"
Cohesion: 0.18
Nodes (10): de, en, I18nInstance, InterpolationParams, MessageKey, pickNonEmpty(), resolveTemplate(), SupportedUiLang (+2 more)

### Community 35 - "ADDED Requirements"
Cohesion: 0.12
Nodes (16): ADDED Requirements, Purpose, Requirement: Automated CI/CD Quality Gate and GitHub Pages Deployment, Requirement: Hash Mode URL Routing, Requirement: Subpath Base URL Asset and Data Resolution, Requirement: Zero-Backend Static Runtime, Scenario: Application runs from static file hosting, Scenario: Browser Back and Forward navigation (+8 more)

### Community 36 - "Requirements"
Cohesion: 0.12
Nodes (16): Purpose, Requirement: Automated CI/CD Quality Gate and GitHub Pages Deployment, Requirement: Hash Mode URL Routing, Requirement: Subpath Base URL Asset and Data Resolution, Requirement: Zero-Backend Static Runtime, Requirements, Scenario: Application runs from static file hosting, Scenario: Browser Back and Forward navigation (+8 more)

### Community 37 - "StudyControls.vue"
Cohesion: 0.29
Nodes (6): emit, nextLabel, props, settingsStore, shuffleLabel, { t }

### Community 38 - "validators.ts"
Cohesion: 0.28
Nodes (16): assertHeader(), isNonEmptyString(), isNonNegativeInteger(), isOptionalString(), isRecord(), OPTIONAL_TRANSLATION_FIELDS, parseArray(), parseLanguageMeta() (+8 more)

### Community 39 - "ProgressBar.vue"
Cohesion: 0.29
Nodes (6): clampedCurrent, percentage, progressLabel, props, settingsStore, { t }

### Community 42 - "Proposal"
Cohesion: 0.25
Nodes (7): Capabilities, Impact, Modified Capabilities, New Capabilities, Proposal, What Changes, Why

### Community 43 - "02 — UX Tokens, Layout Hierarchy & Mobile Swipes"
Cohesion: 0.06
Nodes (27): 01 — Favorites Feature ("Улюблені слова"), 1. Repository Data Facts (`public/data/`), 3. Design for `src/stores/useFavoritesStore.ts`, 4. Virtual "Favorites" Topic & Router Integration, 6. Favorite Icon Button in `FlashcardItem.vue`, 7. Edge Cases & Open Questions, 8. Test Impact, Critical Propagation & Accessibility Pitfalls (+19 more)

### Community 44 - "TopicsView.vue"
Cohesion: 0.10
Nodes (32): 2. Storage Format Comparison (`src/data/storage.ts:1-4`), 1. Favorites Storage & Store (`src/data/storage.ts`, `src/stores/useFavoritesStore.ts`), 3. Local Persistence, Settings, Progress & Localization, isPlainRecord(), readStorage(), STORAGE_KEYS, writeStorage(), FORBIDDEN_TOPIC_KEYS (+24 more)

### Community 45 - "StudyView.spec.ts"
Cohesion: 0.25
Nodes (4): createAppRouter(), mountStudyView(), SAMPLE_REGISTRY, SAMPLE_TOPIC

### Community 46 - "ADDED Requirements"
Cohesion: 0.10
Nodes (19): ADDED Requirements, Favorites Persistence Specification, Purpose, Requirement: Dual-Face Card Favorite Toggle Button, Requirement: Ephemeral Favorites Study Session with Snapshot Stability, Requirement: Reserve Favorites Topic ID in Data Validation, Requirement: Selective Multi-Topic Cold Load for Favorites, Requirement: Versioned Favorites Persistence and Sanitization (+11 more)

### Community 47 - "Requirement: Card Navigation and Translation-Flash Prevention"
Cohesion: 0.11
Nodes (17): ADDED Requirements, Flashcard Study Delta Specification, MODIFIED Requirements, Requirement: Accessibility and Responsive Study Experience, Requirement: Card Navigation and Translation-Flash Prevention, Requirement: Quick Study Direction Toggle, Requirement: Scaled Design Tokens, Desktop Card Sizing, and Flip Hint Copy, Scenario: Dedicated localized flip hint copy (+9 more)

### Community 48 - "vue"
Cohesion: 0.10
Nodes (15): vue, vue-router, applyDocumentTheme(), resolveAppliedTheme(), settingsStore, systemPrefersDark, emit, settingsStore (+7 more)

### Community 49 - "Requirement: Versioned localStorage persistence for settings and progress"
Cohesion: 0.17
Nodes (11): MODIFIED Requirements, Requirement: Configure study language pair, UI language, and theme, Requirement: Versioned localStorage persistence for settings and progress, Scenario: First-load default UI language is English, Scenario: Persist and restore sequential topic progress, Scenario: Persist and restore settings across reloads, Scenario: Select color theme, Scenario: Select study language pair (+3 more)

### Community 50 - "ADDED Requirements"
Cohesion: 0.18
Nodes (10): ADDED Requirements, MODIFIED Requirements, Requirement: Always-visible virtual Favorites card in catalog grid, Requirement: Display topic cards and resume indicators, Requirement: Expanded desktop catalog container and 4-column grid, Scenario: Catalog layout on wide desktop viewport, Scenario: Topic with no saved progress, Scenario: Topic with saved sequential progress (+2 more)

### Community 51 - "02 — UX Tokens, Layout Hierarchy & Mobile Swipes"
Cohesion: 0.14
Nodes (15): 02 — UX Tokens, Layout Hierarchy & Mobile Swipes, 1. Design Token & WCAG Contrast Audit (`src/styles/tokens.css`, `src/styles/base.css`, `DESIGN.md`), 2. Current vs. Target Component Diff Table, 3. `FlashcardItem.vue` Existing Mechanics to Preserve, 4. Pointer Events Swipe Design (`FlashcardItem.vue` & `StudyView.vue`), 5. Overflow & Test Impact Inventory, 6. Open Questions, CSS & Child-Element Guardrails (+7 more)

### Community 52 - "Design: Favorites and UX Improvements"
Cohesion: 0.22
Nodes (8): Context, Design: Favorites and UX Improvements, Goals, Goals / Non-Goals, Migration / Rollback, Non-Goals, Risks / Trade-offs, Visual References (Stitch Mockups)

### Community 53 - "Tasks: Add Favorites and UX Improvements"
Cohesion: 0.22
Nodes (8): 1. Design Tokens & Base CSS, 2. Default UI Language (`'uk'` -> `'en'`) & Settings Simplification, 3. Favorites Store, Types, i18n & Data Validation, 4. Multi-Topic Cold Load & Virtual Favorites Route, 5. Study Controls, Chrome Contrast, FlashcardItem Star & Swipes, 6. E2E Tests & Full Verification, Tasks: Add Favorites and UX Improvements, Workflow follow-up

### Community 54 - "Implementation Tasks: `build-flashcards-app`"
Cohesion: 0.17
Nodes (14): Component Responsibilities Matrix, 1. Project Scaffolding & Test Environment Setup, 4. Study Session Engine, 5. App Shell, Routing, Shared States & Design System, 6. Topics Catalog Screen, 7. Flashcards Study Screen, 8. Settings Modal, 9. End-to-End Integration, Accessibility & GitHub Pages CI/CD (+6 more)

### Community 55 - "DirectionToggle.vue"
Cohesion: 0.29
Nodes (6): emit, props, settingsStore, sourceLabel, { t }, targetLabel

### Community 56 - "Decisions"
Cohesion: 0.29
Nodes (7): 2. Virtual Favorites Topic & Reserved ID (`TopicsView.vue`, `scripts/validate-data.mjs`), 3. Cold-Load Multi-Topic Fetching & Avoiding `topicRequestGen` Cancellation, 4. Session Snapshot & Avoiding `useStudySession` Reset Watcher, 5. Dual-Face Star Button & Event Isolation (`FlashcardItem.vue`), 6. Design Tokens, Layout & Copy, 8. Settings Modal & Default UI Language (`SettingsModal.vue`, `useSettingsStore.ts`, `messages.ts`), Decisions

### Community 57 - "Proposal: Add Favorites and UX Improvements"
Cohesion: 0.22
Nodes (9): Capabilities, Impact, Modified Capabilities, New Capabilities, Proposal: Add Favorites and UX Improvements, What Changes, Why, isSupportedUiLang() (+1 more)

### Community 58 - "LoadingState.vue"
Cohesion: 0.40
Nodes (4): displayMessage, props, settings, { t }

### Community 60 - "Decisions"
Cohesion: 0.29
Nodes (7): D1: Frontend Stack — Vue 3 (Composition API) + Vite + TypeScript + Vanilla CSS, D2: Routing — Vue Router Hash Mode (`createWebHashHistory`), D5: State Management & Versioned `localStorage` Persistence, D6: Flashcard 3D Flip, Reduced Motion & Zero Translation Flash, D7: Testing Strategy & Visual Verification Gate, D8: GitHub Pages CI/CD Pipeline & Caching, Decisions

## Knowledge Gaps
- **2 isolated node(s):** `English artifact language rule`, `OpenSpec spec-driven schema`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 598 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useStudySession()` connect `useStudySession` to `3. Technology Stack Comparison`, `models.ts`, `02 — UX Tokens, Layout Hierarchy & Mobile Swipes`, `TopicsView.vue`, `vue`, `02 — UX Tokens, Layout Hierarchy & Mobile Swipes`, `StudyView.vue`, `Implementation Tasks: `build-flashcards-app``, `useSettingsStore.ts`, `Decisions`, `Decisions`?**
  _High betweenness centrality (0.089) - this node is a cross-community bridge._
- **Are the 18 inferred relationships involving `useStudySession()` (e.g. with `Bug Trap 2: `useStudySession` Reset Watcher (`src/composables/useStudySession.ts:231-241`)` and `Empty State & Progress Store`) actually correct?**
  _`useStudySession()` has 18 INFERRED edges - model-reasoned connections that need verification._
- **What connects `English artifact language rule`, `OpenSpec spec-driven schema` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `3. Technology Stack Comparison` be split into smaller, more focused modules?**
  _Cohesion score 0.047619047619047616 - nodes in this community are weakly interconnected._
- **Why does `useI18n()` connect `Proposal: Add Favorites and UX Improvements` to `StudyView.vue`, `useSettingsStore.ts`, `t`, `EmptyState.vue`, `SessionComplete.vue`, `TopicCard.vue`, `SettingsModal.vue`, `FlashcardItem.vue`, `messages.ts`, `StudyControls.vue`, `ProgressBar.vue`, `02 — UX Tokens, Layout Hierarchy & Mobile Swipes`, `TopicsView.vue`, `vue`, `Requirement: Versioned localStorage persistence for settings and progress`, `Tasks: Add Favorites and UX Improvements`, `DirectionToggle.vue`, `Decisions`, `LoadingState.vue`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `useI18n()` (e.g. with `Edge Cases` and `Key Traps & Critical Findings`) actually correct?**
  _`useI18n()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `6.2 Edge-Case and Error Workflows` be split into smaller, more focused modules?**
  _Cohesion score 0.07142857142857142 - nodes in this community are weakly interconnected._