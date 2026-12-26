# Tasks: Add Favorites and UX Improvements

Follow **TDD (Red -> Green -> Refactor)** for every behavioral change: write the failing test first, implement the minimal passing code, then refactor cleanly with tests green.

Visual references (Stitch Canvas project `https://stitch.google.com/projects/790202818702654713`): see `design.md` -> **Visual References (Stitch Mockups)** (`node_14678686896354128642`, `node_15538816345162024916`, `node_12578447234899587309`, `node_15169852742392680638`, `node_503116621894775982`).

## 1. Design Tokens & Base CSS

- [ ] 1.1 Update `src/styles/tokens.css`, `src/styles/base.css`, and `DESIGN.md` with scaled typography (`--text-base: 1.0625rem`, `--text-lg: 1.1875rem`, `--text-xl: 1.375rem`, `--text-2xl: 1.625rem`, `--text-3xl: 2.25rem`, `--text-article: 1.25rem`), wider container/card tokens (`--container-max-width: 1240px`, `--card-max-width: 680px`), and `.container` `padding-inline: var(--space-5)` at `@media (min-width: 1024px)`. Verification: `npm run lint && npm run type-check` and confirm `DESIGN.md` matches `tokens.css`.

## 2. Default UI Language (`'uk'` -> `'en'`) & Settings Simplification

- [ ] 2.1 Update `tests/unit/useSettingsStore.spec.ts` (L12, L63, L139) and `tests/components/AppShell.spec.ts` (L109, L111, L159) to assert `'en'` default `uiLang` and English brand/`aria-label`/`html[lang]` (Red). Verification: `npx vitest run tests/unit/useSettingsStore.spec.ts tests/components/AppShell.spec.ts` fails as expected.
- [ ] 2.2 Update `DEFAULT_SETTINGS.uiLang = 'en'` in `src/stores/useSettingsStore.ts` and `useI18n` default parameter to `'en'` in `src/i18n/messages.ts:200`, keeping `SUPPORTED_UI_LANGS` order `['uk', 'en', 'de']` (Green). Verification: `npx vitest run tests/unit/useSettingsStore.spec.ts tests/components/AppShell.spec.ts tests/unit/i18n.spec.ts` passes.
- [ ] 2.3 Update `src/components/settings/SettingsModal.vue` to render `{{ lang.name }}` in all three dropdowns, replace the vertical swap SVG with a horizontal swap SVG on all viewports, and apply `--color-border-strong` to interactive borders; add/update assertions in `tests/components/SettingsModal.spec.ts`. Verification: `npx vitest run tests/components/SettingsModal.spec.ts`.

## 3. Favorites Store, Types, i18n & Data Validation

- [ ] 3.1 Add `FavoritesMap = Record<string, string[]>`, `FAVORITES_TOPIC_ID = 'favorites'`, and `STORAGE_KEYS.FAVORITES = 'flashcards:v1:favorites'` in `src/types/models.ts` and `src/data/storage.ts`, plus `favorites.title`, `favorites.subtitle`, `favorites.add`, `favorites.remove`, `favorites.empty`, and `study.flipHint` across `uk`, `en`, `de` in `src/i18n/messages.ts`. Verification: `npx vitest run tests/unit/i18n.spec.ts`.
- [ ] 3.2 Write `tests/unit/useFavoritesStore.spec.ts` covering toggle, dedupe, `sanitizeFavoritesMap` partial corruption, empty-key deletion, `favoriteCount`/`favoriteTopicIds`, and `SecurityError`/`QuotaExceededError` fallback (Red). Verification: `npx vitest run tests/unit/useFavoritesStore.spec.ts` fails until store exists.
- [ ] 3.3 Implement `src/stores/useFavoritesStore.ts` following Pinia setup store style (Green). Verification: `npx vitest run tests/unit/useFavoritesStore.spec.ts` passes.
- [ ] 3.4 Add reserved `id === 'favorites'` test in `tests/unit/validateDataScript.spec.ts` (Red), then reject `id === 'favorites'` in `scripts/validate-data.mjs` (Green). Verification: `npx vitest run tests/unit/validateDataScript.spec.ts && npm run validate:data`.

## 4. Multi-Topic Cold Load & Virtual Favorites Route

- [ ] 4.1 Add concurrent multi-topic loading tests to `tests/unit/useTopicsStore.spec.ts` verifying no `topicRequestGen` cancellation and graceful partial failure (Red), then add `loadMultipleTopics(ids)` to `src/stores/useTopicsStore.ts` using `Promise.allSettled` and caching into `topicsById` (Green). Verification: `npx vitest run tests/unit/useTopicsStore.spec.ts`.
- [ ] 4.2 Add `persistProgress` option (default `true`) to `src/composables/useStudySession.ts` so `#/topics/favorites` stays ephemeral (always starts at card 1, never writes `'favorites'` to `flashcards:v1:progress`); cover with unit test. Verification: `npx vitest run tests/unit/useStudySession.spec.ts`.
- [ ] 4.3 Update `tests/components/TopicsView.spec.ts` (including existing `toHaveLength(3)` assertions at L103, L147) and `tests/components/TopicCard.spec.ts` (L77 for hover/focus/progress-gated `"Start"` label) (Red), then update `src/views/TopicsView.vue` (always-visible virtual Favorites card first in `.topics-view__grid` + 4-col grid at `>= 1200px`) and `src/components/topics/TopicCard.vue` (Green). Verification: `npx vitest run tests/components/TopicsView.spec.ts tests/components/TopicCard.spec.ts`.
- [ ] 4.4 Update `tests/components/StudyView.spec.ts` covering selective cold load, graceful partial failure, lazy ignore of deleted word IDs, empty Favorites `EmptyState`, origin `topicId` mapping, and mid-session unfavorite snapshot preservation (Red), then implement the `#/topics/favorites` branch in `src/views/StudyView.vue` (Green). Verification: `npx vitest run tests/components/StudyView.spec.ts`.

## 5. Study Controls, Chrome Contrast, FlashcardItem Star & Swipes

- [ ] 5.1 Update `src/components/layout/AppHeader.vue`, `src/components/study/DirectionToggle.vue`, and `src/components/study/StudyControls.vue` for `--color-border-strong` borders, `--color-surface-muted` disabled button surface, horizontal swap SVG in `DirectionToggle.vue`, desktop `var(--text-base)` button font, and 2-row `< 480px` `StudyControls` grid (`Previous`/`Next` top `1fr 1fr`, `Shuffle` bottom `1 / -1`); update `tests/components/StudyControls.spec.ts` as needed. Verification: `npx vitest run tests/components/StudyControls.spec.ts`.
- [ ] 5.2 Add tests in `tests/components/FlashcardItem.spec.ts` for dual-face Star favorite button (`aria-pressed`, `@click.stop`/`@keydown.stop`/`@pointerdown.stop` preventing flip), `study.flipHint` copy, synthetic `.trigger('click')` flip, Pointer Events swipe lock/threshold (`|dx| > 10`, `|dx| > |dy| * 1.2`, `60px`), click suppression after swipe, `prefers-reduced-motion` visual offset suppression, and `.flashcard` vs `.flashcard__inner` transform isolation (Red). Verification: `npx vitest run tests/components/FlashcardItem.spec.ts` fails before implementation.
- [ ] 5.3 Implement dual-face Star button, desktop scaling (`min-height: 360px`, `.flashcard__text: 2.75rem`, bold `--text-article`), `--color-border-strong`, `study.flipHint` footer, and Pointer Events swipe handling in `src/components/study/FlashcardItem.vue`, wiring `swipe-left`/`swipe-right` and `toggleFavorite` in `src/views/StudyView.vue` with `overflow-x: hidden` and flexible card-to-controls spacing (flex column + minimum `gap` + `margin-top: auto` on mobile controls, no hardcoded pixel spacer) on `.study-view__stage` (Green). Verification: `npx vitest run tests/components/FlashcardItem.spec.ts tests/components/StudyView.spec.ts`.

## 6. E2E Tests & Full Verification

- [ ] 6.1 Update `tests/e2e/flashcards.spec.ts` for default English UI copy (L196-377), 2-row `StudyControls` layout at `375px` (L380-455), WCAG border/contrast checks (L458-548), `prefers-reduced-motion` `.flashcard__inner` transform check (L550-576), and Favorites / swipe end-to-end flows. Verification: `npm run test:e2e`.
- [ ] 6.2 Run full verification suite from repo root. Verification: `npm run lint && npm run type-check && npm run test && npm run validate:data && npm run test:e2e`.

## Workflow follow-up

- Sync delta specs and archive `add-favorites-and-ux-improvements` after implementation and verification complete.
