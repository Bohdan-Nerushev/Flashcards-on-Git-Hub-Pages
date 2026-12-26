# Settings Persistence Delta Specification

## MODIFIED Requirements

### Requirement: Configure study language pair, UI language, and theme

`SettingsModal` SHALL configure `sourceLang`/`targetLang` (default `de` -> `uk`, from `supportedLanguages`), `uiLang` (`uk`, `en`, `de`, default `'en'`), and `theme` (`system`, `light`, `dark`). Dropdowns SHALL render `{{ lang.name }}`, swap SHALL use a horizontal glyph, and borders SHALL use `--color-border-strong`.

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
