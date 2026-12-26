# Favorites & UX Improvements — Exploration Summary

Read-only architectural and impact exploration covering three coordinated workstreams for `Flashcards-on-Git-Hub-Pages`:

1. **[01-favorites-feature.md](./01-favorites-feature.md)** — Favorites ("Улюблені слова") persistence, `useFavoritesStore`, virtual `#/topics/favorites` route, cold-load optimization, and nested favorite button in `FlashcardItem.vue`.
2. **[02-ux-tokens-and-swipes.md](./02-ux-tokens-and-swipes.md)** — Design tokens / WCAG contrast audit, layout & hierarchy updates, swap glyph alignment, `StudyControls` `< 480px` grid, desktop card scaling, and Pointer Events mobile swipe navigation.
3. **[03-settings-and-default-lang.md](./03-settings-and-default-lang.md)** — `SettingsModal.vue` simplification (`{{ lang.name }}` dropdowns, swap arrow, typography/borders/width) and changing default `uiLang` from `'uk'` to `'en'`.

No application source code (`src/`, `public/`, `tests/`, `openspec/`, `DESIGN.md`, `scripts/`) was modified during this exploration.

---

## Architecture & Flow Overview

```text
+-----------------------------------------------------------------------+
|                         Presentation Layer                            |
|  TopicsView.vue       StudyView.vue            SettingsModal.vue      |
|  - TopicCard.vue      - FlashcardItem.vue      - {{ lang.name }}      |
|  - Virtual Favorites    - Favorite btn         - Swap arrow (<=/>640) |
|    TopicCard            - Pointer swipe        - Border/max-width     |
|                       - DirectionToggle.vue                           |
|                       - StudyControls.vue (2-row < 480px grid)        |
+---------------+-------------------+--------------------+--------------+
                |                   |                    |
                v                   v                    v
+---------------+-------------------+--------------------+--------------+
|                           State Layer                                 |
|  useTopicsStore.ts        useFavoritesStore.ts   useSettingsStore.ts  |
|  - topicsById cache       - favoritesByTopic     - uiLang default:'en'|
|  - NEW loadMultipleTopics - favoriteCount        - sanitizeSettings() |
|    (bypass requestGen!)   - favoriteTopicIds                          |
|                                                                       |
|  useStudySession.ts (composable)      useProgressStore.ts             |
|  - watch([topicId, total]) trap!      - progressByTopic               |
|  - resetFlipWithoutFlash() (2x rAF)                                   |
+---------------+-------------------+--------------------+--------------+
                |                   |                    |
                v                   v                    v
+---------------+-------------------+--------------------+--------------+
|                    Data Access & Persistence                          |
|  repository.ts / validators.ts        storage.ts                      |
|  - 77 topics / 9,429 words            - flashcards:v1:settings        |
|  - topics.json + <topic-id>.json      - flashcards:v1:progress        |
|  - Reserve id === 'favorites'         - flashcards:v1:favorites (NEW) |
+-----------------------------------------------------------------------+
```

### Cold-Load Flow for `#/topics/favorites`

```text
#/topics/favorites
  |
  +--> 1. Ensure topicsStore.registry is loaded (1 request: topics.json)
  |
  +--> 2. Read targetIds = favoritesStore.favoriteTopicIds
  |       (ONLY topics that actually have saved favorites, NOT all 77)
  |
  +--> 3. targetIds.length === 0 ?
  |       +-- YES --> Render EmptyState (favorites.empty), 0 deck fetches
  |       +-- NO  --> 4. Fetch missing decks in parallel via Promise.allSettled()
  |                      (skip topics already in topicsStore.topicsById;
  |                       do NOT use loadTopic() due to topicRequestGen!)
  |
  +--> 5. Assemble words[] + origin topicId map
  |       (silently ignore missing/deleted topicIds and wordIds)
  |
  +--> 6. Pass reactive words + FAVORITES_TOPIC_ID into useStudySession()
```

---

## Key Traps & Critical Findings

| Area | Trap / Finding | Impact | Reference |
| --- | --- | --- | --- |
| Cold load | `public/data/topics.json` contains **77 topics / 9,429 words**. Fetching all decks on `#/topics/favorites` cold load would fire 77 HTTP requests. | Must fetch only `favoritesStore.favoriteTopicIds` via `Promise.allSettled`. | [01-favorites-feature.md](./01-favorites-feature.md) |
| Concurrency bug | `useTopicsStore.ts` (`topicRequestGen`, lines 30, 74, 84) cancels all prior `loadTopic()` calls when invoked concurrently. | Calling `loadTopic()` in `Promise.all` discards every deck except the last one. Needs `loadMultipleTopics(ids)`. | [01-favorites-feature.md](./01-favorites-feature.md) |
| Reactive reset bug | `useStudySession.ts` (lines 231-241) watches `[topicId, total]` and resets `isShuffled`, `shuffledOrder`, `isCompleted`, and reloads `sequentialIndex`. | Unfavoriting a card inside `#/topics/favorites` immediately wipes shuffle/session state unless snapshotted or decoupled. | [01-favorites-feature.md](./01-favorites-feature.md) |
| Nested button & swipe | `FlashcardItem.vue` `handleKeydown` (lines 43-48) does not guard against `event.target` being a nested `<button>`. | Pressing `Space`/`Enter` on the focused favorite button flips the card. Requires `@keydown.stop`, `@click.stop`, `@pointerdown.stop`. | [01-favorites-feature.md](./01-favorites-feature.md) |
| Contrast | `--color-border` (`#ddd5c7` light / `#3d3731` dark) is **1.46:1 / 1.40:1**, failing WCAG 3:1 UI boundary contrast. | `--color-border-strong` (`#8a8075` / `#92887d`) already exists and passes **3.87:1 / 4.72:1**. | [02-ux-tokens-and-swipes.md](./02-ux-tokens-and-swipes.md) |
| Reduced motion E2E | `tests/e2e/flashcards.spec.ts:550-576` asserts `.flashcard__inner` has `transform === 'none'` under `prefers-reduced-motion: reduce`. | Never apply inline `translateX(...)` directly to `.flashcard__inner`; apply it on `.flashcard` or a wrapper to preserve both `rotateY(180deg)` and reduced motion. | [02-ux-tokens-and-swipes.md](./02-ux-tokens-and-swipes.md) |
| `StudyControls` E2E | `tests/e2e/flashcards.spec.ts:380-455` checks single-row alignment at `375px`. | Conflicts with the target 2-row `< 480px` grid layout; E2E assertion must be updated. | [02-ux-tokens-and-swipes.md](./02-ux-tokens-and-swipes.md) |
| Default `uiLang` | `useSettingsStore.ts:16-21` defaults `uiLang: 'uk'`, while `index.html:2` already has `<html lang="en">` and `useI18n` falls back to `'en'` (though its default param at line 200 is `'uk'`). | Switching to `uiLang: 'en'` aligns with `index.html` with zero OpenSpec conflict, but breaks existing `'uk'` assertions in unit, component, and E2E tests. | [03-settings-and-default-lang.md](./03-settings-and-default-lang.md) |

---

## Confirmed Requirements

The following decisions are already confirmed and are **not** open questions:

- **`SettingsModal.vue` dropdown labels:** Render `{{ lang.name }}` (`"English"`, `"German"`, `"Ukrainian"`) instead of `{{ lang.nativeName }} ({{ lang.name }})`.
- **Default UI language:** `DEFAULT_SETTINGS.uiLang = 'en'`.
- **Swipe gesture thresholds:** Horizontal drag lock `|dx| > 10` and `|dx| > |dy| * 1.2`; navigation commit threshold `>= 60px`.
- **Desktop scaling & widths:** `--text-article: 1.25rem`, desktop card `min-height: 360px`, desktop `.flashcard__text: 2.75rem`, container widths `1240px` (catalog) / `680px` (study card).
- **`StudyControls` mobile layout:** 2-row grid below `480px`.
- **`TopicCard.vue` "Start" label:** Target removes/hides `"Start"` when `savedIndex === 0` (conflicts with `tests/components/TopicCard.spec.ts:77`).

---

## Prioritized Open Questions

1. **Unfavorite during `#/topics/favorites` study (High — behavioral):** Remove the card immediately (triggers `useStudySession` reset watcher unless decoupled) or keep the session snapshot until reload/re-entry?
2. **Favorites cold-load partial failure (High — resilience):** If 1 of 3 favorited topics fails to fetch, degrade gracefully showing the other 2 topics or render `ErrorState`?
3. **Favorites card visibility & placement (Medium — UI):** Always show with `0 cards` when empty, or only when `favoriteCount > 0`? Place inside `.topics-view__grid` or as a banner above the grid?
4. **Favorites progress persistence (Medium — state):** Persist `currentIndex` under `'favorites'` in `flashcards:v1:progress`, or keep `#/topics/favorites` ephemeral?
5. **Swipe-left on last card & pointer types (Medium — UX):** Trigger `SessionComplete` (matching `Next`/`ArrowRight`) or stay on the last card? Support mouse drag or restrict to `touch`/`pen`?
6. **Swap icon glyph (Medium — consistency):** Use horizontal `<->` everywhere, or keep vertical on mobile stacked layout in `SettingsModal.vue` and switch to horizontal at `>= 640px`?
7. **Favorites icon, color & stale-word pruning (Low — polish):** Star vs Heart; `--color-warning` vs `--color-accent` vs new `--color-favorite`; lazy ignore vs pruning when a topic validates.
8. **Footer hint copy & `SUPPORTED_UI_LANGS` order (Low — i18n):** Exact wording for new `study.flipHint` / `study.swipeHint` across `uk`/`en`/`de`; keep `['uk', 'en', 'de']` order or move `'en'` first.

---

## Test Impact Summary

| Test File | Workstream | Reason Impacted |
| --- | --- | --- |
| `tests/unit/useSettingsStore.spec.ts` | 03 | Asserts default `uiLang === 'uk'` (L12, L63, L139). |
| `tests/components/AppShell.spec.ts` | 03 | Asserts default Ukrainian brand text, `aria-label`, and `document.documentElement.lang` (L109, L111, L159). |
| `tests/e2e/flashcards.spec.ts` | 02, 03 | Ukrainian UI strings (L196-377), `StudyControls` single-row at `375px` (L380-455), contrast checks (L458-548), `prefers-reduced-motion` `.flashcard__inner` transform check (L550-576). |
| `tests/components/TopicCard.spec.ts` | 02 | Asserts `topics.start` text is rendered when `savedIndex === 0` (L77). |
| `tests/unit/i18n.spec.ts` | 01, 02 | Enforces identical key sets across `uk`/`en`/`de` (L50-57) for any new `favorites.*` or `study.flipHint` keys. |
| `tests/components/TopicsView.spec.ts` | 01 | Asserts `.topic-card` `toHaveLength(3)` (L103, L147) — breaks if virtual Favorites card is always shown. |
| `tests/components/FlashcardItem.spec.ts` | 01, 02 | Must verify favorite button events do not flip/swipe, and synthetic `.trigger('click')` still flips. |
| `tests/components/StudyView.spec.ts` | 01 | Cold-load favorite topic fetch, origin `topicId` mapping, empty state. |
| `tests/unit/useTopicsStore.spec.ts` | 01 | New tests for concurrent multi-topic loading without `topicRequestGen` cancellation. |
| `tests/unit/useFavoritesStore.spec.ts` (NEW) | 01 | Toggle, dedupe, partial corruption sanitization, empty-key cleanup, storage error fallback. |
| `tests/unit/validateDataScript.spec.ts` | 01 | Reject reserved `id === 'favorites'` if added to `scripts/validate-data.mjs`. |
