# Flashcards Web Application -- Exploration Documentation

> **Status:** Explore Phase Output (architecture, data model, UX, deployment, and requirements discovery).
> No application source code, dependency installations, or `openspec/` change artifacts have been created yet.

---

## Executive Summary

This documentation set captures the complete architectural, data, UX, operational, and requirements exploration for a **static, multilingual Flashcards web application** hosted exclusively on **GitHub Pages**. The application is designed for calm, distraction-free vocabulary learning -- starting with **German <-> Ukrainian (`DE <-> UA`)** as the default study pair -- while remaining cleanly extensible to additional languages and topics without modifying application code.

Built with **Vue 3 (Composition API)**, **Vite**, **TypeScript**, **Vanilla CSS (CSS Custom Properties)**, and **Vue Router (Hash Mode)**, the app operates 100% client-side with zero backend, database, or authentication overhead. Vocabulary content is stored as static JSON files under `public/data/`, indexed by a central `topics.json` manifest, while user preferences and per-topic study progress persist locally in `localStorage`.

---

## Confirmed Decisions Summary

All six exploration documents align on the following confirmed decisions:

| Area | Confirmed Decision |
| :--- | :--- |
| **Tech Stack** | Vue 3 (Composition API, `<script setup>`), Vite, TypeScript, Vanilla CSS (CSS Custom Properties), Vue Router (`createWebHashHistory`), Pinia (Setup Stores), Vitest + `@vue/test-utils`, Playwright (E2E). |
| **Hosting & CI/CD** | GitHub Pages exclusively (100% static hosting, no backend/DB/auth), deployed automatically via GitHub Actions under the repository subpath `username.github.io/<repo>/`. |
| **Routes & Navigation** | Hash Mode routing with two views: `#/` (`TopicsView`) and `#/topics/:topicId` (`StudyView`). Settings live in `SettingsModal` accessible from `AppHeader` on any screen, complemented by a quick `DirectionToggle` in `StudyView`. |
| **Data Architecture** | Centralized registry `public/data/topics.json` + one file per topic `public/data/topics/<topic-id>.json`, fetched via `${import.meta.env.BASE_URL}data/...`. Multilingual word schema with optional `article`, `plural`, `example`, and `notes`. Zero-code extensibility for new topics and languages. |
| **Persistence & Session UX** | Client-side `localStorage` with versioned keys `flashcards:v1:settings` and `flashcards:v1:progress`. Includes an ephemeral per-session Shuffle toggle (does not corrupt persisted sequential progress) and a `SessionComplete` screen after the last card. |
| **Documentation Layout** | Modular 7-file exploration doc set in `docs/exploration/flashcards-app/` (`README.md` + `01` through `06`), ready to feed into OpenSpec. |

---

## Document Index

| Document | Focus |
| :--- | :--- |
| [01-architecture-and-stack.md](./01-architecture-and-stack.md) | App concept, layered SPA architecture, tech stack comparisons, directory tree, and full component inventory. |
| [02-data-model-and-state.md](./02-data-model-and-state.md) | Multilingual JSON schemas (`topics.json` and topic files), registry loading lifecycle, validation, and `localStorage` state model. |
| [03-pages-and-workflow.md](./03-pages-and-workflow.md) | Detailed page/modal behaviors (`TopicsView`, `StudyView`, `SettingsModal`), 11-step happy path, and edge-case/error workflows. |
| [04-design-system-and-ux.md](./04-design-system-and-ux.md) | Minimalist visual system, Light/Dark CSS tokens, typography, 3D card flip & reduced-motion rules, ASCII wireframes, responsiveness, and WCAG AA accessibility. |
| [05-github-pages-and-ops.md](./05-github-pages-and-ops.md) | GitHub Pages static deployment, Vite `base` path, Hash routing, GitHub Actions CI/CD pipeline, JSON caching, and future storage outlook. |
| [06-requirements-and-risks.md](./06-requirements-and-risks.md) | Risk register with concrete mitigations, OpenSpec-ready Functional & Non-Functional Requirements (`FR-01..25`, `NFR-01..14`), assumptions, and open questions. |

---

## Exploration Coverage Matrix (Deliverables 1-15)

| # | Exploration Deliverable | Document | Section |
| :--- | :--- | :--- | :--- |
| 1 | Application Concept & Purpose | [01-architecture-and-stack.md](./01-architecture-and-stack.md) | Section 1 |
| 2 | Recommended Architecture & Rationale | [01-architecture-and-stack.md](./01-architecture-and-stack.md) | Section 2 |
| 3 | Technology Stack Comparison | [01-architecture-and-stack.md](./01-architecture-and-stack.md) | Section 3 |
| 4 | Proposed Directory & File Structure | [01-architecture-and-stack.md](./01-architecture-and-stack.md) | Section 4 |
| 5 | Detailed Page & Component Descriptions | [03-pages-and-workflow.md](./03-pages-and-workflow.md) | Section 5 |
| 6 | Complete User Workflows (Happy Path & Edge Cases) | [03-pages-and-workflow.md](./03-pages-and-workflow.md) | Section 6 |
| 7 | JSON Data Structures & Realistic Examples | [02-data-model-and-state.md](./02-data-model-and-state.md) | Section 7 |
| 8 | `topics.json` Registry Mechanism & Contributor Guide | [02-data-model-and-state.md](./02-data-model-and-state.md) | Section 8 |
| 9 | State & Settings Model (`localStorage` & Session State) | [02-data-model-and-state.md](./02-data-model-and-state.md) | Section 9 |
| 10 | Design Concept, Tokens, Wireframes & UX Decisions | [04-design-system-and-ux.md](./04-design-system-and-ux.md) | Section 10 |
| 11 | GitHub Pages Deployment Architecture & CI/CD | [05-github-pages-and-ops.md](./05-github-pages-and-ops.md) | Section 11 |
| 12 | Potential Risks & Concrete Mitigations | [06-requirements-and-risks.md](./06-requirements-and-risks.md) | Section 12 |
| 13 | Functional & Non-Functional Requirements | [06-requirements-and-risks.md](./06-requirements-and-risks.md) | Section 13 |
| 14 | Component Inventory & Responsibilities | [01-architecture-and-stack.md](./01-architecture-and-stack.md) | Section 14 |
| 15 | Open Questions & Explicit Assumptions | [06-requirements-and-risks.md](./06-requirements-and-risks.md) | Section 15 |

---

## Next Steps for OpenSpec

This directory is **Explore-phase documentation only**. When ready to move from exploration into formal specification and implementation:

1. Review the open questions (`Q-01`..`Q-07`) in [06-requirements-and-risks.md](./06-requirements-and-risks.md) and confirm any preferences.
2. Start an OpenSpec change using **`openspec propose`** (to generate `proposal.md`, `design.md`, `specs/`, and `tasks.md` in one step) or **`openspec new change`** (for step-by-step artifact creation).
3. Use `Section 13` (`FR-01..FR-25`, `NFR-01..NFR-14`) directly as the source for OpenSpec `specs/` capabilities, and `01`..`05` as the architectural input for `design.md`.
