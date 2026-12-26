# Flashcard Study Specification

## Purpose

Provide an interactive, distraction-free flashcard study session for a selected vocabulary topic, supporting bidirectional translation practice, keyboard and pointer controls, progress tracking, per-session shuffling, accessible motion and screen-reader feedback, and resilient error recovery.

## Requirements

### Requirement: Topic Data Loading and Session Initialization
When a learner enters a topic study screen (`#/topics/:topicId`), the application SHALL fetch and validate the corresponding topic vocabulary dataset on demand, show a loading indicator while the request is in flight, and derive the session's total card count from the actual loaded word list rather than any cached catalog hint.

#### Scenario: Topic loads successfully
- **WHEN** the learner navigates to a valid topic route `#/topics/<topic-id>`
- **THEN** a loading state is shown while the topic JSON file is fetched
- **AND** once validated, the study screen displays the topic title, a Back to Topics control, the first card (or the learner's resumed card position), a numeric position counter (`X / N`), and a progress bar whose total matches the loaded word list length

#### Scenario: Topic JSON is missing, unreachable, or malformed
- **WHEN** fetching the topic JSON returns HTTP 404, fails due to a network error, or produces invalid/malformed JSON missing required fields
- **THEN** the study screen renders an error state explaining that the topic could not be loaded
- **AND** provides both a **Retry** action (re-attempting the fetch) and a **Back to Topics** action (returning to `#/`)

#### Scenario: Topic contains no words
- **WHEN** a valid topic JSON file loads with an empty word list (`words: []`)
- **THEN** the study screen renders an empty state indicating that no words are available in the topic
- **AND** provides a **Back to Topics** action without rendering broken navigation controls or invalid progress calculations

---

### Requirement: Flashcard Content Display and Optional Linguistic Metadata
The active flashcard SHALL display the source-language term on its front face and the target-language translation on its back face, rendering optional linguistic metadata (`article` and `plural` on the front; `example` and `notes` on the back) only when present.

#### Scenario: Word includes full linguistic metadata
- **WHEN** the active word provides `text`, `article`, and `plural` for the source language, and `text`, `example`, and `notes` for the target language
- **THEN** the front face displays the language label, `article`, primary `text`, and `plural`
- **AND** the back face displays the target language label, translated `text`, `example` sentence, and `notes`

#### Scenario: Optional linguistic fields are absent
- **WHEN** the active word omits `article`, `plural`, `example`, or `notes`
- **THEN** the card omits those containers cleanly with no empty labels, placeholders, or broken vertical spacing

#### Scenario: Missing translation for the selected language
- **WHEN** the active word lacks a translation entry or non-empty `text` for the currently selected source or target language
- **THEN** the affected card face displays a clear, non-crashing inline fallback placeholder indicating the translation is unavailable for that language
- **AND** card flipping and Previous/Next navigation continue to function normally

---

### Requirement: Card Flip Interaction and Motion Accessibility
The learner SHALL be able to flip the active flashcard between its front and back faces via pointer click/tap or keyboard (`Space` or `Enter`), with a smooth 3D flip animation by default and a non-3D fallback when reduced motion is preferred.

#### Scenario: Flip via click or keyboard
- **WHEN** the learner clicks/taps the flashcard or presses `Space` or `Enter` (while focus is not on another interactive button or inside the settings dialog)
- **THEN** the card toggles between its front face and back face

#### Scenario: Reduced motion preference is enabled
- **WHEN** the user's system or browser has `prefers-reduced-motion: reduce` enabled and the learner flips the card
- **THEN** the card transitions between front and back using a brief opacity cross-fade or instant swap rather than a 3D rotation

---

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

---

### Requirement: Progress Counter and Accessible Progress Bar
The study screen SHALL display the learner's current position both numerically (`X / N`) and visually via an accessible progress bar that updates immediately on every card change.

#### Scenario: Progress updates as the learner advances
- **WHEN** the learner moves from card 4 to card 5 in a 30-card topic
- **THEN** the numeric counter updates to `5 / 30`
- **AND** the progress bar exposes `role="progressbar"`, `aria-valuemin="1"`, `aria-valuemax="30"`, and `aria-valuenow="5"` with its visual fill reflecting `5 / 30`

---

### Requirement: Quick Study Direction Toggle
The study screen SHALL provide a quick direction toggle with a horizontal swap icon glyph across all viewports that reverses the active source and target languages directly within the session without leaving the current card.

#### Scenario: Swapping direction mid-session on a flipped card
- **WHEN** the learner activates the study direction toggle (for example, changing `DE -> UA` to `UA -> DE`) while the current card is flipped
- **THEN** the active source and target languages swap immediately and persist to user settings
- **AND** the current card index is preserved while the card resets cleanly to its unflipped front face showing the new source language without flashing the back face

---

### Requirement: Per-Session Shuffle Mode
The study screen SHALL provide a per-session Shuffle toggle that randomizes card traversal order in memory without mutating the underlying topic data or corrupting persisted sequential resume progress.

#### Scenario: Enabling Shuffle mid-session
- **WHEN** the learner enables the Shuffle toggle during a study session
- **THEN** the application creates an in-memory randomized order of the topic's cards, resets the card to its unflipped front face, and begins at card 1 of the shuffled order
- **AND** navigating through shuffled cards does NOT overwrite the learner's persisted sequential resume position

#### Scenario: Disabling Shuffle returns to canonical order
- **WHEN** the learner disables the Shuffle toggle
- **THEN** the study session restores the topic's canonical card order, resets the card to its unflipped front face, and resumes at the saved sequential position (or card 1 if none is saved)

---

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

---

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
