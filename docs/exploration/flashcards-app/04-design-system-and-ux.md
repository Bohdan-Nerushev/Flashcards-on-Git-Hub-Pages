# Design System, Visual Concept, and UX Decisions

This document defines the visual language, color tokens, typography, flashcard motion design, responsive layouts, and accessibility standards for the Flashcards web application.

All decisions are tailored for Vanilla CSS with CSS Custom Properties (zero CSS framework dependencies) and a calm, distraction-free study experience.

---

## 10. Design Concept & UX Decisions

### 10.1 Visual Style & Aesthetic Direction

- **Tone:** Modern minimalist, calm, and study-focused. The interface stays quiet so vocabulary words remain the unmistakable focal point.
- **Whitespace & Hierarchy:** Generous margins around the active flashcard and between `TopicCard` items reduce cognitive fatigue during long review sessions.
- **Surface Language:** Soft neutral canvas (`--color-bg`) paired with crisp elevated card surfaces (`--color-surface`), subtle `1px` hairline borders (`--color-border`), and gentle shadows rather than heavy gradients or bright gamification chrome.
- **Consistency:** Shared spacing scale (`4px` base unit: `8px`, `12px`, `16px`, `24px`, `32px`), consistent border radii (`8px` controls, `12px` topic cards, `16px` flashcard), and unified focus/hover states across all components.

---

### 10.2 Color Palette & CSS Custom Properties

The palette supports **Light** and **Dark** themes controlled via `data-theme="light" | "dark"` on `<html>` (with `system` deferring to `@media (prefers-color-scheme: dark)`).

All foreground/background pairs are chosen to meet or exceed **WCAG 2.1 AA** contrast (`>= 4.5:1` for normal text, `>= 3:1` for large text and UI borders/controls).

#### Core Theme Tokens

| Token | Light Mode | Dark Mode | Usage & Contrast Notes |
| :--- | :--- | :--- | :--- |
| `--color-bg` | `#F7F8FA` | `#0F141B` | Page canvas background. |
| `--color-surface` | `#FFFFFF` | `#18202A` | `TopicCard`, `FlashcardItem`, `SettingsModal` surface. |
| `--color-surface-subtle` | `#EEF1F6` | `#222C3A` | Secondary buttons, language badges, hover fills. |
| `--color-text-primary` | `#161B22` | `#F0F4F8` | Primary headings, flashcard terms (`> 13:1` contrast). |
| `--color-text-secondary` | `#525E6E` | `#9AA7B8` | Descriptions, examples, notes, counters (`>= 5.5:1`). |
| `--color-accent` | `#2563EB` | `#60A5FA` | Primary actions, active toggles, focus rings, progress fill. |
| `--color-accent-hover` | `#1D4ED8` | `#93C5FD` | Hover state for primary buttons/links. |
| `--color-accent-text` | `#FFFFFF` | `#0B1220` | Text rendered on top of `--color-accent`. |
| `--color-border` | `#D8E0EA` | `#2D3A4B` | Card borders, dividers, input outlines. |
| `--color-error` | `#C81E1E` | `#F87171` | `ErrorState` icons, error text, validation alerts. |
| `--color-error-bg` | `#FEF2F2` | `#2B1519` | Subtle tinted surface for error callouts. |

#### Optional German Gender-Article Accent Hints

When displaying German nouns with an optional `article` (`der`, `die`, `das`), subtle pill styling can reinforce grammatical gender memory without overpowering the card:

| Token | Light Mode Text / Tint | Dark Mode Text / Tint | Gender |
| :--- | :--- | :--- | :--- |
| `--color-gender-m` / `--color-gender-m-bg` | `#1D4ED8` / `#EFF6FF` | `#93C5FD` / `#172554` | Masculine (`der`) |
| `--color-gender-f` / `--color-gender-f-bg` | `#BE185D` / `#FDF2F8` | `#F9A8D4` / `#4A1230` | Feminine (`die`) |
| `--color-gender-n` / `--color-gender-n-bg` | `#047857` / `#ECFDF5` | `#6EE7B7` / `#0A2E24` | Neuter (`das`) |

> **Accessibility Rule:** Color is strictly a secondary cue. The article text (`der`, `die`, `das`) is always rendered explicitly, and every text/tint pair maintains `>= 4.5:1` contrast.

#### Example CSS Token Structure

```css
:root {
  --color-bg: #f7f8fa;
  --color-surface: #ffffff;
  --color-surface-subtle: #eef1f6;
  --color-text-primary: #161b22;
  --color-text-secondary: #525e6e;
  --color-accent: #2563eb;
  --color-accent-hover: #1d4ed8;
  --color-accent-text: #ffffff;
  --color-border: #d8e0ea;
  --color-error: #c81e1e;
  --color-error-bg: #fef2f2;
  --shadow-card: 0 4px 16px rgba(15, 23, 42, 0.06);
}

[data-theme="dark"] {
  --color-bg: #0f141b;
  --color-surface: #18202a;
  --color-surface-subtle: #222c3a;
  --color-text-primary: #f0f4f8;
  --color-text-secondary: #9aa7b8;
  --color-accent: #60a5fa;
  --color-accent-hover: #93c5fd;
  --color-accent-text: #0b1220;
  --color-border: #2d3a4b;
  --color-error: #f87171;
  --color-error-bg: #2b1519;
  --shadow-card: 0 6px 20px rgba(0, 0, 0, 0.35);
}
```

---

### 10.3 Typography & Scale

- **Font Stack:** `'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`
  - Uses native system sans-serif by default for instant first paint on GitHub Pages with zero external font blocking or layout shift; `Inter` can optionally be self-hosted later if desired.
- **Cyrillic & Latin Coverage:** System fonts on Linux, macOS, Windows, iOS, and Android provide complete Cyrillic (`uk`) and Latin diacritic (`ä, ö, ü, ß`) glyph coverage out of the box.

| Element | Size | Weight | Line Height | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Flashcard Front Term (`text`)** | `clamp(1.75rem, 4vw, 2.5rem)` | `700` | `1.2` | Centered, wraps cleanly for long German compounds (`overflow-wrap: break-word`). |
| **Flashcard Back Translation** | `clamp(1.5rem, 3.5vw, 2.125rem)` | `600` | `1.25` | Clear visual parity with front term. |
| **Article & Plural Metadata** | `1rem` (`16px`) | `500` | `1.4` | Article styled as subtle pill; plural muted below term. |
| **Example Sentence & Notes** | `0.9375rem` (`15px`) | `400` | `1.55` | `--color-text-secondary`, max-width `46ch` for comfortable reading. |
| **Page Title (`h1`)** | `clamp(1.375rem, 2.5vw, 1.75rem)` | `700` | `1.25` | Used in `TopicsView` and `StudyView`. |
| **TopicCard Title (`h2`)** | `1.125rem` (`18px`) | `600` | `1.3` | Scannable hierarchy on `#/`. |
| **UI Controls & Badges** | `0.875rem` (`14px`) | `500` | `1.2` | Counter (`5 / 30`) uses `font-variant-numeric: tabular-nums` to prevent horizontal jitter. |

---

### 10.4 Flashcard Styling, 3D Flip Animation & Transition Safety

#### Card Dimensions and Styling

- Centered stage with `max-width: 600px; width: 100%;` and `min-height: 320px` on desktop (`min-height: 260px` on mobile).
- Generous internal padding (`24px` mobile, `36px` desktop), `border-radius: 16px`, `border: 1px solid var(--color-border)`, and `box-shadow: var(--shadow-card)`.
- Subtle hover elevation on pointer devices (`@media (hover: hover)`) to reinforce clickability.

#### 3D Flip Mechanics

```css
.flashcard-scene {
  perspective: 1000px;
}

.flashcard-inner {
  position: relative;
  width: 100%;
  min-height: 320px;
  transform-style: preserve-3d;
  transition: transform 0.4s cubic-bezier(0.22, 1, 0.36, 1);
}

.flashcard-inner.is-flipped {
  transform: rotateY(180deg);
}

.flashcard-inner.no-transition {
  transition: none;
}

.flashcard-face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.flashcard-face--back {
  transform: rotateY(180deg);
}
```

- **Mobile Safari / WebKit Reliability:** Including `-webkit-backface-visibility: hidden` and avoiding nested `overflow: hidden` on the 3D wrapper prevents flickering and z-fighting on iOS Safari.

#### `prefers-reduced-motion` Fallback

Learners with motion sensitivity must never be forced through 3D rotations:

```css
@media (prefers-reduced-motion: reduce) {
  .flashcard-inner,
  .flashcard-inner.is-flipped {
    transform: none;
    transition: none;
  }

  .flashcard-face--back {
    transform: none;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.15s ease;
  }

  .flashcard-inner.is-flipped .flashcard-face--front {
    opacity: 0;
    pointer-events: none;
  }

  .flashcard-inner.is-flipped .flashcard-face--back {
    opacity: 1;
    pointer-events: auto;
  }
}
```

#### Flip-Reset Strategy (Preventing Translation Flash)

When navigating to another card (`Next`, `Previous`, `Shuffle`, or `DirectionToggle`) while `isFlipped` is `true`:

1. Add `.no-transition` to `.flashcard-inner`.
2. Set `isFlipped = false` and update the active card data in the same tick.
3. Remove `.no-transition` on the next `requestAnimationFrame`.

This snaps the card instantaneously to the front face before the browser paints the new word, eliminating any accidental flash of the next card's back side.

---

### 10.5 Page Layout & Composition (Plain ASCII Wireframes)

#### Topics View (`#/`) -- Desktop (`> 1024px`)

```text
+-------------------------------------------------------------------------+
|  AppHeader                                                              |
|  [ Flashcards ]                                         [ Settings ]    |
+-------------------------------------------------------------------------+
|                                                                         |
|  Topics                                                                 |
|  Choose a vocabulary set to start or resume studying.                   |
|                                                                         |
|  +----------------------+ +----------------------+ +------------------+ |
|  | Everyday Basics      | | Food & Kitchen       | | Travel & City    | |
|  | Common greetings and | | Essential meals and  | | Directions,      | |
|  | daily expressions.   | | cooking vocabulary.  | | tickets, hotels. | |
|  |                      | |                      | |                  | |
|  | [24 words]           | | [30 words]           | | [18 words]       | |
|  | Resume: 5 / 24       | |                      | | Resume: 12 / 18  | |
|  +----------------------+ +----------------------+ +------------------+ |
|                                                                         |
+-------------------------------------------------------------------------+
```

#### Topics View (`#/`) -- Mobile (`< 640px`)

```text
+----------------------------------+
| [ Flashcards ]      [ Settings ] |
+----------------------------------+
| Topics                           |
|                                  |
| +------------------------------+ |
| | Everyday Basics              | |
| | Common greetings and daily   | |
| | expressions.                 | |
| | [24 words]    Resume: 5 / 24 | |
| +------------------------------+ |
|                                  |
| +------------------------------+ |
| | Food & Kitchen               | |
| | Essential meals and cooking  | |
| | vocabulary.                  | |
| | [30 words]                   | |
| +------------------------------+ |
+----------------------------------+
```

#### Study View (`#/topics/:topicId`) -- Desktop (`> 1024px`)

```text
+-------------------------------------------------------------------------+
|  [ Flashcards ]                                         [ Settings ]    |
+-------------------------------------------------------------------------+
|                                                                         |
|  [<-- Topics]   Food & Kitchen              [DE -> UA]   [Shuffle: Off] |
|                                                                         |
|                 +-------------------------------------+                 |
|                 |  DE                                 |                 |
|                 |                                     |                 |
|                 |            [der] Tisch              |                 |
|                 |          Pl.: die Tische            |                 |
|                 |                                     |                 |
|                 |      Click or press Space to flip   |                 |
|                 +-------------------------------------+                 |
|                                                                         |
|                 5 / 30  [======------------------------]                |
|                                                                         |
|                 [ <-- Previous ]        [ Next --> ]                    |
|                                                                         |
+-------------------------------------------------------------------------+
```

#### Study View (`#/topics/:topicId`) -- Mobile (`< 640px`)

```text
+----------------------------------+
| [ Flashcards ]      [ Settings ] |
+----------------------------------+
| [<-- Topics]  Food & Kitchen     |
| [ DE -> UA ]      [ Shuffle ]    |
|                                  |
| +------------------------------+ |
| | DE                           | |
| |                              | |
| |         [der] Tisch          | |
| |       Pl.: die Tische        | |
| |                              | |
| |       Tap card to flip       | |
| +------------------------------+ |
|                                  |
| 5 / 30  [=====-----------------] |
|                                  |
| [ <-- Prev ]        [ Next --> ] |
+----------------------------------+
```

#### `SettingsModal` -- Desktop (Slide-over Drawer / Centered Dialog) & Mobile (Sheet)

```text
Desktop Overlay:                                 Mobile Full-Width Sheet:
+----------------------------------------+       +------------------------------+
| (Dimmed StudyView / TopicsView)        |       | Settings                [X]  |
|                   +------------------+ |       +------------------------------+
|                   | Settings     [X] | |       | Study Direction              |
|                   +------------------+ |       | [ DE ]  <-->  [ UA ]         |
|                   | Study Direction  | |       |                              |
|                   | [ DE ] <-> [ UA ]| |       | UI Language                  |
|                   |                  | |       | [ UK ] [ EN ] [ DE ]         |
|                   | UI Language      | |       |                              |
|                   | [UK] [EN] [DE]   | |       | Theme                        |
|                   |                  | |       | [System] [Light] [Dark]      |
|                   | Theme            | |       |                              |
|                   | [Sys][Light][Dk] | |       | Changes are saved            |
|                   |                  | |       | automatically.               |
|                   | Saved auto.      | |       +------------------------------+
|                   +------------------+ |
+----------------------------------------+
```

---

### 10.6 Responsive Behavior & Breakpoints

| Breakpoint | Viewport Width | Layout Behavior |
| :--- | :--- | :--- |
| **Mobile** | `< 640px` | Single-column `TopicCard` stack; compact two-row study toolbar; full-width `FlashcardItem`; thumb-friendly bottom `StudyControls` (`flex: 1` equal-width buttons); `SettingsModal` expands cleanly to near full-width / bottom sheet. |
| **Tablet** | `640px - 1024px` | 2-column `TopicCard` grid; single-row study toolbar; centered `FlashcardItem` (`max-width: 560px`). |
| **Desktop** | `> 1024px` | 3-column `TopicCard` grid inside `max-width: 1120px` container; centered `FlashcardItem` (`max-width: 600px`) with generous whitespace; `SettingsModal` rendered as a right-aligned slide-over panel or centered dialog (`max-width: 420px`). |

#### Touch Targets and Gesture Considerations

- **Minimum Touch Target:** Every interactive button (`Previous`, `Next`, `DirectionToggle`, `Shuffle`, `Settings`, modal close `X`) enforces a minimum hit area of `44px x 44px`.
- **Optional Swipe Gestures (Future Enhancement):** Horizontal swipe gestures on touch devices (swipe left = Next, swipe right = Previous) can be layered in later as a progressive enhancement. If added, swipe detection should ignore edge swipes (to avoid conflicting with OS browser back gestures) and never replace visible Previous/Next buttons.

---

### 10.7 Accessibility (WCAG 2.1 AA)

1. **Contrast & Visual Indicators:**
   - All text meets `>= 4.5:1` contrast (normal) or `>= 3:1` (large text and interactive borders) in both Light and Dark modes.
   - All focusable elements display a clear `:focus-visible` outline (`2px solid var(--color-accent)` with `2px` offset).
2. **Semantic Landmarks & ARIA:**
   - Document structure uses `<header>`, `<main>`, and `<nav aria-label="Study navigation">`.
   - `SettingsModal` uses `role="dialog"`, `aria-modal="true"`, and `aria-labelledby` pointing to its heading.
   - `ProgressBar` uses `role="progressbar"` with `aria-valuemin="1"`, `aria-valuemax="<total>"`, and `aria-valuenow="<current>"`.
   - Toggle buttons (`Shuffle`, `DirectionToggle`) expose state via `aria-pressed` or explicit accessible labels (e.g., `aria-label="Study direction: German to Ukrainian. Click to swap."`).
3. **Keyboard Navigation & Shortcuts:**
   - `Space` / `Enter`: Flip the active `FlashcardItem` (ignored when focus is on another interactive button or when `SettingsModal` is open).
   - `ArrowLeft`: Previous card (no-op on card 1 or when `SettingsModal` is open).
   - `ArrowRight`: Next card / Finish on last card (no-op when `SettingsModal` is open).
   - `Escape`: Close `SettingsModal`.
4. **Focus Management:**
   - Opening `SettingsModal` moves focus into the dialog and traps `Tab` / `Shift+Tab` within it until closed.
   - Closing `SettingsModal` restores focus to the `AppHeader` Settings button.
   - Navigating between `#/` and `#/topics/:topicId` moves focus cleanly to the new view's heading or `<main>` region.
5. **Screen Reader Announcements (`aria-live`):**
   - A visually hidden `aria-live="polite"` region inside `StudyView` announces card changes (e.g., `"Card 5 of 30: der Tisch"`) and flip transitions (e.g., `"Translation: stil"`), ensuring screen-reader users receive clear feedback without verbose repetition.
