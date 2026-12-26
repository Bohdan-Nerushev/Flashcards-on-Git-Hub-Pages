# Favorites Persistence Specification

## Purpose

Provide client-side bookmarking of vocabulary cards across topics using versioned `localStorage`, lazy multi-topic cold loading for `#/topics/favorites`, session-snapshot stability while unfavoriting, and a dual-face Star toggle button.

## ADDED Requirements

### Requirement: Versioned Favorites Persistence and Sanitization
The application SHALL persist favorited words under `localStorage` key `flashcards:v1:favorites` as `Record<string, string[]>` mapping each non-empty `topicId` to an array of unique non-empty `wordId` strings. All reads and writes SHALL be guarded against runtime storage exceptions and malformed payloads, dropping invalid entries without discarding valid favorites and removing empty `topicId` keys.

#### Scenario: Toggle a word into and out of Favorites
- **WHEN** the learner activates the favorite toggle on a word with `topicId` and `wordId`
- **THEN** `useFavoritesStore` adds `wordId` under `favoritesByTopic[topicId]` if absent or removes it if present
- **AND** deletes the `topicId` key when its array becomes empty
- **AND** persists the updated map to `flashcards:v1:favorites`

#### Scenario: Partial corruption in stored favorites
- **WHEN** `flashcards:v1:favorites` contains valid entries alongside malformed entries (non-array values, empty strings, or duplicate `wordId` values)
- **THEN** `sanitizeFavoritesMap` drops only the invalid or duplicate entries while retaining all valid favorites

#### Scenario: Storage unavailable or quota exceeded
- **WHEN** `localStorage` throws `SecurityError` or `QuotaExceededError` during read or write of `flashcards:v1:favorites`
- **THEN** the application continues using in-memory favorites state without crashing or blocking the user

### Requirement: Selective Multi-Topic Cold Load for Favorites
When opening `#/topics/favorites`, the application SHALL fetch only the topic JSON files listed in `favoritesStore.favoriteTopicIds` (skipping topics already cached in `topicsStore.topicsById`) in parallel via `Promise.allSettled`, without cancelling concurrent requests through `topicRequestGen`.

#### Scenario: Cold load fetches only favorited topics
- **WHEN** the learner navigates directly to `#/topics/favorites` with favorites saved across 2 of 77 topics
- **THEN** the application fetches `topics.json` and only those 2 topic files rather than all 77 topics
- **AND** both topic decks resolve concurrently into `topicsStore.topicsById`

#### Scenario: Partial fetch failure degrades gracefully
- **WHEN** the learner has favorites across 3 topics and 1 topic fetch fails while 2 succeed
- **THEN** `#/topics/favorites` renders the cards from the 2 successfully loaded topics
- **AND** renders `ErrorState` only if all favorite topic fetches fail

#### Scenario: Missing or deleted word IDs are lazily ignored
- **WHEN** a saved `wordId` is absent from its loaded topic deck (or its `topicId` is missing from `topics.json`)
- **THEN** deck assembly skips the missing entry silently without crashing
- **AND** does NOT permanently delete the entry from `flashcards:v1:favorites`

### Requirement: Ephemeral Favorites Study Session with Snapshot Stability
The `#/topics/favorites` study session SHALL always start ephemerally at card 1 without writing progress to `flashcards:v1:progress`, and SHALL snapshot its deck on route entry so unfavoriting a card mid-session does not remove it or reset shuffle/cursor state until reload or re-entry.

#### Scenario: Opening empty Favorites renders EmptyState
- **WHEN** the learner navigates to `#/topics/favorites` with zero saved or resolvable favorites
- **THEN** the study view renders `EmptyState` using the localized `favorites.empty` copy and a Back to Topics action without extra deck fetches

#### Scenario: Unfavoriting inside Favorites keeps the active session snapshot
- **WHEN** the learner unfavorites the active card while studying `#/topics/favorites` (including with Shuffle enabled)
- **THEN** the card's Star button updates immediately to inactive and the word is removed from `flashcards:v1:favorites`
- **AND** the card remains in the current session snapshot until reload or re-entry without resetting shuffle order or cursor

#### Scenario: Favorites progress is never persisted
- **WHEN** the learner advances through cards inside `#/topics/favorites` and later re-opens `#/topics/favorites`
- **THEN** the session starts at card 1 and `flashcards:v1:progress` contains no `'favorites'` entry

### Requirement: Dual-Face Card Favorite Toggle Button
`FlashcardItem` SHALL render a Star favorite button (`type="button"`, `44x44px` minimum touch target, `:aria-pressed`, localized `:aria-label`) inside `.flashcard__header` on both the front and back faces. Inactive state SHALL use outline style with `var(--color-text-muted)` and active state SHALL use filled style with `var(--color-warning)`.

#### Scenario: Favorite button interactions do not flip or swipe the card
- **WHEN** the learner clicks, taps, presses `Space`/`Enter`, or starts a pointer press on the Star favorite button on either face
- **THEN** the component emits `toggleFavorite` using the card's origin `topicId`
- **AND** does NOT emit `flip` or initiate a swipe gesture

### Requirement: Reserve Favorites Topic ID in Data Validation
Static topic validation (`scripts/validate-data.mjs`) SHALL reject any real topic entry in `public/data/topics.json` with `id === 'favorites'`.

#### Scenario: Registry contains reserved favorites id
- **WHEN** `public/data/topics.json` contains a topic entry with `id: "favorites"`
- **THEN** `npm run validate:data` fails with a descriptive validation error
