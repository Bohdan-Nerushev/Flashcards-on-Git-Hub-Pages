# Graph Report - Flashcards-on-Git-Hub-Pages  (2026-12-22)

## Corpus Check
- 84 files · ~57,159 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 5)

## Summary
- 793 nodes · 1309 edges · 43 communities (40 shown, 3 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 67 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `772d51b8`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- openspec/config.yaml
- 10. Design Concept & UX Decisions
- 6.2 Edge-Case and Error Workflows
- Architecture and Technology Stack
- useStudySession
- 13.1 Functional Requirements (FR)
- models.ts
- TopicsView.vue
- package.json
- 9. State & Settings Model
- FlashcardItem.vue
- ADDED Requirements
- ADDED Requirements
- ADDED Requirements
- ADDED Requirements
- deploy-pages.yml
- useSettingsStore.ts
- Proposal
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
- StudyView.spec.ts
- SettingsModal.vue
- useStudySession.ts
- flashcards.spec.ts
- useI18n
- Implementation Tasks: `build-flashcards-app`
- ProgressBar.vue
- StudyControls.vue
- 3. Technology Stack Comparison
- Design
- validate-data.d.mts
- Decisions

## God Nodes (most connected - your core abstractions)
1. `useSettingsStore` - 34 edges
2. `vue` - 27 edges
3. `useStudySession()` - 24 edges
4. `vitest` - 21 edges
5. `t()` - 20 edges
6. `useI18n()` - 18 edges
7. `compilerOptions` - 16 edges
8. `TopicsRegistry` - 14 edges
9. `useTopicsStore` - 14 edges
10. `TopicData` - 13 edges

## Surprising Connections (you probably didn't know these)
- `3.5 State Management` --references--> `useStudySession()`  [INFERRED]
  docs/exploration/flashcards-app/01-architecture-and-stack.md → src/composables/useStudySession.ts
- `D5: State Management & Versioned `localStorage` Persistence` --references--> `useStudySession()`  [INFERRED]
  openspec/changes/build-flashcards-app/design.md → src/composables/useStudySession.ts
- `D7: Testing Strategy & Visual Verification Gate` --references--> `useStudySession()`  [INFERRED]
  openspec/changes/build-flashcards-app/design.md → src/composables/useStudySession.ts
- `3. Local Persistence, Settings, Progress & Localization` --references--> `useI18n()`  [INFERRED]
  openspec/changes/build-flashcards-app/tasks.md → src/i18n/messages.ts
- `3. Local Persistence, Settings, Progress & Localization` --references--> `resolveLocalizedText()`  [INFERRED]
  openspec/changes/build-flashcards-app/tasks.md → src/i18n/messages.ts

## Import Cycles
- None detected.

## Communities (43 total, 3 thin omitted)

### Community 1 - "10. Design Concept & UX Decisions"
Cohesion: 0.04
Nodes (45): 10.1 Visual Style & Aesthetic Direction, 10.2 Color Palette, Tokens & Iconography, 10.3 Typography & Scale, 10.4 Flashcard Styling, 3D Flip Animation & Transition Safety, 10.5 Page Layout & Composition (Plain ASCII Wireframes), 10.6 Responsive Behavior & Breakpoints, 10.7 Accessibility (WCAG 2.1 AA), 10.8 Visual Verification Gate (Post-Implementation) (+37 more)

### Community 2 - "6.2 Edge-Case and Error Workflows"
Cohesion: 0.07
Nodes (27): 5.1 Global Chrome: `AppShell` and `AppHeader`, 5.2 Topics Page (`TopicsView`, Route `#/`), 5.3 Flashcards Study Page (`StudyView`, Route `#/topics/:topicId`), 5.4 Settings (`SettingsModal`), 5. Detailed Page & Component Descriptions, 6.1 Primary Happy Path (11 Steps), 6.2 Edge-Case and Error Workflows, 6. Complete User Workflows (+19 more)

### Community 3 - "Architecture and Technology Stack"
Cohesion: 0.20
Nodes (9): 14. Component Inventory & Responsibilities, 1. Application Concept & Purpose, 2. Recommended Architecture & Rationale, 4. Proposed Directory & File Structure, Architecture and Technology Stack, Component Hierarchy Overview, Core Purpose, Key Structural Decisions (+1 more)

### Community 4 - "useStudySession"
Cohesion: 0.29
Nodes (15): Component Responsibilities Matrix, 9.1 Separation of Concerns (Three State Layers), State Inventory & Ownership, 4. Study Session Engine, 7. Flashcards Study Screen, resolveFace(), useStudySession(), flip() (+7 more)

### Community 5 - "13.1 Functional Requirements (FR)"
Cohesion: 0.06
Nodes (31): 12.1 Risk Assessment Matrix, 12.2 Concrete Mitigation Strategies, 12.3 Resilient Data & Storage Flow (ASCII), 13.1 Functional Requirements (FR), 13.2 Non-Functional Requirements (NFR), 15.1 Confirmed Decisions (Locked from Discovery), 15.2 Explicit Assumptions, 15.3 Remaining Open Questions for Refinement (+23 more)

### Community 6 - "models.ts"
Cohesion: 0.09
Nodes (48): Architectural Rationale & Engineering Principles, 8.2 Data Loading Lifecycle, D3: Layered SPA Architecture & Directory Layout, D4: Static JSON Repository & Runtime Validation, 2. Domain Types, Runtime JSON Validation & Data Repository, buildDataUrl(), clearRepositoryCache(), fetchJson() (+40 more)

### Community 7 - "TopicsView.vue"
Cohesion: 0.15
Nodes (10): defaultLang, hasError, isEmpty, isLoading, progressStore, router, settingsStore, { t } (+2 more)

### Community 8 - "package.json"
Cohesion: 0.05
Nodes (45): dependencies, pinia@^3.0.1, vue@^3.5.13, vue-router@^4.5.0, devDependencies, eslint@^10.17.0, eslint-plugin-vue@^10.13.0, globals@^17.15.0 (+37 more)

### Community 9 - "9. State & Settings Model"
Cohesion: 0.07
Nodes (27): 02 - Data Model, Registry Mechanism & State Management, 7.1 Data Modeling Principles, 7.2 `public/data/topics.json` - Registry Schema & Example, 7.3 Topic Word File (`public/data/topics/<topic-id>.json`) - Schema & Example, 7.4 TypeScript Interface Blueprint (Documentation Reference), 7.5 Runtime JSON Validation Strategy, 7. JSON Data Structures, 8.1 Why GitHub Pages Requires a Centralized Manifest (+19 more)

### Community 10 - "FlashcardItem.vue"
Cohesion: 0.28
Nodes (7): emit, faces, handleFlip(), handleKeydown(), props, settings, { t }

### Community 11 - "ADDED Requirements"
Cohesion: 0.07
Nodes (28): ADDED Requirements, Flashcard Study, Purpose, Requirement: Accessibility and Responsive Study Experience, Requirement: Card Flip Interaction and Motion Accessibility, Requirement: Card Navigation and Translation-Flash Prevention, Requirement: Flashcard Content Display and Optional Linguistic Metadata, Requirement: Per-Session Shuffle Mode (+20 more)

### Community 12 - "ADDED Requirements"
Cohesion: 0.08
Nodes (23): ADDED Requirements, Purpose, Requirement: Accessible settings modal overlay, Requirement: Clamp out-of-bounds persisted card index, Requirement: Configure study language pair, UI language, and theme, Requirement: Live application of settings without losing study context, Requirement: Safe degradation when browser storage is unavailable, full, or corrupt, Requirement: Versioned localStorage persistence for settings and progress (+15 more)

### Community 13 - "ADDED Requirements"
Cohesion: 0.10
Nodes (19): ADDED Requirements, Purpose, Requirement: Display topic cards and resume indicators, Requirement: Handle catalog loading, empty, and error states, Requirement: Load centralized topic registry, Requirement: Navigate to selected topic, Requirement: Reconcile manifest word count with loaded topic data, Requirement: Zero-code topic and language extensibility (+11 more)

### Community 14 - "ADDED Requirements"
Cohesion: 0.12
Nodes (16): ADDED Requirements, Purpose, Requirement: Automated CI/CD Quality Gate and GitHub Pages Deployment, Requirement: Hash Mode URL Routing, Requirement: Subpath Base URL Asset and Data Resolution, Requirement: Zero-Backend Static Runtime, Scenario: Application runs from static file hosting, Scenario: Browser Back and Forward navigation (+8 more)

### Community 15 - "deploy-pages.yml"
Cohesion: 0.05
Nodes (43): name, on, pull_request, push, workflow_dispatch, branches, branches, 1. Enable GitHub Actions as the Pages Source (+35 more)

### Community 16 - "useSettingsStore.ts"
Cohesion: 0.21
Nodes (16): 3. Local Persistence, Settings, Progress & Localization, readStorage(), STORAGE_KEYS, writeStorage(), clampIndex(), isValidTopicProgress(), sanitizeProgressMap(), useProgressStore (+8 more)

### Community 17 - "Proposal"
Cohesion: 0.25
Nodes (7): Capabilities, Impact, Modified Capabilities, New Capabilities, Proposal, What Changes, Why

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
Nodes (24): clearPendingAnimationFrames(), currentTopic, handleKeydown(), handleRetry(), hasModifierKey(), isDialogOpen(), isEmpty, isError (+16 more)

### Community 22 - "messages.ts"
Cohesion: 0.17
Nodes (16): vitest, @vue/test-utils, de, en, I18nInstance, InterpolationParams, MessageKey, Messages (+8 more)

### Community 23 - "t"
Cohesion: 0.15
Nodes (16): displayBackLabel, displayMessage, displayRetryLabel, displayTitle, emit, hasBackAction, props, settings (+8 more)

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
Cohesion: 0.15
Nodes (15): actionLabel, cardCountLabel, description, emit, handleSelect(), hasResume, props, resumeBadgeAriaLabel (+7 more)

### Community 30 - "StudyView.spec.ts"
Cohesion: 0.13
Nodes (10): pinia, vue, createAppRouter(), routes, MockMediaQueryList, SAMPLE_WORDS, setup(), mountStudyView() (+2 more)

### Community 31 - "SettingsModal.vue"
Cohesion: 0.07
Nodes (23): applyDocumentTheme(), resolveAppliedTheme(), settingsStore, systemPrefersDark, isSettingsOpen, attachModalEffects(), availableLanguages, DEFAULT_LANGUAGES (+15 more)

### Community 32 - "useStudySession.ts"
Cohesion: 0.15
Nodes (11): emit, props, settingsStore, sourceLabel, { t }, targetLabel, CardFaceDescriptor, fisherYatesShuffle() (+3 more)

### Community 33 - "flashcards.spec.ts"
Cohesion: 0.18
Nodes (6): attachNetworkAndErrorWatchers(), getContrastSample(), parseRgb(), relativeLuminance(), resolveOpaqueBg(), VIEWPORTS

### Community 34 - "useI18n"
Cohesion: 0.18
Nodes (9): displayMessage, props, settings, { t }, emit, settingsStore, { t }, isSupportedUiLang() (+1 more)

### Community 35 - "Implementation Tasks: `build-flashcards-app`"
Cohesion: 0.22
Nodes (8): 1. Project Scaffolding & Test Environment Setup, 5. App Shell, Routing, Shared States & Design System, 6. Topics Catalog Screen, 8. Settings Modal, 9. End-to-End Integration, Accessibility & GitHub Pages CI/CD, Implementation Tasks: `build-flashcards-app`, Swarm Parallelization & Dependency Graph, Workflow follow-up

### Community 36 - "ProgressBar.vue"
Cohesion: 0.29
Nodes (6): clampedCurrent, percentage, progressLabel, props, settingsStore, { t }

### Community 37 - "StudyControls.vue"
Cohesion: 0.29
Nodes (6): emit, nextLabel, props, settingsStore, shuffleLabel, { t }

### Community 38 - "3. Technology Stack Comparison"
Cohesion: 0.25
Nodes (8): 3.1 Frontend Framework, 3.2 Build Tool, 3.3 Styling Approach, 3.4 Routing, 3.5 State Management, 3.6 Testing Strategy, 3. Technology Stack Comparison, Confirmed Stack Summary

### Community 39 - "Design"
Cohesion: 0.29
Nodes (6): Context, Current State & Constraints, Design, Goals / Non-Goals, Migration Plan, Risks / Trade-offs

### Community 42 - "Decisions"
Cohesion: 0.29
Nodes (7): D1: Frontend Stack — Vue 3 (Composition API) + Vite + TypeScript + Vanilla CSS, D2: Routing — Vue Router Hash Mode (`createWebHashHistory`), D5: State Management & Versioned `localStorage` Persistence, D6: Flashcard 3D Flip, Reduced Motion & Zero Translation Flash, D7: Testing Strategy & Visual Verification Gate, D8: GitHub Pages CI/CD Pipeline & Caching, Decisions

## Knowledge Gaps
- **2 isolated node(s):** `English artifact language rule`, `OpenSpec spec-driven schema`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 434 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Architecture and Technology Stack` connect `Architecture and Technology Stack` to `3. Technology Stack Comparison`?**
  _High betweenness centrality (0.112) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `useStudySession()` (e.g. with `3.5 State Management` and `Component Responsibilities Matrix`) actually correct?**
  _`useStudySession()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **What connects `English artifact language rule`, `OpenSpec spec-driven schema` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `10. Design Concept & UX Decisions` be split into smaller, more focused modules?**
  _Cohesion score 0.041666666666666664 - nodes in this community are weakly interconnected._
- **Why does `useStudySession()` connect `useStudySession` to `useStudySession.ts`, `3. Technology Stack Comparison`, `Decisions`, `useSettingsStore.ts`, `StudyView.vue`, `StudyView.spec.ts`?**
  _High betweenness centrality (0.110) - this node is a cross-community bridge._
- **Should `6.2 Edge-Case and Error Workflows` be split into smaller, more focused modules?**
  _Cohesion score 0.07142857142857142 - nodes in this community are weakly interconnected._
- **Should `13.1 Functional Requirements (FR)` be split into smaller, more focused modules?**
  _Cohesion score 0.0625 - nodes in this community are weakly interconnected._