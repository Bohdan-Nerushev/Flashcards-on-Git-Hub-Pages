# Graph Report - Flashcards-on-Git-Hub-Pages  (2026-12-19)

## Corpus Check
- 9 files · ~18,044 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 5)

## Summary
- 163 nodes · 161 edges · 14 communities
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1b356c3f`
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
- 8. `topics.json` Registry Mechanism
- 13.2 Non-Functional Requirements (NFR)
- 10.5 Page Layout & Composition (Plain ASCII Wireframes)

## God Nodes (most connected - your core abstractions)
1. `12.2 Concrete Mitigation Strategies` - 9 edges
2. `3. Technology Stack Comparison` - 8 edges
3. `11. GitHub Pages Deployment Architecture` - 8 edges
4. `10. Design Concept & UX Decisions` - 8 edges
5. `6.2 Edge-Case and Error Workflows` - 8 edges
6. `13.2 Non-Functional Requirements (NFR)` - 7 edges
7. `5.3 Flashcards Study Page (`StudyView`, Route `#/topics/:topicId`)` - 7 edges
8. `Architecture and Technology Stack` - 6 edges
9. `7. JSON Data Structures` - 6 edges
10. `9. State & Settings Model` - 6 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Communities (14 total, 0 thin omitted)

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
Cohesion: 0.13
Nodes (15): 10.1 Visual Style & Aesthetic Direction, 10.2 Color Palette & CSS Custom Properties, 10.3 Typography & Scale, 10.4 Flashcard Styling, 3D Flip Animation & Transition Safety, 10.6 Responsive Behavior & Breakpoints, 10.7 Accessibility (WCAG 2.1 AA), 10. Design Concept & UX Decisions, 3D Flip Mechanics (+7 more)

### Community 4 - "flashcards-app/README.md"
Cohesion: 0.14
Nodes (11): Design System, Visual Concept, and UX Decisions, Candidate Free / Stable Options (Future Reference), Future Data Storage Outlook, GitHub Pages Deployment and Operations, Migration Readiness Summary, Confirmed Decisions Summary, Document Index, Executive Summary (+3 more)

### Community 5 - "13.1 Functional Requirements (FR)"
Cohesion: 0.15
Nodes (12): 13.1 Functional Requirements (FR), 15.1 Confirmed Decisions (Locked from Discovery), 15.2 Explicit Assumptions, 15.3 Remaining Open Questions for Refinement, Group A: Topics (`TopicsView`, Route `#/`), Group B: Flashcards Study (`StudyView`, Route `#/topics/:topicId`), Group C: Settings (`SettingsModal`), Group D: Data Loading & Error Handling (+4 more)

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
Cohesion: 0.20
Nodes (10): 9.1 Separation of Concerns (Three State Layers), 9.2 Per-Session Shuffle Mechanics, 9.3 `localStorage` Key Schema & Versioning, 9.4 Safe Storage Wrapper & Index Clamping, 9.5 Explicit Limitations of Client-Only Storage, 9. State & Settings Model, Key 1: `flashcards:v1:settings`, Key 2: `flashcards:v1:progress` (+2 more)

### Community 10 - "11. GitHub Pages Deployment Architecture"
Cohesion: 0.20
Nodes (10): 11.1 Static Hosting Constraints, 11.2 Vite `base` Path Handling, 11.3 Runtime JSON Fetches via `import.meta.env.BASE_URL`, 11.4 Hash Mode SPA Routing Rationale, 11.5 GitHub Actions CI/CD Workflow Design, 11.6 Caching Considerations for JSON Updates, 11.7 Local Preview Testing, 11. GitHub Pages Deployment Architecture (+2 more)

### Community 11 - "8. `topics.json` Registry Mechanism"
Cohesion: 0.22
Nodes (8): 02 - Data Model, Registry Mechanism & State Management, 8.1 Why GitHub Pages Requires a Centralized Manifest, 8.2 Data Loading Lifecycle, 8.3 Zero-Code Contributor Guides, 8.4 Handling `wordCount` Discrepancies, 8. `topics.json` Registry Mechanism, Guide A: Adding a New Topic (No Code Changes), Guide B: Adding a New Language (No Code Changes)

### Community 12 - "13.2 Non-Functional Requirements (NFR)"
Cohesion: 0.29
Nodes (7): 13.2 Non-Functional Requirements (NFR), Accessibility, Maintainability, Performance, Reliability, Responsiveness, Static-Hosting Compatibility

### Community 13 - "10.5 Page Layout & Composition (Plain ASCII Wireframes)"
Cohesion: 0.33
Nodes (6): 10.5 Page Layout & Composition (Plain ASCII Wireframes), `SettingsModal` -- Desktop (Slide-over Drawer / Centered Dialog) & Mobile (Sheet), Study View (`#/topics/:topicId`) -- Desktop (`> 1024px`), Study View (`#/topics/:topicId`) -- Mobile (`< 640px`), Topics View (`#/`) -- Desktop (`> 1024px`), Topics View (`#/`) -- Mobile (`< 640px`)

## Knowledge Gaps
- **2 isolated node(s):** `English artifact language rule`, `OpenSpec spec-driven schema`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 111 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Requirements, Risks & Open Questions` connect `13.1 Functional Requirements (FR)` to `12.2 Concrete Mitigation Strategies`?**
  _High betweenness centrality (0.308) - this node is a cross-community bridge._
- **What connects `English artifact language rule`, `OpenSpec spec-driven schema` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `3. Technology Stack Comparison` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Why does `02 - Data Model, Registry Mechanism & State Management` connect `8. `topics.json` Registry Mechanism` to `9. State & Settings Model`, `7. JSON Data Structures`?**
  _High betweenness centrality (0.301) - this node is a cross-community bridge._
- **Should `5.3 Flashcards Study Page (`StudyView`, Route `#/topics/:topicId`)` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `Pages, Components, and User Workflows` connect `6.2 Edge-Case and Error Workflows` to `5.3 Flashcards Study Page (`StudyView`, Route `#/topics/:topicId`)`?**
  _High betweenness centrality (0.269) - this node is a cross-community bridge._
- **Should `10. Design Concept & UX Decisions` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._