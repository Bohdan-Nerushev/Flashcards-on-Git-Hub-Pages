# Topic Catalog Specification

## Purpose

Provide a browsable, statically driven catalog of vocabulary topics loaded from a centralized JSON registry, supporting zero-code topic and language extensibility, progress resume indicators, and resilient loading, empty, and error states.

## Requirements

### Requirement: Load centralized topic registry

The application SHALL fetch the centralized topic registry from `public/data/topics.json` relative to the configured application base URL when entering the topic catalog view, validate its structure (`schemaVersion`, `defaultSourceLang`, `defaultTargetLang`, `supportedLanguages`, and `topics`), and cache the validated registry in memory for the browser session.

#### Scenario: Initial catalog load succeeds

- **WHEN** the user opens the topic catalog (`#/`) and `topics.json` is reachable and valid
- **THEN** a loading indicator is shown while the registry is fetched
- **AND** a topic card is rendered for each valid topic entry in manifest order displaying its localized title, short description, and word count
- **AND** subsequent returns to `#/` within the same browser session reuse the cached registry without re-fetching `topics.json`

#### Scenario: Localized topic title fallback

- **WHEN** a topic entry in `topics.json` does not contain a `title` translation for the active UI language
- **THEN** the catalog SHALL resolve the title using the fallback order: default source language, English (`en`), first available language key, and finally the topic `id`

### Requirement: Display topic cards and resume indicators

Each topic card in the catalog SHALL display the topic's localized title, short description, and word count, SHALL display a subtle resume indicator whenever persisted progress for that topic has `currentIndex > 0`, and SHALL hide the static `"Start"` action label when `currentIndex === 0` (revealing it only on `:hover` or `:focus-visible`).

#### Scenario: Topic with no saved progress

- **WHEN** a topic has no entry in `flashcards:v1:progress` or its saved `currentIndex` is `0`
- **THEN** the topic card displays its title, description, and word count without a persistent `"Start"` label or resume indicator
- **AND** reveals the subtle action label when hovered or focused via keyboard

#### Scenario: Topic with saved sequential progress

- **WHEN** `flashcards:v1:progress` contains a saved `currentIndex > 0` for a topic
- **THEN** the topic card displays a subtle resume indicator reflecting the learner's saved position without cluttering the card layout

### Requirement: Navigate to selected topic

Users SHALL be able to select any topic card using pointer interaction (click or tap) or keyboard activation (`Enter` or `Space`) to navigate to its study view (`#/topics/:topicId`).

#### Scenario: Pointer or keyboard topic selection

- **WHEN** the user clicks, taps, or presses `Enter` or `Space` on a focused topic card
- **THEN** the application navigates to `#/topics/<topicId>` for that topic

### Requirement: Zero-code topic and language extensibility

Adding a new vocabulary topic or a new study language SHALL require only static JSON data updates under `public/data/` with zero application source code changes.

#### Scenario: New topic registered in topics.json

- **WHEN** a contributor adds a valid `public/data/topics/<topic-id>.json` file and registers its metadata entry in `public/data/topics.json`
- **THEN** after deployment, the new topic appears in the topic catalog and can be opened for study without modifying application code

#### Scenario: New language registered in supportedLanguages

- **WHEN** a contributor adds a new language entry (`code`, `name`, `nativeName`) to `supportedLanguages` in `public/data/topics.json` and adds corresponding entries under `translations` in topic JSON files
- **THEN** the new language becomes selectable as a study language without modifying application code

### Requirement: Handle catalog loading, empty, and error states

The topic catalog SHALL render distinct, accessible UI states for loading, empty topic lists, and fetch or validation failures, with a deterministic recovery action on error.

#### Scenario: Empty topic registry

- **WHEN** `topics.json` is fetched and valid but its `topics` array is empty (`[]`)
- **THEN** the catalog renders an empty state message rather than an error or blank screen

#### Scenario: Missing or malformed topics.json with retry

- **WHEN** fetching `topics.json` fails due to a network error, HTTP 404/5xx response, malformed JSON syntax, or invalid schema
- **THEN** the catalog renders an error state explaining that topics could not be loaded and provides a Retry control
- **AND** activating Retry triggers a fresh fetch of `topics.json`

### Requirement: Reconcile manifest word count with loaded topic data

The `wordCount` field in `topics.json` SHALL act as an informational display hint before a topic file is fetched; once a topic file is loaded and validated, the actual number of valid word entries SHALL be the authoritative total.

#### Scenario: Manifest wordCount differs from loaded words length

- **WHEN** `topics.json` specifies `wordCount: 20` for a topic whose loaded JSON file contains `18` valid words
- **THEN** the study session uses `18` as the total card count
- **AND** returning to the topic catalog reflects the reconciled count without errors

### Requirement: Always-visible virtual Favorites card in catalog grid

The topic catalog SHALL always render a virtual Favorites `TopicCard` (`id: 'favorites'`) as the first card inside `.topics-view__grid` displaying the total count of saved favorites (`0 cards` when empty), without modifying `public/data/topics.json`.

#### Scenario: Virtual Favorites card shown when empty or populated

- **WHEN** the learner opens `#/` with `0` or more saved favorites
- **THEN** the first card in `.topics-view__grid` is the localized Favorites card reflecting `favoritesStore.favoriteCount`
- **AND** selecting it navigates to `#/topics/favorites`

### Requirement: Expanded desktop catalog container and 4-column grid

The catalog layout SHALL use `--container-max-width: 1240px` with `.container` `padding-inline: var(--space-5)` at `@media (min-width: 1024px)` and a 4-column card grid at `@media (min-width: 1200px)`.

#### Scenario: Catalog layout on wide desktop viewport

- **WHEN** the topic catalog is viewed at viewport width `>= 1200px`
- **THEN** `.topics-view__grid` arranges cards in 4 equal columns inside a `1240px` maximum-width container
