# Flashcard Study Delta Specification

## MODIFIED Requirements

### Requirement: Card Navigation and Translation-Flash Prevention
The learner SHALL be able to move sequentially through cards using Previous/Next buttons, `ArrowLeft`/`ArrowRight` keyboard shortcuts, or horizontal pointer swipes (`touch`, `pen`, and primary `mouse` drag), and switching cards while flipped MUST never momentarily expose the next or previous card's back translation.

#### Scenario: Navigate to next or previous card while current card is flipped
- **WHEN** the active card is showing its back face and the learner activates **Next** / **Previous**, presses `ArrowRight` / `ArrowLeft`, or completes a horizontal swipe
- **THEN** the card resets immediately to its unflipped front face before the newly selected card's content is painted
- **AND** the newly selected card's back translation never flashes during the transition

#### Scenario: Horizontal pointer swipe gesture thresholds and click suppression
- **WHEN** the learner presses on `.flashcard` (excluding nested interactive children) with `touch`, `pen`, or primary `mouse` and drags horizontally with `|dx| > 10` and `|dx| > |dy| * 1.2`
- **THEN** the gesture locks horizontally (`touch-action: pan-y` allows vertical scrolling), applies `translateX` to `.flashcard` (never `.flashcard__inner`), and suppresses the subsequent `click` flip event
- **AND** releasing with `|dx| >= 60` emits `swipe-left` (`session.next()`) or `swipe-right` (`session.previous()`)

#### Scenario: Reduced motion disables visual swipe drag offset
- **WHEN** `prefers-reduced-motion: reduce` is enabled and the learner performs a horizontal swipe
- **THEN** `.flashcard__inner` remains at `transform: none` and visual drag translation on `.flashcard` is disabled
- **AND** swipes with `|dx| >= 60` still navigate between cards

#### Scenario: First card boundary behavior
- **WHEN** the learner is viewing card 1 (`index === 0`)
- **THEN** the **Previous** button is disabled
- **AND** pressing `ArrowLeft` or swiping right has no effect

#### Scenario: Last card transitions to completion screen
- **WHEN** the learner is viewing the final card (`index === total - 1`) and activates **Next** / **Finish**, presses `ArrowRight`, or swipes left
- **THEN** the study stage transitions to a session completion screen displaying the topic title and total cards reviewed
- **AND** provides **Restart** (resetting to card 1 and updating persisted progress) and **Back to Topics** (navigating to `#/`) actions

### Requirement: Quick Study Direction Toggle
The study screen SHALL provide a quick direction toggle with a horizontal swap icon glyph across all viewports that reverses the active source and target languages directly within the session without leaving the current card.

#### Scenario: Swapping direction mid-session on a flipped card
- **WHEN** the learner activates the study direction toggle (for example, changing `DE -> UA` to `UA -> DE`) while the current card is flipped
- **THEN** the active source and target languages swap immediately and persist to user settings
- **AND** the current card index is preserved while the card resets cleanly to its unflipped front face showing the new source language without flashing the back face

### Requirement: Accessibility and Responsive Study Experience
The study screen SHALL meet WCAG 2.1 Level AA usability standards across mobile, tablet, and desktop viewports, including `>= 3:1` UI boundary contrast via `--color-border-strong`, distinct disabled surface styling (`--color-surface-muted`), screen-reader announcements, keyboard operability, and touch-friendly controls.

#### Scenario: Screen reader announces card and flip changes
- **WHEN** the learner navigates to a new card or flips the active card
- **THEN** a polite live region (`aria-live="polite"`) announces the updated card position/term or revealed translation without interrupting other screen-reader output

#### Scenario: Responsive layout and touch target sizing
- **WHEN** the study screen is viewed on mobile (`< 640px`), tablet (`640px-1024px`), or desktop (`> 1024px`) viewports
- **THEN** all text and interactive borders maintain WCAG 2.1 AA contrast (`>= 4.5:1` for normal text, `>= 3:1` for large text and UI components) in both Light and Dark themes
- **AND** interactive study controls maintain a minimum `44px x 44px` touch target size with no unintended horizontal overflow
- **AND** below `480px`, `StudyControls` renders a 2-row grid (`Previous`/`Next` top `1fr 1fr`, `Shuffle` bottom spanning full width)
- **AND** vertical spacing between `FlashcardItem` and `StudyControls` is flexible via flexbox (`gap` minimum + `margin-top: auto` when filling mobile viewport height) with no hardcoded pixel spacer, adapting to shorter and taller phone screens

## ADDED Requirements

### Requirement: Scaled Design Tokens, Desktop Card Sizing, and Flip Hint Copy
The application SHALL adopt the scaled typography and width tokens (`--text-base` through `--text-3xl`, `--text-article`, `--card-max-width: 680px`), scale desktop `FlashcardItem` and button chrome, and render a dedicated `study.flipHint` key separate from `study.flip`.

#### Scenario: Desktop card and typography token scale
- **WHEN** the study screen renders on desktop (`>= 1024px`)
- **THEN** tokens apply `--text-base: 1.0625rem`, `--text-lg: 1.1875rem`, `--text-xl: 1.375rem`, `--text-2xl: 1.625rem`, `--text-3xl: 2.25rem`, `--text-article: 1.25rem`, and `--card-max-width: 680px`
- **AND** `FlashcardItem` uses `min-height: 360px`, `.flashcard__text: 2.75rem`, and a bold `--text-article` badge
- **AND** desktop buttons in `AppHeader`, `DirectionToggle`, and `StudyControls` use `var(--text-base)`

#### Scenario: Dedicated localized flip hint copy
- **WHEN** `FlashcardItem` renders its footer hint in `en`, `uk`, or `de`
- **THEN** the footer displays `study.flipHint` (`"Tap to flip · Swipe ←/→"`, `"Натисніть, щоб перевернути · Свайп ←/→"`, or `"Tippen zum Umdrehen · Wischen ←/→"`) while keeping `:aria-label` concise using `study.flip`
