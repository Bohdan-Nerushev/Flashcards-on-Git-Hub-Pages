# Design: Favorites and UX Improvements

## Context

`Flashcards-on-Git-Hub-Pages` is a static Vue 3 + TypeScript + Pinia + Vue Router (Hash Mode) SPA hosted under a GitHub Pages subpath with 77 topics and 9,429 words in `public/data/`. This change introduces a client-side Favorites feature, upgrades design tokens and WCAG contrast, adds Pointer Events horizontal swipe navigation, simplifies `SettingsModal.vue`, and switches the default UI language from `'uk'` to `'en'`.

All design details follow the locked user decisions from the exploration and `/grill-me` review.

- **Design references:** See [Visual References (Stitch Mockups)](#visual-references-stitch-mockups) below for all 5 target screens.

## Visual References (Stitch Mockups)

Canonical Stitch project: https://stitch.google.com/projects/790202818702654713 (`projects/790202818702654713`)

| Screen / State | Node ID | Dimensions | Source URI |
| --- | --- | --- | --- |
| Topics Catalog — Favorites & 4-Col (Desktop) | `node_14678686896354128642` | `1280x1024` | `screens/favorites-topics-desktop/TopicsCatalogFavorites.html` |
| Flashcard Study — Favorites & UX (Desktop) | `node_15538816345162024916` | `1280x1024` | `screens/favorites-study-desktop/FlashcardStudyFavorites.html` |
| Flashcard Study — Swipes & 2-Row Controls (Mobile, Favorited) | `node_12578447234899587309` | `390x884` | `screens/favorites-study-mobile/FlashcardStudyMobile.html` |
| Flashcard Study — Unfavorited & Flexible Spacing (Mobile) | `node_15169852742392680638` | `390x884` | `screens/favorites-study-mobile-unfavorited/FlashcardStudyMobileUnfavorited.html` |
| Settings Modal — Simplified Labels (Desktop) | `node_503116621894775982` | `1280x1024` | `screens/favorites-settings-desktop/SettingsModalSimplified.html` |

## Goals / Non-Goals

### Goals
- Persist favorites safely in `localStorage` using `Record<string, string[]>` under `flashcards:v1:favorites`.
- Load only the topics referenced by saved favorites on cold load of `#/topics/favorites` without firing 77 HTTP requests or cancelling parallel fetches.
- Prevent mid-study session resets when unfavoriting a card inside `#/topics/favorites`.
- Achieve WCAG 2.1 AA `>= 3:1` UI boundary contrast with `--color-border-strong` (`3.87:1` light / `4.72:1` dark).
- Support smooth, accessible Pointer Events horizontal swipe navigation without breaking 3D `rotateY(180deg)`, `prefers-reduced-motion: reduce`, or double-rAF zero-flash resets.
- Simplify `SettingsModal.vue` dropdown labels to `{{ lang.name }}` and align default `uiLang: 'en'` with `index.html`.

### Non-Goals
- No backend sync, import/export, or user accounts.
- No fake `"favorites"` entry in `public/data/topics.json`.
- No reordering of `SUPPORTED_UI_LANGS` (stays `['uk', 'en', 'de']`).
- No dynamic `document.title` localization.
- No permanent pruning of stale/deleted word IDs from `localStorage`.

## Decisions

### 1. Favorites Storage & Store (`src/data/storage.ts`, `src/stores/useFavoritesStore.ts`)
- Add `STORAGE_KEYS.FAVORITES = 'flashcards:v1:favorites'` and `export type FavoritesMap = Record<string, string[]>;` in `src/types/models.ts`.
- Use `Record<string, string[]>` instead of `string[]` (`"<topicId>:<wordId>"`) to eliminate delimiter collision risk, match `ProgressMap = Record<string, TopicProgress>`, and allow direct `Object.keys()` lookup for cold load.
- Reuse `readStorage` / `writeStorage` with a `sanitizeFavoritesMap(raw: unknown)` helper (mirroring `sanitizeProgressMap` in `useProgressStore.ts:34-49`): validate plain object, non-empty `topicId`, array of unique non-empty strings, dropping malformed entries individually without discarding valid favorites.
- Expose `favoriteCount`, `favoriteTopicIds` (keys with non-empty arrays), `isFavorite(topicId, wordId)`, `getTopicFavoriteIds(topicId)`, and `toggleFavorite(topicId, wordId)` (deletes `topicId` key when its array becomes empty).
- Use **lazy ignore** for missing/deleted word IDs during deck assembly so transient fetch errors never delete user data.

### 2. Virtual Favorites Topic & Reserved ID (`TopicsView.vue`, `scripts/validate-data.mjs`)
- Define `export const FAVORITES_TOPIC_ID = 'favorites';`.
- Reserve `id === 'favorites'` in `scripts/validate-data.mjs` so future content authors cannot collide with `#/topics/favorites`.
- Keep `src/router/index.ts` unchanged; `/topics/:topicId` already routes `#/topics/favorites` to `StudyView.vue`.
- In `TopicsView.vue`, render a virtual `<TopicCard>` **always as the first card inside `.topics-view__grid`** using `favoritesStore.favoriteCount` (`0 cards` when empty). Do not mutate `topicsStore.registry.topics`.
- Keep Favorites study progress **ephemeral**: pass `savedIndex: 0` on the virtual `TopicCard` and do NOT persist `'favorites'` in `flashcards:v1:progress` (always start at card 1).

### 3. Cold-Load Multi-Topic Fetching & Avoiding `topicRequestGen` Cancellation
```text
#/topics/favorites (cold load)
  |
  +--> 1. Ensure topicsStore.registry is loaded (1 request: topics.json)
  +--> 2. targetIds = favoritesStore.favoriteTopicIds
  +--> 3. If targetIds.length === 0 --> EmptyState (favorites.empty), 0 deck fetches
  +--> 4. topicsStore.loadMultipleTopics(targetIds) via Promise.allSettled()
  |       (skip already cached topicsById; bypass topicRequestGen!)
  +--> 5. Assemble snapshot words[] + Map<WordEntry, string> originTopicId
  |       (lazy ignore unknown topicIds / deleted wordIds)
  +--> 6. Partial failure: degrade gracefully with loaded topics;
  |       show ErrorState ONLY if all fetches fail
```
- **Trap avoided (`useTopicsStore.ts:30, 73-99`):** `loadTopic()` shares a single `topicRequestGen` counter. Concurrent calls via `Promise.all` cancel every request except the last. Adding `loadMultipleTopics(ids)` calls `fetchTopicData()` directly and writes resolved decks into `topicsById` without mutating `topicRequestGen`.

### 4. Session Snapshot & Avoiding `useStudySession` Reset Watcher
- **Trap avoided (`useStudySession.ts:231-241`):** `watch([() => toValue(topicId), total], ...)` resets `isShuffled`, `shuffledOrder`, `isCompleted`, and reloads `sequentialIndex` whenever `total` changes.
- In `#/topics/favorites`, snapshot the assembled `words[]` and origin `topicId` map on route entry. Unfavoriting a card updates `useFavoritesStore` (and the Star icon immediately) while keeping the current session snapshot intact until reload or re-entry.
- Pass an option (e.g., `persistProgress: boolean`) to `useStudySession` so `'favorites'` never writes to `flashcards:v1:progress` and always initializes at card 1.

### 5. Dual-Face Star Button & Event Isolation (`FlashcardItem.vue`)
- Render the favorite button in `<header class="flashcard__header">` on **both** front and back faces (`44x44px` via `--touch-target-min`, `type="button"`, `:aria-pressed="isFavorite"`, `:aria-label`).
- Use a Star SVG: outline (`--color-text-muted`) when inactive, filled (`--color-warning`) when active.
- **Trap avoided (`FlashcardItem.vue:43-48`):** `handleKeydown` on `.flashcard` does not guard `event.target`. Add `@keydown.stop`, `@click.stop`, and `@pointerdown.stop` on the favorite button so pressing `Space`/`Enter`/pointer never flips the card or starts a swipe.

### 6. Design Tokens, Layout & Copy
Update `src/styles/tokens.css`, `src/styles/base.css`, and `DESIGN.md`:
- Typography scale: `--text-base: 1.0625rem`, `--text-lg: 1.1875rem`, `--text-xl: 1.375rem`, `--text-2xl: 1.625rem`, `--text-3xl: 2.25rem`, `--text-article: 1.25rem`.
- Widths & container padding: `--container-max-width: 1240px`, `--card-max-width: 680px`, `.container` `padding-inline: var(--space-5)` at `@media (min-width: 1024px)`.
- `TopicsView.vue`: add 4-column grid at `@media (min-width: 1200px)`.
- `TopicCard.vue`: remove static `"Start"` when `savedIndex === 0`; show action label when progress exists (`currentIndex > 0`) or on `:hover` / `:focus-visible`.
- Borders & disabled states: `--color-border-strong` for interactive borders in `AppHeader.vue`, `DirectionToggle.vue`, `StudyControls.vue`, `FlashcardItem.vue`, `SettingsModal.vue`; `--color-surface-muted` background for disabled `StudyControls` buttons; desktop button font `var(--text-base)` on `AppHeader`, `DirectionToggle`, and `StudyControls`.
- `StudyControls.vue` `< 480px`: 2-row CSS Grid (`Previous` / `Next` top `1fr 1fr`, `Shuffle` bottom `grid-column: 1 / -1`).
- **Flexible mobile card-to-controls spacing (`StudyView.vue`):** Do NOT hardcode a fixed pixel spacer or margin between `FlashcardItem` and `StudyControls`. Use a flex column container (`.study-view__stage` with `display: flex; flex-direction: column; gap: var(--space-4)` / `var(--space-5)` minimum gap) and allow `margin-top: auto` on `StudyControls` when filling mobile viewport height so the gap scales naturally on both shorter and taller phones (ref: `node_15169852742392680638`).
- Swap glyph: horizontal `<->` SVG on all viewports in both `DirectionToggle.vue` and `SettingsModal.vue`.
- `FlashcardItem.vue` desktop: `.flashcard__inner min-height: 360px`, `.flashcard__text font-size: 2.75rem`, bold `.flashcard__article` using `var(--text-article)`.
- Footer hint key `study.flipHint` (separate from `:aria-label` using `study.flip`):
  - EN: `"Tap to flip · Swipe ←/→"`
  - UK: `"Натисніть, щоб перевернути · Свайп ←/→"`
  - DE: `"Tippen zum Umdrehen · Wischen ←/→"`

### 7. Pointer Events Swipe Navigation (`FlashcardItem.vue`, `StudyView.vue`)
- CSS: `touch-action: pan-y;` on `.flashcard` and `overflow-x: hidden` on `.study-view__stage` (with padding so `outline-offset: 2px` focus rings remain unclipped).
- Supported pointers: `touch`, `pen`, and primary `mouse` (`button === 0`). Track `activePointerId` to ignore multi-touch. Ignore nested interactive elements (`target.closest(...) !== event.currentTarget`).
- Thresholds: lock horizontal drag only when `!isDragging && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2`, set `didSwipe = true`, and call `setPointerCapture(pointerId)`. Commit swipe at `Math.abs(dx) >= 60`: `dx < 0` emits `swipe-left` (`session.next()`, opening `SessionComplete` on last card); `dx > 0` emits `swipe-right` (`session.previous()`, no-op on card 1).
- Suppress click-flip when `didSwipe === true`; reset `didSwipe = false` on next `pointerdown` so cancelled drags never eat taps.
- **Transform trap avoided (`tests/e2e/flashcards.spec.ts:550-576`):** Apply `translateX(${dragOffsetX}px)` on `.flashcard` (NOT `.flashcard__inner`). This preserves `.flashcard.is-flipped .flashcard__inner { transform: rotateY(180deg); }` and keeps `.flashcard__inner` at `transform: none` under `prefers-reduced-motion: reduce`. When reduced motion is enabled, disable visual `dragOffsetX` translation while keeping swipe gesture navigation active.
- Existing `resetFlipWithoutFlash()` (double `requestAnimationFrame` + `.no-transition`) runs automatically on `session.next()` / `session.previous()`.

### 8. Settings Modal & Default UI Language (`SettingsModal.vue`, `useSettingsStore.ts`, `messages.ts`)
- Render `{{ lang.name }}` (`"English"`, `"German"`, `"Ukrainian"`) for all three dropdowns in `SettingsModal.vue`.
- Update `DEFAULT_SETTINGS.uiLang` from `'uk'` to `'en'` in `src/stores/useSettingsStore.ts:16-21` and update `useI18n`'s default parameter in `src/i18n/messages.ts:200` from `'uk'` to `'en'`.
- Returning users with a valid persisted `uiLang` keep their saved language; missing/invalid `uiLang` falls back to `'en'`.
- Keep `SUPPORTED_UI_LANGS` order `['uk', 'en', 'de']`.

## Risks / Trade-offs

- **Nested interactive ARIA (`<button>` inside `<div role="button">`):** Standard HTML/ARIA flags `nested-interactive`. Event propagation is completely isolated (`@click.stop`, `@keydown.stop`, `@pointerdown.stop`), keeping keyboard and pointer behavior reliable for this scope.
- **Existing test expectations:** Updating `TopicCard` `"Start"` visibility, `StudyControls` 2-row `< 480px` layout, and `uiLang: 'en'` intentionally breaks existing assertions in `TopicCard.spec.ts:77`, `flashcards.spec.ts:196-455`, `useSettingsStore.spec.ts:12,63,139`, and `AppShell.spec.ts:109,111,159`; update those tests alongside each change.
- **Partial settings migration:** Returning users whose stored `flashcards:v1:settings` lacks `uiLang` will default to `'en'` instead of `'uk'`.

## Migration / Rollback

- **No destructive data migration:** `flashcards:v1:settings` and `flashcards:v1:progress` schemas are unchanged; `flashcards:v1:favorites` is purely additive.
- **Rollback:** Reverting the change leaves existing `settings` and `progress` keys valid; browsers safely ignore the unused `flashcards:v1:favorites` key.
