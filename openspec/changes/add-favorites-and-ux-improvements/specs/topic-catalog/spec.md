# Topic Catalog Delta Specification

## MODIFIED Requirements

### Requirement: Display topic cards and resume indicators

Each topic card in the catalog SHALL display the topic's localized title, short description, and word count, SHALL display a subtle resume indicator whenever persisted progress for that topic has `currentIndex > 0`, and SHALL hide the static `"Start"` action label when `currentIndex === 0` (revealing it only on `:hover` or `:focus-visible`).

#### Scenario: Topic with no saved progress

- **WHEN** a topic has no entry in `flashcards:v1:progress` or its saved `currentIndex` is `0`
- **THEN** the topic card displays its title, description, and word count without a persistent `"Start"` label or resume indicator
- **AND** reveals the subtle action label when hovered or focused via keyboard

#### Scenario: Topic with saved sequential progress

- **WHEN** `flashcards:v1:progress` contains a saved `currentIndex > 0` for a topic
- **THEN** the topic card displays a subtle resume indicator reflecting the learner's saved position without cluttering the card layout

## ADDED Requirements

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
