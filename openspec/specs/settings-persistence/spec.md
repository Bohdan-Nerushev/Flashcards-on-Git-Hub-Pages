# Settings Persistence Specification

## Purpose

Provide global user preference controls in an accessible modal overlay and persist user settings and per-topic sequential study progress in versioned client-side browser storage with safe degradation and index clamping.

## Requirements

### Requirement: Accessible settings modal overlay

The application SHALL expose a Settings trigger in the global header on both the topic catalog and study views that opens `SettingsModal` as an overlay without changing the active route or losing current study context. While open, the modal SHALL trap keyboard focus and support dismissal via a close button, backdrop click, or the `Escape` key, returning focus to the Settings trigger.

#### Scenario: Open settings during an active study session

- **WHEN** the user activates the Settings trigger from the global header while studying card 4 of a topic
- **THEN** `SettingsModal` opens as an overlay with keyboard focus moved into the modal
- **AND** the active route (`#/topics/:topicId`) and current card position remain intact

#### Scenario: Dismiss settings modal and restore focus

- **WHEN** `SettingsModal` is open and the user presses `Escape`, clicks the modal backdrop, or activates the close button
- **THEN** `SettingsModal` closes
- **AND** keyboard focus returns to the Settings trigger button in the header

### Requirement: Configure study language pair, UI language, and theme

`SettingsModal` SHALL configure `sourceLang`/`targetLang` (default `de` -> `uk`, from `supportedLanguages`), `uiLang` (`uk`, `en`, `de`), default `'en'`, and `theme` (`system`, `light`, `dark`). Dropdowns SHALL render `{{ lang.name }}`, swap SHALL use a horizontal glyph, and borders SHALL use `--color-border-strong`.

#### Scenario: Select study language pair

- **WHEN** the user chooses a source or target language from the languages declared in `supportedLanguages`
- **THEN** the dropdown options display `{{ lang.name }}`
- **AND** the active study direction updates immediately without reloading the page
- **AND** the system prevents identical `sourceLang` and `targetLang` values by swapping or disallowing duplicates

#### Scenario: Select UI language

- **WHEN** the user selects `uk`, `en`, or `de` as the UI language from options displaying `{{ lang.name }}`
- **THEN** all static interface chrome labels update immediately to the selected language without reloading the page

#### Scenario: Select color theme

- **WHEN** the user selects `light`, `dark`, or `system` as the theme
- **THEN** the application theme updates immediately without reloading the page
- **AND** when `system` is selected, the theme follows the operating system's preferred color scheme

### Requirement: Live application of settings without losing study context

Changing any preference in `SettingsModal` SHALL apply immediately to the active view and persist to `flashcards:v1:settings` without resetting the active topic or losing the learner's sequential card index.

#### Scenario: Modify settings mid-session

- **WHEN** the user changes the theme or study language pair inside `SettingsModal` while on card 4 of a topic
- **THEN** the underlying study view updates immediately while staying on card 4
- **AND** if the study language pair changed, the active card resets to the unflipped front face so the new target translation is not exposed

### Requirement: Versioned localStorage persistence for settings and progress

The application SHALL persist user preferences under the key `flashcards:v1:settings` (`{ sourceLang, targetLang, uiLang, theme }`) with default `{ sourceLang: 'de', targetLang: 'uk', uiLang: 'en', theme: 'system' }` and per-topic sequential progress under the key `flashcards:v1:progress` (`{ [topicId]: { currentIndex, updatedAt } }`). Returning users with a valid persisted `uiLang` SHALL retain their saved language.

#### Scenario: Persist and restore settings across reloads

- **WHEN** the user changes settings and reloads the application
- **THEN** `sourceLang`, `targetLang`, `uiLang`, and `theme` are hydrated from `flashcards:v1:settings`

#### Scenario: First-load default UI language is English

- **WHEN** `flashcards:v1:settings` is absent, empty, or missing a valid `uiLang`
- **THEN** `useSettingsStore` initializes `uiLang` to `'en'` matching `index.html` (`<html lang="en">`) and `useI18n` default parameter `'en'`

#### Scenario: Persist and restore sequential topic progress

- **WHEN** the user advances to card index `3` in sequential mode and later re-opens the same topic
- **THEN** the topic resumes at card index `3` restored from `flashcards:v1:progress`

#### Scenario: Validate hydrated settings against supported values

- **WHEN** `flashcards:v1:settings` contains an invalid `theme` value, identical `sourceLang` and `targetLang`, or a language code no longer listed in `supportedLanguages`
- **THEN** invalid fields fall back to safe defaults (`defaultSourceLang`, `defaultTargetLang`, `'en'` UI language, and `"system"` theme)

### Requirement: Safe degradation when browser storage is unavailable, full, or corrupt

All reads and writes to `localStorage` SHALL be guarded against runtime exceptions (`SecurityError`, `QuotaExceededError`, `SyntaxError`) and unexpected payload shapes, falling back cleanly to in-memory state and safe defaults without crashing or blocking the user.

#### Scenario: Browser storage unavailable or quota exceeded

- **WHEN** `localStorage` throws a security error (e.g., disabled storage or strict private browsing) or `QuotaExceededError` during read or write
- **THEN** the application continues functioning normally using in-memory state for the current session without unhandled exceptions or blocking error dialogs

#### Scenario: Corrupted JSON in stored keys

- **WHEN** `flashcards:v1:settings` or `flashcards:v1:progress` contains malformed JSON or an incompatible data shape
- **THEN** the corrupted payload is discarded safely and default settings or empty progress are used without crashing

### Requirement: Clamp out-of-bounds persisted card index

When restoring per-topic progress from `flashcards:v1:progress`, the saved `currentIndex` SHALL be clamped to valid bounds for the loaded topic deck (`0` to `words.length - 1` for non-empty decks, or `0` for empty decks), and invalid values (`< 0` or `NaN`) SHALL normalize to `0`.

#### Scenario: Topic shrinks below saved currentIndex

- **WHEN** `flashcards:v1:progress` records `currentIndex: 15` for a topic whose loaded file now contains `10` valid words
- **THEN** the study view opens at index `9` so no out-of-bounds or undefined card is rendered

#### Scenario: Negative or non-numeric saved currentIndex

- **WHEN** `flashcards:v1:progress` contains a negative or non-numeric `currentIndex`
- **THEN** the study view normalizes the starting position to index `0`

#### Scenario: Orphaned progress entry for removed topic

- **WHEN** `flashcards:v1:progress` contains a `topicId` that no longer exists in `topics.json`
- **THEN** the orphaned entry is ignored silently without affecting valid topics
