# 01 — Favorites Feature ("Улюблені слова")

Exploration findings for adding a persistent Favorites feature, virtual `#/topics/favorites` study deck, and card-level favorite toggle button.

---

## 1. Repository Data Facts (`public/data/`)

- `public/data/topics.json` currently contains **77 topics** and **9,429 total words** (lines 22-1178).
- Collision check across all 77 topic IDs and all 77 topic JSON files:
  - `hasFavoritesId: false`
  - `idsWithColon: []`
  - `wordIdsWithColon: 0`
- `scripts/validate-data.mjs` (lines 62-91, 112-120, 165-167) validates every entry in `topics.json` against a real file on disk and enforces unique `id` + matching `payload.id`. It does **not** currently forbid `id === 'favorites'`.

---

## 2. Storage Format Comparison (`src/data/storage.ts:1-4`)

Existing storage keys use a versioned namespace (required because `*.github.io` shares one origin storage pool):

- `SETTINGS: 'flashcards:v1:settings'` (line 2)
- `PROGRESS: 'flashcards:v1:progress'` (line 3)
- Proposed: `FAVORITES: 'flashcards:v1:favorites'`

`readStorage` (`storage.ts:9-29`) and `writeStorage` (`storage.ts:34-45`) already wrap `localStorage` in `try/catch`, handle `SecurityError` / `QuotaExceededError` / corrupt JSON / empty string, and accept an optional `validator`.

| Criterion | `string[]` (`"<topicId>:<wordId>"`) | `Record<string, string[]>` (`{ [topicId]: wordId[] }`) — **Recommended** |
| --- | --- | --- |
| Collision risk | Vulnerable if a future `topicId` or `wordId` contains `:` (none today, but `validators.ts` / `validate-data.mjs` do not forbid `:`). | **Zero** delimiter collision risk. |
| Cold-load topic lookup | Must split and parse every string to collect unique `topicId`s. | `Object.keys(favoritesByTopic)` yields exact topic IDs to fetch. |
| Validation & sanitization | Must validate array + non-empty string + single `:` split + deduplication. | Mirror `sanitizeProgressMap` (`useProgressStore.ts:34-49`): validate plain object, non-empty `topicId`, array of non-empty unique strings; drop invalid entries without discarding valid ones. |
| Size / readability | Compact; preserves global insertion order naturally. | Slightly larger; preserves insertion order per topic (global ordering would require extra structure such as `Array<{ topicId, wordId }>`). |
| Repo convention | Does not match existing maps. | **Matches** `ProgressMap = Record<string, TopicProgress>` (`src/types/models.ts:72`). |

**Partial-corruption note:** Use a `sanitizeFavoritesMap(raw: unknown)` helper (same pattern as `useProgressStore.ts:34-49`) so a single malformed entry is dropped while all valid favorites survive.

---

## 3. Design for `src/stores/useFavoritesStore.ts`

Follow the Pinia Setup Store pattern used in `useProgressStore.ts:54-100`:

- **Type (`src/types/models.ts`):**
  ```ts
  export type FavoritesMap = Record<string, string[]>;
  ```
- **State:**
  - `favoritesByTopic = ref<FavoritesMap>(sanitizeFavoritesMap(readStorage<unknown>(STORAGE_KEYS.FAVORITES, {})))`
- **Getters / helpers:**
  - `favoriteCount = computed(() => Object.values(favoritesByTopic.value).reduce((sum, ids) => sum + ids.length, 0))`
  - `favoriteTopicIds = computed(() => Object.keys(favoritesByTopic.value).filter((id) => (favoritesByTopic.value[id]?.length ?? 0) > 0))`
  - `isFavorite(topicId: string, wordId: string): boolean`
  - `getTopicFavoriteIds(topicId: string): readonly string[]`
- **Actions:**
  - `toggleFavorite(topicId: string, wordId: string): boolean` — trims/guards empty IDs; adds if absent or removes if present; deletes the `topicId` key when its array becomes empty (keeping `favoriteTopicIds` clean); calls `persist()`.
  - `removeFavorite(topicId: string, wordId: string): void` — optional helper if needed.
- **Lazy ignore vs pruning:** Recommend **lazy ignore** on render/deck assembly so transient network failures or temporary load errors never permanently delete saved favorites. An explicit `pruneMissingWords(topicId, validWordIds)` can be called only after a topic validates cleanly, if desired (see Open Questions).

---

## 4. Virtual "Favorites" Topic & Router Integration

- Define `export const FAVORITES_TOPIC_ID = 'favorites';` (in `src/types/models.ts` or `src/stores/useFavoritesStore.ts`).
- Do **not** add `"favorites"` to `public/data/topics.json` — that would fail `validate-data.mjs:86-88` and `165-167` unless a fake JSON file existed, and static JSON is reserved for real vocabulary decks.
- **`src/router/index.ts` (lines 11-15):** No new route is strictly required. `/topics/:topicId` already matches `#/topics/favorites` and passes `topicId = 'favorites'` to `StudyView.vue` (lines 27-30).
- **`src/views/TopicsView.vue` (lines 27, 77-89):**
  - Keep `topics = computed(() => topicsStore.registry?.topics ?? [])` unchanged.
  - Build a computed virtual `TopicMeta` object:
    ```ts
    const favoritesTopicMeta = computed<TopicMeta>(() => ({
      id: FAVORITES_TOPIC_ID,
      title: { uk: t('favorites.title'), en: t('favorites.title'), de: t('favorites.title') },
      description: { uk: t('favorites.subtitle'), en: t('favorites.subtitle'), de: t('favorites.subtitle') },
      wordCount: favoritesStore.favoriteCount,
      file: '',
    }));
    ```
  - Render `<TopicCard>` reusing `handleSelectTopic(FAVORITES_TOPIC_ID)` --> `router.push('/topics/favorites')` (`TopicsView.vue:45-47`).
- **`src/components/topics/TopicCard.vue`:** Already handles `TopicMeta` (`lines 7-17`) and computes `cardCountLabel` from `props.topic.wordCount` (`line 38`). Passing `progressStore.getClampedIndex(FAVORITES_TOPIC_ID, favoritesStore.favoriteCount)` works out of the box if progress is persisted for Favorites (or pass `0` to keep it ephemeral).
- **`scripts/validate-data.mjs` (line 68):** Recommend rejecting `item.id === 'favorites'` as a reserved ID so future content authors cannot silently collide with the virtual route.

---

## 5. Building the Favorites Deck in `StudyView.vue`

### Cold-Load 77-Topic Trap

With **77 topics / 9,429 words**, fetching every topic deck on cold load of `#/topics/favorites` would trigger 77 HTTP requests. Branch in `StudyView.vue` (`loadTopicWithRegistry`, lines 119-127) when `topicId.value === FAVORITES_TOPIC_ID`:

```text
#/topics/favorites (cold load)
  |
  +--> 1. Ensure topicsStore.registry is loaded (1 request: topics.json)
  +--> 2. Read targetIds = favoritesStore.favoriteTopicIds
  +--> 3. targetIds.length === 0 --> status 'empty' (0 extra fetches)
  +--> 4. Fetch missing decks in parallel via Promise.allSettled(targetIds)
  |       (skip ids already in topicsStore.topicsById; ignore unknown ids)
  +--> 5. Assemble words[] matching saved wordIds
  |       (silently ignore missing/deleted wordIds)
  +--> 6. Feed reactive words + FAVORITES_TOPIC_ID into useStudySession()
```

### Bug Trap 1: `topicRequestGen` Cancellation (`src/stores/useTopicsStore.ts:30, 73-99`)

`loadTopic()` uses a single `topicRequestGen` counter (lines 30, 74, 84). Calling `topicsStore.loadTopic(id)` concurrently for multiple favorite topics via `Promise.all` **cancels and discards every earlier request except the last one**.

**Fix direction:** Add a dedicated `loadMultipleTopics(ids)` (or `loadTopicsForFavorites(ids)`) action calling `fetchTopicData(fileOrId)` directly and writing each resolved deck into `topicsById.value[id]` without mutating `topicRequestGen`. Set `topicStatus` to `'loading'` --> `'ready'` / `'empty'` / `'error'` (only `'error'` if all fetches fail, or per policy).

### Origin `topicId` Mapping

`useStudySession` indexes by array position (`shuffledOrder` / `sequentialIndex`, `useStudySession.ts:92-99`), so duplicate `word.id` values across different topics do not break traversal. However, toggling favorite on a card inside `#/topics/favorites` requires its **origin `topicId`**, not `'favorites'`.

**Fix direction:** Maintain a lookup map `favoriteOriginByWord = new Map<WordEntry, string>()` (or keyed by deck index) alongside the assembled `words` array in `StudyView.vue`.

### Bug Trap 2: `useStudySession` Reset Watcher (`src/composables/useStudySession.ts:231-241`)

`useStudySession.ts:231-241` watches `[() => toValue(topicId), total]` and **resets `isShuffled`, `shuffledOrder`, `isCompleted`, and re-reads `sequentialIndex` from `progressStore`** whenever `total` changes.

If `words` shrinks immediately when a user unfavorites a card during `#/topics/favorites` study, the card vanishes and shuffle/progress state is wiped. Safer options:
- Snapshot the Favorites deck when entering `#/topics/favorites` (refresh on reload/restart), **or**
- Decouple the watcher so unfavoriting does not reset shuffle mode.

### Empty State & Progress Store

- **`EmptyState.vue` (lines 6-10):** Already accepts optional `title`, `message`, and `actionLabel`. Pass `favorites.empty` copy in `StudyView.vue:86-90, 254-258` when `isFavoritesMode && words.length === 0`.
- **`useProgressStore`:** Passing `FAVORITES_TOPIC_ID` into `useStudySession` automatically persists `progressByTopic['favorites']` (`useStudySession.ts:120-122`). Zero code change needed if persistence is desired.

---

## 6. Favorite Icon Button in `FlashcardItem.vue`

Current structure (`FlashcardItem.vue:52-75`):
- Root `.flashcard` is `<div role="button" tabindex="0" :aria-pressed="isFlipped" @click="handleFlip" @keydown="handleKeydown">`.
- Each face has `<header class="flashcard__header">` (`lines 73-75`, flex `justify-content: space-between` at lines 184-188) containing only `<span class="flashcard__lang">` — the right slot is ready for the favorite button.

### Critical Propagation & Accessibility Pitfalls

- **Nested interactive control (`nested-interactive`):** A `<button>` inside `<div role="button">` is invalid ARIA/HTML. Click handling works with `@click.stop`, and `StudyView.vue:165` already guards `Space`/`Enter` with `matchesSelector(event.target, INTERACTIVE_SELECTOR)`.
- **`FlashcardItem.vue:43-48` (`handleKeydown`) does NOT guard `event.target`:** Pressing `Space`/`Enter` while focused on the favorite button bubbles up to `.flashcard` and flips the card! Must add `@keydown.stop` on the favorite button (or guard `event.target` in `handleKeydown`).
- **Swipe coordination:** Add `@pointerdown.stop` and `@click.stop` on the favorite button so tapping it never starts a swipe drag or flips the card.
- **WCAG 2.1 AA requirements:**
  - Touch target: `min-width: var(--touch-target-min); min-height: var(--touch-target-min);` (`44x44px`, `tokens.css:86`).
  - Semantics: `type="button"`, `:aria-pressed="isFavorite"`, `:aria-label="isFavorite ? t('favorites.remove') : t('favorites.add')"`.
  - Contrast (`>= 3:1` UI): inactive icon via `var(--color-text-muted)` or `var(--color-border-strong)` (`#5c554e` / `#8a8075` on `#ffffff`, `#beb5a8` / `#92887d` on `#221f1c`); active icon via semantic token (e.g., `var(--color-warning)` `#8f5100` light / `#f0b45b` dark, or `var(--color-accent)` `#2557a7` / `#7baef7`), verified against both `--color-surface` and `--color-surface-elevated`.
  - Focus ring: `:focus-visible` outline using `var(--color-focus-ring)`.
- **Props / emits & dual faces:**
  - Props: `isFavorite?: boolean` (default `false`), `showFavorite?: boolean` (default `true` to keep existing tests clean).
  - Emit: `toggleFavorite: []`.
  - Render inside **both** `.flashcard__face--front` and `.flashcard__face--back` headers so users can toggle while viewing either side.

---

## 7. Edge Cases & Open Questions

### Edge Cases
- Corrupt/partial `flashcards:v1:favorites` JSON entry should drop only the malformed entry, not wipe valid favorites.
- Deleted/renamed `topicId` or `wordId` stored in `localStorage` must not crash deck assembly.
- Duplicate `word.id` across distinct topics must still toggle the exact origin `topicId:wordId` entry.
- `favoriteTopicIds` must exclude empty arrays (delete key on removal when empty).

### Open Questions
1. **Unfavorite during `#/topics/favorites` study:** Remove immediately (requires decoupling `useStudySession.ts:231-241`) or snapshot deck until reload/re-entry?
2. **Favorites card visibility in `TopicsView.vue`:** Always visible (`0 cards` when empty) or only when `favoriteCount > 0`?
3. **Favorites card placement:** First card inside `.topics-view__grid` or separate banner above the grid?
4. **Progress persistence for Favorites:** Persist `currentIndex` under `'favorites'` in `flashcards:v1:progress`, or start ephemerally at card 1?
5. **Icon & active color:** Star vs Heart? Amber/gold (`--color-warning` or dedicated `--color-favorite`) vs `--color-accent`?
6. **Stale/deleted word IDs:** Lazy ignore vs pruning on successful topic load & validation?
7. **Cold-load partial failure:** Show remaining loaded topics (graceful degradation) or show `ErrorState` when 1 of N topics fails to fetch?
8. **i18n keys (`src/i18n/messages.ts`):** All 3 locales (`uk`, `en`, `de`) must define `favorites.title`, `favorites.subtitle`, `favorites.add`, `favorites.remove`, `favorites.empty`.

---

## 8. Test Impact

| Test File | Action | Notes |
| --- | --- | --- |
| `tests/unit/useFavoritesStore.spec.ts` | New | Toggle, dedupe, sanitize corrupt entries, empty-key cleanup, quota/`SecurityError` fallback. |
| `tests/unit/useTopicsStore.spec.ts` | Update | Concurrent multi-topic loading without `topicRequestGen` cancellation. |
| `tests/components/FlashcardItem.spec.ts` | Update | Favorite button on both faces, `aria-pressed`, click/`Space`/`Enter`/`pointerdown` do NOT emit `flip`. |
| `tests/components/TopicsView.spec.ts` | Update | Virtual Favorites card count, navigation to `/topics/favorites`. **Existing assertions checking `toHaveLength(3)` on `.topic-card` (lines 103, 147) will break if the Favorites card is always shown.** |
| `tests/components/StudyView.spec.ts` | Update | Cold load fetches ONLY favorited topic IDs, missing/deleted `wordId` ignored, empty Favorites state, origin `topicId` mapping. |
| `tests/unit/i18n.spec.ts` | Check | Lines 50-57 enforce identical key sets across `uk`, `en`, `de` for all new `favorites.*` keys. |
| `tests/unit/validateDataScript.spec.ts` | Update | If `id === 'favorites'` is reserved in `scripts/validate-data.mjs`. |
