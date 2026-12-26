# 02 — UX Tokens, Layout Hierarchy & Mobile Swipes

Exploration findings covering design token contrast auditing, layout/hierarchy target updates, swap glyph consistency, desktop card scaling, and Pointer Events mobile swipe navigation.

---

## 1. Design Token & WCAG Contrast Audit (`src/styles/tokens.css`, `src/styles/base.css`, `DESIGN.md`)

| Token | Exists? | Current Value (Light / Dark) | Contrast / Status |
| --- | --- | --- | --- |
| `--color-surface-muted` | Yes (`tokens.css:6,98`, `DESIGN.md:11,26`) | `#f1ece3` / `#2e2a25` | Used in pills, hover states, secondary button (`base.css:107`). |
| `--color-border` | Yes (`tokens.css:13,105`, `DESIGN.md:14,29`) | `#ddd5c7` / `#3d3731` | **1.46:1** on `#fff` / **1.40:1** on `#221f1c` — **fails WCAG 3:1 UI boundary**. |
| `--color-border-strong` | Yes (`tokens.css:14,106`, `DESIGN.md:15,30`) | `#8a8075` / `#92887d` | **3.87:1** on `#fff` (`3.59:1` on `#f9f6f0`) / **4.72:1** on `#221f1c` — **passes 3:1**. |
| `--color-text-muted` | Yes (`tokens.css:10,102`, `DESIGN.md:13,28`) | `#5c554e` / `#beb5a8` | **7.33:1** on `#fff` (`6.23:1` on `#f1ece3`) / **8.09:1** on `#221f1c` (`7.03:1` on `#2e2a25`). |
| `--color-article-der/die/das` | Yes (`tokens.css:29-34,121-126`, `DESIGN.md:43-45`) | Light: `#1e56a0`/`#ebf2fc` (**6.44:1**), `#a82848`/`#fcecef` (**6.00:1**), `#1b6e47`/`#eaf6f0` (**5.62:1**); Dark: **6.88:1**, **6.47:1**, **7.42:1** | All pass WCAG AA 4.5:1. |
| `--text-article` | **No** (0 matches in `src/`, `tests/`, `DESIGN.md`) | Currently `.flashcard__article` uses `--text-sm` (`0.875rem`) | **Target:** Add `--text-article: 1.25rem`. |
| `--text-xs..--text-3xl` | Yes (`tokens.css:40-46`) | `0.75rem`, `0.875rem`, `1rem`, `1.125rem`, `1.25rem`, `1.5rem`, `2rem` | No `--text-4xl` exists yet. |
| `--card-max-width` / `--container-max-width` | Yes (`tokens.css:87-88`) | `560px` / `960px` | Used in `StudyView.vue:314`, `FlashcardItem.vue:136`, `base.css:40`. **Target:** `680px` / `1240px`. |

**Notes:**
- `DESIGN.md` mirrors `src/styles/tokens.css`; any new or updated tokens must stay synchronized there.
- `src/styles/base.css:106-110` already uses `--color-border-strong` for `.feedback-state__button--secondary`, whereas study, header, and modal buttons still use `--color-border`.

---

## 2. Current vs. Target Component Diff Table

| File & Lines | Current State | Target / Gap |
| --- | --- | --- |
| `src/views/TopicsView.vue:123-141` | Grid `1fr` --> `>= 640px: repeat(2, 1fr)` --> `>= 1024px: repeat(3, 1fr)` inside `--container-max-width: 960px` (`928px` inner, ~`296px` per card). | Expand `--container-max-width` to `1240px` for roomier 3-column desktop cards. |
| `src/components/topics/TopicCard.vue:50,77-87,182-187` | `actionLabel = hasResume ? t('topics.continue') : t('topics.start')`; rendered unconditionally inside `.topic-card__footer`. | Target removes/hides `"Start"` when `savedIndex === 0`. **Conflict:** `tests/components/TopicCard.spec.ts:77` asserts `MESSAGES.en['topics.start']`. |
| `src/components/layout/AppHeader.vue:124-137` | `.app-header__settings-btn` uses `border: 1px solid var(--color-border)`, `font-size: var(--text-sm)`. | Low `1.46:1 / 1.40:1` border contrast; upgrade to `--color-border-strong`. |
| `src/components/study/DirectionToggle.vue:42-57,72-76` | `border: 1px solid var(--color-border)`, `font-size: var(--text-sm)`; **vertical** swap SVG path (`M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4`) alongside horizontal arrow text (`:38`). | Upgrade border to `--color-border-strong`; replace vertical SVG with horizontal swap glyph (`<->`). Same vertical SVG exists in `SettingsModal.vue:261-266`. |
| `src/components/study/StudyControls.vue:124,146,158,166-169,174` | Mobile `font-size: var(--text-sm)`, `>= 480px: var(--text-base)`; secondary & toggle use `--color-border`; disabled secondary uses `opacity: 0.45` only; single-row at `375px`. | Upgrade borders to `--color-border-strong`; improve disabled state clarity (muted surface + explicit border/color); **target 2-row grid below `480px`**. **Conflict:** `tests/e2e/flashcards.spec.ts:380-455` checks single-row alignment at `375px`. |
| `src/components/study/FlashcardItem.vue:150,172,226,249,303` | `.flashcard__inner min-height: 320px`; `.flashcard__face border: 1px solid var(--color-border)`; `.flashcard__article font-size: var(--text-sm)`; `.flashcard__text font-size: var(--text-3xl)` (`2rem`); `.flashcard__hint font-size: var(--text-xs)` (`0.75rem`). | Target: `--card-max-width: 680px`, `--text-article: 1.25rem`, desktop `min-height: 360px`, desktop `.flashcard__text: 2.75rem`, stronger face border (`--color-border-strong`). Footer hint currently reuses `t('study.flip')` (same key as `:aria-label` at `:61`) — add dedicated `study.flipHint` / `study.swipeHint` key. |

---

## 3. `FlashcardItem.vue` Existing Mechanics to Preserve

- **Article badge (`:87-93, 220-244`):** `der`/`die`/`das` pills already pass WCAG AA contrast in both themes.
- **Footer hint i18n (`:61, :126`, `src/i18n/messages.ts:19,60,97,134`):** Both `:aria-label` and `.flashcard__hint` currently use `'study.flip'`. Adding a separate hint key keeps `aria-label` concise and avoids breaking `tests/unit/i18n.spec.ts:33,37` (remember to add to all 3 locales: `uk`, `en`, `de`).
- **Zero-flash reset (`StudyView.vue:58-78`, `useStudySession.ts:104-118`, `FlashcardItem.vue:56,159-162`):** `stepCard(delta)` invokes `resetFlipWithoutFlash()`, setting `suppressFlipTransition = true` + `isFlipped = false` synchronously and clearing after **double `requestAnimationFrame`**. `.flashcard.no-transition` disables transitions on both `.flashcard__inner` and `.flashcard__face`.
- **Reduced motion (`FlashcardItem.vue:306-339`):** Disables 3D rotation and falls back to opacity cross-fade (`--transition-fast`) with `pointer-events` gating on the hidden face.

---

## 4. Pointer Events Swipe Design (`FlashcardItem.vue` & `StudyView.vue`)

### Gesture State Machine & Thresholds

```text
pointerdown
  |
  +--> Ignore if non-primary mouse button (pointerType === 'mouse' && button !== 0)
  +--> Ignore if target is nested interactive child (closest(...) !== currentTarget)
  +--> Reset didSwipe = false; record startX, startY, activePointerId
  |
pointermove
  |
  +--> dx = clientX - startX, dy = clientY - startY
  +--> Lock horizontal drag ONLY when:
  |      !isDragging && |dx| > 10 && |dx| > |dy| * 1.2
  |      --> set didSwipe = true, setPointerCapture(pointerId)
  +--> If vertical dominates (|dy| > |dx|), abort so native pan-y scroll proceeds
  +--> While locked, update dragOffsetX = dx (with optional 0.3x rubber-band at boundary)
  |
pointerup
  |
  +--> If isDragging && |dx| >= 60:
  |      dx < 0 --> emit 'swipe-left'  (session.next())
  |      dx > 0 --> emit 'swipe-right' (session.previous())
  +--> Reset isDragging = false, dragOffsetX = 0
  |
pointercancel / pointerleave (when not captured)
  |
  +--> Reset tracking state, dragOffsetX = 0 (no emit)
  |
click
  |
  +--> If didSwipe === true: reset didSwipe = false, return (suppress flip!)
  +--> Otherwise (including synthetic .trigger('click')): emit 'flip'
```

### CSS & Child-Element Guardrails

- Set `touch-action: pan-y;` on `.flashcard` so vertical page scrolling stays native while horizontal drags emit pointer events.
- Guard interactive children (upcoming favorite button, links, inputs):
  ```ts
  const interactive = target.closest('button, a[href], input, select, textarea, [role="button"]');
  if (interactive && interactive !== event.currentTarget) return;
  ```
  The favorite button should also use `@pointerdown.stop` and `@click.stop`.
- Track `activePointerId` to ignore multi-touch interference.

### Transform Composition & `prefers-reduced-motion`

- **Critical constraint:** Do **not** apply `transform: translateX(...)` directly to `.flashcard__inner`. That both clobbers `.flashcard.is-flipped .flashcard__inner { transform: rotateY(180deg); }` and breaks `tests/e2e/flashcards.spec.ts:550-576`, which asserts `.flashcard__inner` has `transform === 'none'` under `prefers-reduced-motion: reduce`.
- **Safe placement:** Apply `translateX(${dragOffsetX}px)` on `.flashcard` itself (or an outer wrapper), with `transition: none` while dragging and a snap-back transition on release.
- **Reduced motion:** Gate visual translation with `window.matchMedia('(prefers-reduced-motion: reduce)').matches` (or CSS override `.flashcard { transform: none !important; }`). Keep gesture tracking active so `>= 60px` swipes still emit `swipe-left` / `swipe-right`.

### Session Bounds & Zero-Flash Integration

- `session.next()` on the last card transitions to `SessionComplete` (`useStudySession.ts:172-175`).
- `session.previous()` on card 1 (`currentIndex === 0`) is a no-op (`useStudySession.ts:167-169`); snapping `dragOffsetX` back to `0` (optionally with `dx * 0.3` rubber-band resistance when `!canGoPrevious`) provides clear feedback.
- Both `session.next()` and `session.previous()` call `resetFlipWithoutFlash()` (`useStudySession.ts:170`), so swiping while flipped automatically reuses the double-rAF zero-flash reset.

---

## 5. Overflow & Test Impact Inventory

| Test File & Lines | Current Assertion / Behavior | Impact |
| --- | --- | --- |
| `tests/components/TopicCard.spec.ts:77` | Asserts `expect(withoutSaved.text()).toContain(MESSAGES.en['topics.start'])`. | **Breaks** if `"Start"` is removed/hidden when `savedIndex === 0`. |
| `tests/unit/i18n.spec.ts:33,37,50-57` | Asserts `study.flip` returns localized value; enforces identical key sets across `uk`/`en`/`de`. | Any new `study.flipHint` / `study.swipeHint` key must be added to all 3 locales. |
| `tests/components/FlashcardItem.spec.ts:107-116` | Tests `click`, `Space`, `Enter` emit `flip`. | Swipe logic must NOT break synthetic `.trigger('click')` (where no `pointerdown` fired first). |
| `tests/e2e/flashcards.spec.ts:380-455` | Checks zero horizontal overflow, `>= 44x44px` touch targets, `face.scrollHeight <= face.clientHeight + 2`, and **`StudyControls` single-row alignment at `375px`**. | Dragging with `translateX` needs `overflow-x: hidden` on `.study-view__stage` (or clipped swipe travel) so `scrollWidth <= innerWidth`. Single-row assertion **conflicts** with target 2-row `< 480px` grid. |
| `tests/e2e/flashcards.spec.ts:458-548` | Checks WCAG text contrast on key elements (does NOT currently check border or article badge contrast). | Consider adding border/article assertions once tokens update. |
| `tests/e2e/flashcards.spec.ts:550-576` | Asserts `.flashcard__inner` keeps `transform === 'none'` and `transitionDuration === '0s'` under `prefers-reduced-motion: reduce`. | Requires keeping swipe `translateX` **off** `.flashcard__inner`. |

---

## 6. Open Questions

1. **Swipe-left on last card & pointer types:** Should swipe-left on the last card trigger `SessionComplete` (matching `Next`/`ArrowRight`) or stay on the last card? Should desktop mouse-drag trigger swipes, or only `touch`/`pen` pointers?
2. **Swap icon glyph (`DirectionToggle.vue` & `SettingsModal.vue`):** Horizontal swap SVG (`<->`) on all viewports, or keep vertical on mobile stacked layout in `SettingsModal.vue` and switch to horizontal at `>= 640px`?
3. **Footer hint copy:** Keep `study.flip` as `:aria-label` and add `study.flipHint` / `study.swipeHint` — what exact wording for `uk`/`en`/`de`?
4. **Overflow clipping vs focus ring:** Confirm `overflow-x: hidden` on `.study-view__stage` will not clip `outline-offset: 2px` focus rings on `.flashcard` and `.study-controls__btn`.
5. **Test contract for `TopicCard` "Start" removal:** Update `tests/components/TopicCard.spec.ts:77` when hiding `"Start"` at `savedIndex === 0` (and confirm whether any `topic-catalog` spec wording should be updated).
