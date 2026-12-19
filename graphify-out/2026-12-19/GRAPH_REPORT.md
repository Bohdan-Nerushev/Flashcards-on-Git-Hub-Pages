# Graph Report - Flashcards-on-Git-Hub-Pages  (2026-12-19)

## Corpus Check
- 81 files · ~52,398 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 5)

## Summary
- 748 nodes · 1266 edges · 42 communities (40 shown, 2 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 66 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `13730971`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Flashcards Project Overview
- Architecture and Technology Stack
- 5.3 Flashcards Study Page (`StudyView`, Route `#/topics/:topicId`)
- 10. Design Concept & UX Decisions
- Flashcards Web Application -- Exploration Documentation
- 13.1 Functional Requirements (FR)
- models.ts
- 6.2 Edge-Case and Error Workflows
- package.json
- 9. State & Settings Model
- 11. GitHub Pages Deployment Architecture
- ADDED Requirements
- ADDED Requirements
- ADDED Requirements
- ADDED Requirements
- Design
- useStudySession
- Proposal
- validate-data.mjs
- deploy
- SettingsModal.vue
- StudyView.vue
- messages.ts
- t
- compilerOptions
- useProgressStore.ts
- StudyView.spec.ts
- vue
- useSettingsStore.ts
- TopicCard.vue
- useI18n
- TopicsView.vue
- AppShell.spec.ts
- 3. Technology Stack Comparison
- flashcards-app/README.md
- DirectionToggle.vue
- ProgressBar.vue
- StudyControls.vue
- Future Data Storage Outlook
- 5.4 Settings (`SettingsModal`)
- validate-data.d.mts

## God Nodes (most connected - your core abstractions)
1. `useSettingsStore` - 32 edges
2. `vue` - 29 edges
3. `useStudySession()` - 23 edges
4. `vitest` - 22 edges
5. `t()` - 20 edges
6. `useI18n()` - 18 edges
7. `compilerOptions` - 16 edges
8. `TopicData` - 13 edges
9. `2. Domain Types, Runtime JSON Validation & Data Repository` - 13 edges
10. `useProgressStore` - 12 edges

## Surprising Connections (you probably didn't know these)
- `3.5 State Management` --references--> `useStudySession()`  [INFERRED]
  docs/exploration/flashcards-app/01-architecture-and-stack.md → src/composables/useStudySession.ts
- `State Inventory & Ownership` --references--> `useStudySession()`  [INFERRED]
  docs/exploration/flashcards-app/02-data-model-and-state.md → src/composables/useStudySession.ts
- `D5: State Management & Versioned `localStorage` Persistence` --references--> `useStudySession()`  [INFERRED]
  openspec/changes/build-flashcards-app/design.md → src/composables/useStudySession.ts
- `D7: Testing Strategy & Visual Verification Gate` --references--> `useStudySession()`  [INFERRED]
  openspec/changes/build-flashcards-app/design.md → src/composables/useStudySession.ts
- `3. Local Persistence, Settings, Progress & Localization` --references--> `useI18n()`  [INFERRED]
  openspec/changes/build-flashcards-app/tasks.md → src/i18n/messages.ts

## Import Cycles
- None detected.

## Communities (42 total, 2 thin omitted)

### Community 0 - "Flashcards Project Overview"
Cohesion: 0.29
Nodes (5): English artifact language rule, OpenSpec spec-driven schema, Flashcards on GitHub Pages, Planned Stack, Project Tooling

### Community 1 - "Architecture and Technology Stack"
Cohesion: 0.25
Nodes (7): 1. Application Concept & Purpose, 2. Recommended Architecture & Rationale, 4. Proposed Directory & File Structure, Architecture and Technology Stack, Core Purpose, Key Structural Decisions, Layered SPA Architecture

### Community 2 - "5.3 Flashcards Study Page (`StudyView`, Route `#/topics/:topicId`)"
Cohesion: 0.17
Nodes (12): 5.1 Global Chrome: `AppShell` and `AppHeader`, 5.2 Topics Page (`TopicsView`, Route `#/`), 5.3 Flashcards Study Page (`StudyView`, Route `#/topics/:topicId`), 5. Detailed Page & Component Descriptions, Card Flip and Reset Behavior (Preventing Translation Flash), Content and `TopicCard` Anatomy, Interactive `FlashcardItem`, Page States (+4 more)

### Community 3 - "10. Design Concept & UX Decisions"
Cohesion: 0.08
Nodes (24): 10.1 Visual Style & Aesthetic Direction, 10.2 Color Palette, Tokens & Iconography, 10.3 Typography & Scale, 10.4 Flashcard Styling, 3D Flip Animation & Transition Safety, 10.5 Page Layout & Composition (Plain ASCII Wireframes), 10.6 Responsive Behavior & Breakpoints, 10.7 Accessibility (WCAG 2.1 AA), 10.8 Visual Verification Gate (Post-Implementation) (+16 more)

### Community 4 - "Flashcards Web Application -- Exploration Documentation"
Cohesion: 0.33
Nodes (6): Confirmed Decisions Summary, Document Index, Executive Summary, Exploration Coverage Matrix (Deliverables 1-15), Flashcards Web Application -- Exploration Documentation, Next Steps for OpenSpec

### Community 5 - "13.1 Functional Requirements (FR)"
Cohesion: 0.06
Nodes (31): 12.1 Risk Assessment Matrix, 12.2 Concrete Mitigation Strategies, 12.3 Resilient Data & Storage Flow (ASCII), 13.1 Functional Requirements (FR), 13.2 Non-Functional Requirements (NFR), 15.1 Confirmed Decisions (Locked from Discovery), 15.2 Explicit Assumptions, 15.3 Remaining Open Questions for Refinement (+23 more)

### Community 6 - "models.ts"
Cohesion: 0.08
Nodes (50): Architectural Rationale & Engineering Principles, 8.2 Data Loading Lifecycle, D3: Layered SPA Architecture & Directory Layout, D4: Static JSON Repository & Runtime Validation, 2. Domain Types, Runtime JSON Validation & Data Repository, buildDataUrl(), clearRepositoryCache(), fetchJson() (+42 more)

### Community 7 - "6.2 Edge-Case and Error Workflows"
Cohesion: 0.25
Nodes (8): 6.2 Edge-Case and Error Workflows, A. Missing / 404 Topic JSON or Deep-Link to Unknown ID (`#/topics/unknown-id`), B. Malformed JSON or Schema Validation Failure, C. Empty Topic (`words: []`), D. Missing Translation for Selected Language, E. Mid-Session Direction Change (`DirectionToggle` or `SettingsModal`), F. Toggling Shuffle Mid-Session, G. Saved Progress Out of Bounds (Topic Edited / Shortened)

### Community 8 - "package.json"
Cohesion: 0.06
Nodes (39): devDependencies, eslint@^10.17.0, eslint-plugin-vue@^10.13.0, globals@^17.15.0, jsdom@^31.3.0, @playwright/test@^1.66.1, @types/node@^22.13.10, typescript@^5.7.3 (+31 more)

### Community 9 - "9. State & Settings Model"
Cohesion: 0.07
Nodes (27): 02 - Data Model, Registry Mechanism & State Management, 7.1 Data Modeling Principles, 7.2 `public/data/topics.json` - Registry Schema & Example, 7.3 Topic Word File (`public/data/topics/<topic-id>.json`) - Schema & Example, 7.4 TypeScript Interface Blueprint (Documentation Reference), 7.5 Runtime JSON Validation Strategy, 7. JSON Data Structures, 8.1 Why GitHub Pages Requires a Centralized Manifest (+19 more)

### Community 10 - "11. GitHub Pages Deployment Architecture"
Cohesion: 0.20
Nodes (10): 11.1 Static Hosting Constraints, 11.2 Vite `base` Path Handling, 11.3 Runtime JSON Fetches via `import.meta.env.BASE_URL`, 11.4 Hash Mode SPA Routing Rationale, 11.5 GitHub Actions CI/CD Workflow Design, 11.6 Caching Considerations for JSON Updates, 11.7 Local Preview Testing, 11. GitHub Pages Deployment Architecture (+2 more)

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

### Community 15 - "Design"
Cohesion: 0.29
Nodes (6): Context, Current State & Constraints, Design, Goals / Non-Goals, Migration Plan, Risks / Trade-offs

### Community 16 - "useStudySession"
Cohesion: 0.06
Nodes (43): 14. Component Inventory & Responsibilities, Component Hierarchy Overview, Component Responsibilities Matrix, 9.1 Separation of Concerns (Three State Layers), State Inventory & Ownership, D1: Frontend Stack — Vue 3 (Composition API) + Vite + TypeScript + Vanilla CSS, D2: Routing — Vue Router Hash Mode (`createWebHashHistory`), D5: State Management & Versioned `localStorage` Persistence (+35 more)

### Community 17 - "Proposal"
Cohesion: 0.25
Nodes (7): Capabilities, Impact, Modified Capabilities, New Capabilities, Proposal, What Changes, Why

### Community 18 - "validate-data.mjs"
Cohesion: 0.08
Nodes (23): assertLocalizedTextMap(), isNonEmptyString(), isNonNegativeInteger(), isRecord(), OPTIONAL_TRANSLATION_FIELDS, readJsonFile(), validateDataDirectory(), validateLanguageMeta() (+15 more)

### Community 19 - "deploy"
Cohesion: 0.06
Nodes (37): cancel-in-progress, group, concurrency, environment, if, needs, permissions, runs-on (+29 more)

### Community 20 - "SettingsModal.vue"
Cohesion: 0.10
Nodes (20): emit, handleOpenSettings(), headerRef, isSettingsOpen, attachModalEffects(), availableLanguages, DEFAULT_LANGUAGES, detachModalEffects() (+12 more)

### Community 21 - "StudyView.vue"
Cohesion: 0.10
Nodes (17): currentTopic, handleKeydown(), isDialogOpen(), isEmpty, isError, isLoading, isReady, matchesSelector() (+9 more)

### Community 22 - "messages.ts"
Cohesion: 0.19
Nodes (14): vitest, @vue/test-utils, de, en, I18nInstance, InterpolationParams, MessageKey, Messages (+6 more)

### Community 23 - "t"
Cohesion: 0.14
Nodes (17): displayBackLabel, displayMessage, displayRetryLabel, displayTitle, emit, hasBackAction, props, settings (+9 more)

### Community 24 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, baseUrl, esModuleInterop, isolatedModules, jsx, lib, module, moduleResolution (+9 more)

### Community 25 - "useProgressStore.ts"
Cohesion: 0.26
Nodes (13): 3. Local Persistence, Settings, Progress & Localization, ParseResult, readStorage(), safeGetItem(), safeParseJson(), safeSetItem(), STORAGE_KEYS, writeStorage() (+5 more)

### Community 26 - "StudyView.spec.ts"
Cohesion: 0.15
Nodes (8): app, createAppRouter(), router, routes, SAMPLE_WORDS, setup(), mountStudyView(), SAMPLE_TOPIC

### Community 27 - "vue"
Cohesion: 0.14
Nodes (13): dependencies, pinia@^3.0.1, vue@^3.5.13, vue-router@^4.5.0, pinia, vue, vue-router, completedSummary (+5 more)

### Community 28 - "useSettingsStore.ts"
Cohesion: 0.20
Nodes (12): applyDocumentTheme(), resolveAppliedTheme(), settingsStore, systemPrefersDark, DEFAULT_SETTINGS, isSupportedLang(), isSupportedTheme(), sanitizeSettings() (+4 more)

### Community 29 - "TopicCard.vue"
Cohesion: 0.18
Nodes (13): actionLabel, cardCountLabel, description, emit, handleSelect(), hasResume, props, settings (+5 more)

### Community 30 - "useI18n"
Cohesion: 0.15
Nodes (11): displayMessage, emit, props, settings, { t }, displayMessage, props, settings (+3 more)

### Community 31 - "TopicsView.vue"
Cohesion: 0.15
Nodes (10): defaultLang, hasError, isEmpty, isLoading, progressStore, router, settingsStore, { t } (+2 more)

### Community 32 - "AppShell.spec.ts"
Cohesion: 0.22
Nodes (5): emit, settingsButtonRef, settingsStore, { t }, MockMediaQueryList

### Community 33 - "3. Technology Stack Comparison"
Cohesion: 0.25
Nodes (8): 3.1 Frontend Framework, 3.2 Build Tool, 3.3 Styling Approach, 3.4 Routing, 3.5 State Management, 3.6 Testing Strategy, 3. Technology Stack Comparison, Confirmed Stack Summary

### Community 34 - "flashcards-app/README.md"
Cohesion: 0.29
Nodes (4): 6.1 Primary Happy Path (11 Steps), 6. Complete User Workflows, Pages, Components, and User Workflows, Design System, Visual Concept, and UX Decisions

### Community 35 - "DirectionToggle.vue"
Cohesion: 0.29
Nodes (6): emit, props, settingsStore, sourceLabel, { t }, targetLabel

### Community 36 - "ProgressBar.vue"
Cohesion: 0.29
Nodes (6): clampedCurrent, percentage, progressLabel, props, settingsStore, { t }

### Community 37 - "StudyControls.vue"
Cohesion: 0.29
Nodes (6): emit, nextLabel, props, settingsStore, shuffleLabel, { t }

### Community 38 - "Future Data Storage Outlook"
Cohesion: 0.40
Nodes (4): Candidate Free / Stable Options (Future Reference), Future Data Storage Outlook, GitHub Pages Deployment and Operations, Migration Readiness Summary

### Community 39 - "5.4 Settings (`SettingsModal`)"
Cohesion: 0.50
Nodes (4): 5.4 Settings (`SettingsModal`), Controls Included, Interaction and Closing Behavior, Why a Modal / Slide-over Panel Beats a Separate Route

## Knowledge Gaps
- **2 isolated node(s):** `English artifact language rule`, `OpenSpec spec-driven schema`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 400 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useStudySession()` connect `useStudySession` to `3. Technology Stack Comparison`, `StudyView.vue`, `useProgressStore.ts`, `StudyView.spec.ts`, `useSettingsStore.ts`?**
  _High betweenness centrality (0.134) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `useStudySession()` (e.g. with `3.5 State Management` and `Component Responsibilities Matrix`) actually correct?**
  _`useStudySession()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **What connects `English artifact language rule`, `OpenSpec spec-driven schema` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `10. Design Concept & UX Decisions` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._
- **Why does `Architecture and Technology Stack` connect `Architecture and Technology Stack` to `useStudySession`, `3. Technology Stack Comparison`?**
  _High betweenness centrality (0.133) - this node is a cross-community bridge._
- **Should `13.1 Functional Requirements (FR)` be split into smaller, more focused modules?**
  _Cohesion score 0.0625 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `messages.ts` to `AppShell.spec.ts`, `models.ts`, `package.json`, `useStudySession`, `validate-data.mjs`, `useProgressStore.ts`, `StudyView.spec.ts`, `vue`, `useSettingsStore.ts`?**
  _High betweenness centrality (0.087) - this node is a cross-community bridge._