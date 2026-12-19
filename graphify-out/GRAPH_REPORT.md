# Graph Report - Flashcards-on-Git-Hub-Pages  (2026-12-19)

## Corpus Check
- 17 files · ~28,745 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 5)

## Summary
- 293 nodes · 284 edges · 18 communities
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `54ba7332`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Flashcards Project Overview
- 3. Technology Stack Comparison
- 5.3 Flashcards Study Page (`StudyView`, Route `#/topics/:topicId`)
- 10. Design Concept & UX Decisions
- flashcards-app/README.md
- 13.1 Functional Requirements (FR)
- 7. JSON Data Structures
- 6.2 Edge-Case and Error Workflows
- 12.2 Concrete Mitigation Strategies
- 9. State & Settings Model
- 11. GitHub Pages Deployment Architecture
- ADDED Requirements
- ADDED Requirements
- ADDED Requirements
- ADDED Requirements
- Decisions
- Implementation Tasks: `build-flashcards-app`
- Proposal

## God Nodes (most connected - your core abstractions)
1. `Implementation Tasks: `build-flashcards-app`` - 12 edges
2. `Decisions` - 9 edges
3. `ADDED Requirements` - 9 edges
4. `10. Design Concept & UX Decisions` - 9 edges
5. `12.2 Concrete Mitigation Strategies` - 9 edges
6. `3. Technology Stack Comparison` - 8 edges
7. `11. GitHub Pages Deployment Architecture` - 8 edges
8. `6.2 Edge-Case and Error Workflows` - 8 edges
9. `ADDED Requirements` - 7 edges
10. `ADDED Requirements` - 7 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Communities (18 total, 0 thin omitted)

### Community 0 - "Flashcards Project Overview"
Cohesion: 0.29
Nodes (5): English artifact language rule, OpenSpec spec-driven schema, Flashcards on GitHub Pages, Planned Stack, Project Tooling

### Community 1 - "3. Technology Stack Comparison"
Cohesion: 0.10
Nodes (19): 14. Component Inventory & Responsibilities, 1. Application Concept & Purpose, 2. Recommended Architecture & Rationale, 3.1 Frontend Framework, 3.2 Build Tool, 3.3 Styling Approach, 3.4 Routing, 3.5 State Management (+11 more)

### Community 2 - "5.3 Flashcards Study Page (`StudyView`, Route `#/topics/:topicId`)"
Cohesion: 0.12
Nodes (16): 5.1 Global Chrome: `AppShell` and `AppHeader`, 5.2 Topics Page (`TopicsView`, Route `#/`), 5.3 Flashcards Study Page (`StudyView`, Route `#/topics/:topicId`), 5.4 Settings (`SettingsModal`), 5. Detailed Page & Component Descriptions, Card Flip and Reset Behavior (Preventing Translation Flash), Content and `TopicCard` Anatomy, Controls Included (+8 more)

### Community 3 - "10. Design Concept & UX Decisions"
Cohesion: 0.08
Nodes (24): 10.1 Visual Style & Aesthetic Direction, 10.2 Color Palette, Tokens & Iconography, 10.3 Typography & Scale, 10.4 Flashcard Styling, 3D Flip Animation & Transition Safety, 10.5 Page Layout & Composition (Plain ASCII Wireframes), 10.6 Responsive Behavior & Breakpoints, 10.7 Accessibility (WCAG 2.1 AA), 10.8 Visual Verification Gate (Post-Implementation) (+16 more)

### Community 4 - "flashcards-app/README.md"
Cohesion: 0.14
Nodes (11): Design System, Visual Concept, and UX Decisions, Candidate Free / Stable Options (Future Reference), Future Data Storage Outlook, GitHub Pages Deployment and Operations, Migration Readiness Summary, Confirmed Decisions Summary, Document Index, Executive Summary (+3 more)

### Community 5 - "13.1 Functional Requirements (FR)"
Cohesion: 0.10
Nodes (19): 13.1 Functional Requirements (FR), 13.2 Non-Functional Requirements (NFR), 15.1 Confirmed Decisions (Locked from Discovery), 15.2 Explicit Assumptions, 15.3 Remaining Open Questions for Refinement, Accessibility, Group A: Topics (`TopicsView`, Route `#/`), Group B: Flashcards Study (`StudyView`, Route `#/topics/:topicId`) (+11 more)

### Community 6 - "7. JSON Data Structures"
Cohesion: 0.17
Nodes (12): 7.1 Data Modeling Principles, 7.2 `public/data/topics.json` - Registry Schema & Example, 7.3 Topic Word File (`public/data/topics/<topic-id>.json`) - Schema & Example, 7.4 TypeScript Interface Blueprint (Documentation Reference), 7.5 Runtime JSON Validation Strategy, 7. JSON Data Structures, Complete Example (`public/data/topics/everyday-objects.json`), Complete Example (`public/data/topics.json`) (+4 more)

### Community 7 - "6.2 Edge-Case and Error Workflows"
Cohesion: 0.17
Nodes (11): 6.1 Primary Happy Path (11 Steps), 6.2 Edge-Case and Error Workflows, 6. Complete User Workflows, A. Missing / 404 Topic JSON or Deep-Link to Unknown ID (`#/topics/unknown-id`), B. Malformed JSON or Schema Validation Failure, C. Empty Topic (`words: []`), D. Missing Translation for Selected Language, E. Mid-Session Direction Change (`DirectionToggle` or `SettingsModal`) (+3 more)

### Community 8 - "12.2 Concrete Mitigation Strategies"
Cohesion: 0.17
Nodes (12): 12.1 Risk Assessment Matrix, 12.2 Concrete Mitigation Strategies, 12.3 Resilient Data & Storage Flow (ASCII), `R-01`: GitHub Pages Base Path Misconfiguration, `R-02`: Broken or Malformed JSON Contributed by Hand, `R-03`: `topics.json` Out of Sync with Topic Files or `wordCount`, `R-04`: `localStorage` Unavailability, Quota Exhaustion, or Corruption, `R-05`: Translation Flash During Card Transition (+4 more)

### Community 9 - "9. State & Settings Model"
Cohesion: 0.11
Nodes (18): 02 - Data Model, Registry Mechanism & State Management, 8.1 Why GitHub Pages Requires a Centralized Manifest, 8.2 Data Loading Lifecycle, 8.3 Zero-Code Contributor Guides, 8.4 Handling `wordCount` Discrepancies, 8. `topics.json` Registry Mechanism, 9.1 Separation of Concerns (Three State Layers), 9.2 Per-Session Shuffle Mechanics (+10 more)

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

### Community 15 - "Decisions"
Cohesion: 0.12
Nodes (15): Context, Current State & Constraints, D1: Frontend Stack — Vue 3 (Composition API) + Vite + TypeScript + Vanilla CSS, D2: Routing — Vue Router Hash Mode (`createWebHashHistory`), D3: Layered SPA Architecture & Directory Layout, D4: Static JSON Repository & Runtime Validation, D5: State Management & Versioned `localStorage` Persistence, D6: Flashcard 3D Flip, Reduced Motion & Zero Translation Flash (+7 more)

### Community 16 - "Implementation Tasks: `build-flashcards-app`"
Cohesion: 0.15
Nodes (12): 1. Project Scaffolding & Test Environment Setup, 2. Domain Types, Runtime JSON Validation & Data Repository, 3. Local Persistence, Settings, Progress & Localization, 4. Study Session Engine, 5. App Shell, Routing, Shared States & Design System, 6. Topics Catalog Screen, 7. Flashcards Study Screen, 8. Settings Modal (+4 more)

### Community 17 - "Proposal"
Cohesion: 0.25
Nodes (7): Capabilities, Impact, Modified Capabilities, New Capabilities, Proposal, What Changes, Why

## Knowledge Gaps
- **2 isolated node(s):** `English artifact language rule`, `OpenSpec spec-driven schema`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 203 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Requirements, Risks & Open Questions` connect `13.1 Functional Requirements (FR)` to `12.2 Concrete Mitigation Strategies`?**
  _High betweenness centrality (0.097) - this node is a cross-community bridge._
- **What connects `English artifact language rule`, `OpenSpec spec-driven schema` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `3. Technology Stack Comparison` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Why does `02 - Data Model, Registry Mechanism & State Management` connect `9. State & Settings Model` to `7. JSON Data Structures`?**
  _High betweenness centrality (0.095) - this node is a cross-community bridge._
- **Should `5.3 Flashcards Study Page (`StudyView`, Route `#/topics/:topicId`)` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `Pages, Components, and User Workflows` connect `6.2 Edge-Case and Error Workflows` to `5.3 Flashcards Study Page (`StudyView`, Route `#/topics/:topicId`)`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **Should `10. Design Concept & UX Decisions` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._