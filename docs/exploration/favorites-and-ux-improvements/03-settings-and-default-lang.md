# 03 — Settings Modal Simplification & Default UI Language (`'uk'` --> `'en'`)

Exploration findings for simplifying `SettingsModal.vue` and changing `DEFAULT_SETTINGS.uiLang` from `'uk'` to `'en'`.

---

## 1. Confirmed Requirements

- **Dropdown option text (`SettingsModal.vue`):** Render `{{ lang.name }}` (`"English"`, `"German"`, `"Ukrainian"`) instead of `{{ lang.nativeName }} ({{ lang.name }})`. This is confirmed by the user — **not** an open question.
- **Default UI language (`useSettingsStore.ts`):** Change `DEFAULT_SETTINGS.uiLang` from `'uk'` to `'en'`.

---

## 2. Current `SettingsModal.vue` Audit (`src/components/settings/SettingsModal.vue`)

| Element | Lines | Current Implementation | Gap / Target |
| --- | --- | --- | --- |
| Source language select (`#settings-source-lang`) | L230-243 | Renders `{{ lang.nativeName }} ({{ lang.name }})` (L241). Options from `topicsStore.registry?.supportedLanguages`, fallback `DEFAULT_LANGUAGES` (L16-20). | Confirmed target: `{{ lang.name }}`. |
| Target language select (`#settings-target-lang`) | L278-291 | Renders `{{ lang.nativeName }} ({{ lang.name }})` (L289). | Confirmed target: `{{ lang.name }}`. |
| UI language select (`#settings-ui-lang`) | L302-315 | Renders `{{ lang.nativeName }} ({{ lang.name }})` (L313). Options from `SUPPORTED_UI_LANGS` mapped at L47-56. | Confirmed target: `{{ lang.name }}`. |
| Swap button (`data-testid="settings-swap-btn"`) | L246-269 | Inline `20x20` SVG with **vertical** double-arrow path (`M7 16V4m0 0-4 4m4-4 4 4M17 8v12m0 0 4-4m-4 4-4-4`, L262) even on desktop (`>= 640px`) where `.settings-modal__pair` is a 3-column horizontal grid (L512-514). No rotation media query exists. | Use horizontal `<->` arrow on desktop (see Open Questions for mobile). |
| Title (`.settings-modal__title`) | L376-381 | `var(--text-xl)`, `var(--weight-semibold)`, `var(--leading-tight)`. | Keep aligned with design tokens. |
| Labels (`.settings-modal__label`) | L419-423 | `var(--text-sm)`, `var(--weight-medium)`, `var(--color-text-muted)`. | Passes AA contrast (`7.33:1` light / `8.09:1` dark). |
| Selects (`.settings-modal__select`) | L425-439 | `1px solid var(--color-border)`, `var(--radius-md)`, `var(--color-surface-elevated)`, `var(--text-base)`, height `var(--touch-target-min)` (`44px`), `text-overflow: ellipsis`. | Border contrast candidate (`--color-border-strong`). |
| Close / swap buttons | L383-397, L441-456 | `1px solid var(--color-border)`, `var(--radius-md)`, `var(--color-surface-elevated)`. | Border contrast candidate (`--color-border-strong`). |
| Theme buttons | L467-497 | 3-column grid, `var(--text-sm)`, `var(--weight-medium)`; active uses `var(--color-accent)` + `var(--color-accent-text)`. | No change required unless borders updated. |
| Dialog width & sheet layout | L354-367, L505-510 | Mobile: full-width bottom sheet (`border-top: 1px solid var(--color-border)`, `border-radius: var(--radius-xl) var(--radius-xl) 0 0`). Desktop (`>= 640px`): `max-width: 30rem`, full `border: 1px solid var(--color-border)`, `border-radius: var(--radius-xl)`, `padding: var(--space-6)`. | Review `max-width: 30rem` if dropdown labels become shorter with `{{ lang.name }}`. |

---

## 3. `DEFAULT_SETTINGS` & Restoration Logic

Files: `src/stores/useSettingsStore.ts`, `src/data/storage.ts`.

- **`DEFAULT_SETTINGS` (`useSettingsStore.ts:16-21`):**
  ```ts
  { sourceLang: 'de', targetLang: 'uk', uiLang: 'uk', theme: 'system' }
  // Target:
  { sourceLang: 'de', targetLang: 'uk', uiLang: 'en', theme: 'system' }
  ```
- **First-load vs. returning user (`useSettingsStore.ts:80-83`, `storage.ts:9-29`):**
  - `readStorage(STORAGE_KEYS.SETTINGS, null)` returns `null` when the key is missing, empty, throws, or fails `JSON.parse`.
  - `sanitizeSettings(raw, supportedLanguages)` (L48-73):
    - If `raw` is not a plain non-array object, returns `{ ...DEFAULT_SETTINGS }`.
    - Otherwise validates each field independently:
      - `uiLang` via `isSupportedUiLang(record.uiLang)` (fallback: `DEFAULT_SETTINGS.uiLang`)
      - `theme` via `isSupportedTheme` (fallback: `'system'`)
      - `sourceLang` / `targetLang` via `normalizeStudyLang` (if equal, resets both to defaults)
  - Returning users with a valid persisted `uiLang` (e.g., `'uk'` or `'de'`) **keep their saved value**.

---

## 4. Specs & Documentation Check

| File | Finding | Conflict? |
| --- | --- | --- |
| `openspec/specs/settings-persistence/spec.md` (L27) | Specifies `sourceLang`/`targetLang` default `de` --> `uk` and lists supported UI languages `('uk', 'en', 'de')`. Does **not** mandate `'uk'` as default `uiLang`. | **No** |
| `openspec/changes/archive/2026-12-22-build-flashcards-app/tasks.md` (L139) | Mentions `uiLang: 'uk'` (historical archived change, read-only). | No (archive) |
| `AGENTS.md` / `GEMINI.md` / `CLAUDE.md` / `README*.md` / `DESIGN.md` | No contradiction on default `uiLang`. | **No** |
| `index.html` (L2, L6) | Already has `<html lang="en">` and `<title>Flashcards</title>`, which previously conflicted with initial `uiLang: 'uk'` until Vue mounted. | **Fixed** by `'en'` default |

---

## 5. Complete Impacted Test Inventory

### Tests That Will Fail When `DEFAULT_SETTINGS.uiLang` Becomes `'en'`

| File | Line(s) | Current Assertion |
| --- | --- | --- |
| `tests/unit/useSettingsStore.spec.ts` | L12 | `expect(store.uiLang).toBe('uk')` (empty storage default) |
| `tests/unit/useSettingsStore.spec.ts` | L63 | `expect(store.uiLang).toBe('uk')` (invalid `uiLang: 'it'` fallback) |
| `tests/unit/useSettingsStore.spec.ts` | L139 | `persisted` `toEqual({ sourceLang: 'uk', targetLang: 'de', uiLang: 'uk', theme: 'system' })` |
| `tests/components/AppShell.spec.ts` | L109 | `expect(homeLink.text()).toContain('Картки слів')` (default brand text) |
| `tests/components/AppShell.spec.ts` | L111 | `wrapper.find('button[aria-label="Налаштування"]')` (default `aria-label`) |
| `tests/components/AppShell.spec.ts` | L159 | `expect(document.documentElement.lang).toBe('uk')` (initial `html[lang]`) |
| `tests/e2e/flashcards.spec.ts` | L196-197 | `'Назад'`, `'Далі'` |
| `tests/e2e/flashcards.spec.ts` | L238, L241, L244, L251 | `'Завершити'`, `'Набір завершено!'`, `'Почати спочатку'`, `'Теми'` |
| `tests/e2e/flashcards.spec.ts` | L262 | `'Теми'` |
| `tests/e2e/flashcards.spec.ts` | L306, L313, L316, L320, L326 | `'Далі'`, `'Перемішати'`, `'Перемішано'` |
| `tests/e2e/flashcards.spec.ts` | L331, L335 | Test title `(uk -> en -> de)` & initial heading `'Теми'` |
| `tests/e2e/flashcards.spec.ts` | L372, L377 | `'До тем'`, `'Теми'` |

### Unaffected Tests

- `tests/components/TopicCard.spec.ts:54` (explicitly calls `setUiLang('uk')`)
- `tests/components/FeedbackStates.spec.ts:16` (explicitly passes `uk` prop)
- `tests/components/StudyControls.spec.ts`, `tests/components/StudyView.spec.ts`, `tests/components/FlashcardItem.spec.ts`
- `tests/components/SettingsModal.spec.ts` (checks option `value`, not label text; no existing test asserts `"nativeName (name)"`)

---

## 6. Edge Cases & Open Questions

### Edge Cases
- **Partial/corrupt stored settings missing `uiLang`:** `sanitizeSettings` falls back to `DEFAULT_SETTINGS.uiLang`, so returning users with a partial object lacking `uiLang` will switch from `'uk'` to `'en'`.
- **`useI18n` default parameter (`src/i18n/messages.ts:200`):** Still defaults `uiLang = 'uk'` when called with no argument, even though its internal fallback for unsupported locales is `'en'` (L189, L203). Update the default parameter to `'en'` for consistency.
- **`document.documentElement.lang` (`src/App.vue:51-57`):** Updates immediately on mount/change; `'en'` now matches `index.html:2`.
- **`document.title`:** Not dynamically updated anywhere when `uiLang` changes; remains static `'Flashcards'` from `index.html:6`.

### Open Questions
1. **`settings-swap-btn` SVG:** Switch to horizontal `<->` everywhere, or keep vertical on mobile stacked layout (`< 640px`) and rotate/swap to horizontal at `>= 640px`?
2. **`SUPPORTED_UI_LANGS` ordering (`src/i18n/messages.ts:5`):** Keep `['uk', 'en', 'de']` order as-is or reorder `'en'` first to match the new default?
3. **`document.title`:** Leave static `'Flashcards'` or localize when `uiLang` changes?
