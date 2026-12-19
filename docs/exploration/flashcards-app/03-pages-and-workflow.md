# Pages, Components, and User Workflows

This document specifies the page-level UX, component behavior, and end-to-end user workflows for the static Flashcards web application (Vue 3 + Vite + TypeScript + Vanilla CSS, Hash Mode routing, `localStorage` persistence).

All routes, component names, data paths, and storage keys align with the confirmed project decisions:

- **Routes (Hash Mode):** `#/` (`TopicsView`), `#/topics/:topicId` (`StudyView`). Settings is rendered as `SettingsModal` rather than a dedicated route.
- **Data Paths:** `public/data/topics.json` and `public/data/topics/<topic-id>.json`, fetched via `${import.meta.env.BASE_URL}data/...`.
- **Storage Keys:** `flashcards:v1:settings` (language pair, UI language, theme) and `flashcards:v1:progress` (per-topic study position).

---

## 5. Detailed Page & Component Descriptions

### 5.1 Global Chrome: `AppShell` and `AppHeader`

`AppShell` provides the persistent outer layout for all views, keeping navigation and global preferences one click away without cluttering the study surface.

- **`AppHeader`:**
  - **Left:** Application title / brand link pointing to `#/` (`TopicsView`). Clicking it from `StudyView` returns to the topics list while preserving saved study progress.
  - **Right:** Settings trigger button (gear/sliders icon + accessible label) that opens `SettingsModal` over the current view.
- **`<main>` Landmark:** Renders the active route (`TopicsView` or `StudyView`) inside a centered, max-width container.

---

### 5.2 Topics Page (`TopicsView`, Route `#/`)

**Purpose:** Serve as the landing screen where learners browse available vocabulary topics, see their size and resume status, and launch a study session.

#### Content and `TopicCard` Anatomy

Each entry from `public/data/topics.json` renders as a `TopicCard` inside a responsive grid/list:

- **Title:** Topic name localized to the active `uiLang` (`uk`, `en`, `de`) with safe fallback to the default title if a localization is missing.
- **Short Description:** Concise 1-2 line summary of the vocabulary domain (e.g., everyday greetings, kitchen items, travel phrases).
- **Word Count Badge:** Pill badge showing the total number of cards in the topic (e.g., `30 words`).
- **Optional Resume Indicator:** Displayed only when `flashcards:v1:progress` contains a saved position `> 0` for that `topicId` (e.g., `Resume: 5 / 30` alongside a compact mini progress indicator). If no progress exists or the topic was completed and reset, the indicator is omitted.
- **Interaction:** The entire `TopicCard` acts as a single interactive link (`<RouterLink to="/topics/:topicId">`), supporting mouse click, touch tap, and keyboard navigation (`Tab` + `Enter`).

#### Page States

| State | Trigger | Component & User-Facing Behavior |
| :--- | :--- | :--- |
| **Loading** | Fetching `public/data/topics.json` | Renders `LoadingState` (lightweight skeleton cards matching the grid layout or a clean spinner with status text). |
| **Ready** | Valid `topics.json` with >= 1 topic | Renders the responsive grid of `TopicCard` items. |
| **Empty** | Valid `topics.json` with `topics: []` | Renders `EmptyState` explaining that no topics are available yet. |
| **Error** | Network error, 404, or invalid `topics.json` schema | Renders `ErrorState` with a clear, non-technical error message and a **Retry** button that re-fetches `topics.json`. |

---

### 5.3 Flashcards Study Page (`StudyView`, Route `#/topics/:topicId`)

**Purpose:** Provide a calm, focused study workspace for stepping through a single topic's vocabulary cards.

#### Top Study Toolbar

Positioned above the flashcard stage:

1. **Back to Topics Button:** `<-- Topics` button navigating to `#/`. Current progress is already persisted in `flashcards:v1:progress`.
2. **Topic Title:** Current topic heading (localized to `uiLang`).
3. **Quick `DirectionToggle`:** Compact inline toggle showing the active study direction (e.g., `DE -> UA` / `UA -> DE`). Clicking it immediately swaps `sourceLang` and `targetLang`, updates `flashcards:v1:settings`, and resets the card to its front face.
4. **Per-Session Shuffle Toggle:** Toggle button (`aria-pressed="true|false"`) that randomizes card order for the current session.
   - Turning Shuffle **on** creates an in-memory shuffled order of the topic's cards and starts at card 1 of the shuffled deck without mutating the source data.
   - Turning Shuffle **off** restores the canonical topic order.
   - While Shuffle is active, sequential resume progress in `flashcards:v1:progress` is not overwritten with shuffled indices so the learner's normal linear position stays intact.

#### Interactive `FlashcardItem`

The centerpiece of `StudyView` is a two-sided interactive card:

- **Front Face (Active `sourceLang`):**
  - Subtle language code label (e.g., `DE`).
  - Optional grammatical `article` badge (e.g., `der`, `die`, `das` when studying German nouns) displayed directly beside or above the main term.
  - Primary word `text` in large, centered typography.
  - Optional `plural` form displayed subtly below the primary word when present (e.g., `Pl.: die Tische`).
  - Subtle prompt hint at the bottom (`Click or press Space to flip`).
- **Back Face (Active `targetLang`):**
  - Subtle language code label (e.g., `UA`).
  - Translated primary `text` in clear, prominent typography.
  - Optional `example` sentence showing the word in context.
  - Optional `notes` block for grammar tips, register, or usage clarifications.
  - If optional fields (`article`, `plural`, `example`, `notes`) are absent on a word, their containers are omitted completely so spacing remains balanced.
- **Flip Triggers:** Clicking/tapping anywhere on `FlashcardItem`, pressing `Space` or `Enter` (when focus is not on another button or inside `SettingsModal`), or activating an optional accessible Flip action.

#### Progress Tracking and `StudyControls`

- **Position Counter & `ProgressBar`:**
  - Displays numeric position (`5 / 30`) using tabular numerals alongside a horizontal `ProgressBar` filled to `((currentIndex + 1) / totalCards) * 100%`.
- **`StudyControls`:**
  - **Previous Button (`<-- Previous`):** Moves to `currentIndex - 1`. Keyboard shortcut: `ArrowLeft`.
  - **Next Button (`Next -->`):** Moves to `currentIndex + 1`. Keyboard shortcut: `ArrowRight`.
- **First / Last Card Behavior:**
  - **Card 1 (`currentIndex === 0`):** `Previous` button is disabled (`disabled` attribute, non-interactive); pressing `ArrowLeft` does nothing.
  - **Last Card (`currentIndex === totalCards - 1`):** `Next` button label shifts to indicate completion (e.g., `Finish` / `Complete`) and activating it (or pressing `ArrowRight`) transitions the stage to `SessionComplete`.

#### Card Flip and Reset Behavior (Preventing Translation Flash)

A common UX bug in 3D flashcards occurs when a user advances from a **flipped** card (showing the back/translation) to the next card: if the card's text updates immediately while the CSS `0.4s` flip-back animation plays, the *new* card's translation briefly flashes before the card finishes rotating to the front.

**Required behavior when switching cards (`Next`, `Previous`, `Shuffle`, or `DirectionToggle`):**

1. Temporarily suppress the flip CSS transition (e.g., apply a `.no-transition` class on the card inner container).
2. Synchronously reset `isFlipped = false` and update `currentIndex` / active word data so the DOM immediately renders the new card's **front face**.
3. On the next animation frame (`requestAnimationFrame`), remove `.no-transition` so subsequent user flips animate smoothly again.

This guarantees zero translation leakage while keeping rapid keyboard or button navigation crisp and instantaneous.

#### `SessionComplete` Screen

Displayed in place of `FlashcardItem` and `StudyControls` once the user advances past the last card:

- Clear completion heading and summary (topic title, total cards reviewed).
- Two explicit actions:
  - **Restart Topic:** Resets `currentIndex = 0`, sets `isFlipped = false`, clears/resets the topic's saved position in `flashcards:v1:progress`, and returns to card 1.
  - **Back to Topics:** Navigates to `#/`.

#### Study Page Fallback States

| State | Trigger | Component & User-Facing Behavior |
| :--- | :--- | :--- |
| **Loading** | Fetching `public/data/topics/<topicId>.json` | Renders `LoadingState` inside the study container. |
| **Empty Topic** | Valid topic JSON with `words: []` | Renders `EmptyState` ("This topic has no words yet") with a **Back to Topics** button. |
| **Load / Validation Error** | 404, network failure, unknown `topicId`, or malformed JSON | Renders `ErrorState` explaining the issue, with **Retry** and **Back to Topics** buttons. |

---

### 5.4 Settings (`SettingsModal`)

#### Why a Modal / Slide-over Panel Beats a Separate Route

1. **Preserves Study Context:** Opening settings mid-session does not unmount `StudyView`. The active card index, in-memory Shuffle order, and loaded topic data remain untouched.
2. **Instant Visual Feedback:** Learners can immediately see theme (`light`/`dark`), UI language, and direction changes take effect behind or beside the panel.
3. **Cleaner Navigation History:** Hash routing stays strictly two routes (`#/` and `#/topics/:topicId`), avoiding awkward browser Back-button loops between study cards and settings.

#### Controls Included

| Control | Options / Behavior | Persistence |
| :--- | :--- | :--- |
| **Language Pair / Study Direction** | Select `sourceLang` and `targetLang` (default `DE -> UA` / `UA -> DE`, extensible to any language defined in `topics.json` `supportedLanguages`) plus a one-click Swap button. | `flashcards:v1:settings` |
| **UI Language** | `uk` (Ukrainian), `en` (English), `de` (German). Updates interface labels, headings, and localized topic metadata live. | `flashcards:v1:settings` |
| **Theme** | `system` (follows OS `prefers-color-scheme`), `light`, `dark`. Updates root theme attribute live. | `flashcards:v1:settings` |

#### Interaction and Closing Behavior

- **Immediate Live Application:** Every control applies on change with no "Save" button required. Changes are immediately written to `localStorage` (`flashcards:v1:settings`).
- **Direction Change Safety:** If the user changes `sourceLang` or `targetLang` while `StudyView` is open on a flipped card, `StudyView` resets `isFlipped = false` cleanly (without translation flash) so the learner sees the new front language first.
- **Closing:** Dismissible via the explicit Close (`X`) button, clicking the dimmed backdrop outside the panel, or pressing `Escape`.
- **Focus Handling:** Traps keyboard focus while open and returns focus to the `AppHeader` Settings button upon closing.

---

## 6. Complete User Workflows

### 6.1 Primary Happy Path (11 Steps)

```text
+---------------------------------------------------------------------------+
|                         PRIMARY STUDY WORKFLOW                            |
+---------------------------------------------------------------------------+

  [1. Open App (#/)]
          |
          v
  [2. Load topics.json + Restore settings & progress from localStorage]
          |
          v
  [3. Browse TopicCards (title, description, word count, resume badge)]
          |
          v
  [4. Select Topic --> Navigate to #/topics/:topicId]
          |
          v
  [5. Fetch & Validate public/data/topics/<topicId>.json]
          |
          v
  [6. Display Card 1 (or Resume at saved index from localStorage)]
          |
          v
  [7. Flip FlashcardItem (Click / Space / Enter) --> View translation]
          |
          v
  [8. Navigate Previous / Next (Buttons or ArrowLeft / ArrowRight)]
          |            ^
          |            | (Repeat steps 7-8; safe flip-reset on card switch)
          v            |
  [9. Track Progress (Counter 5/30 + ProgressBar + Auto-save progress)]
          |
          +--> [10. Optional: Toggle Direction (DE <-> UA) or open SettingsModal]
          |
          v
  [11. Advance past Last Card --> SessionComplete (Restart | Back to Topics)]
       (or click Back to Topics early to return to #/ with progress saved)
```

1. **Open App:** The learner opens the GitHub Pages URL (`#/`). `AppShell` mounts and initializes theme and UI language from `flashcards:v1:settings` (falling back to defaults: `DE -> UA`, `uk` or browser-matched UI language, `system` theme).
2. **Load Registry:** `TopicsView` fetches `${import.meta.env.BASE_URL}data/topics.json` and reads saved per-topic positions from `flashcards:v1:progress`.
3. **Browse Topics:** The learner scans the responsive grid of `TopicCard` items, seeing each topic's title, short description, word count badge, and optional resume indicator.
4. **Select Topic:** The learner clicks or activates a `TopicCard`, navigating via hash route to `#/topics/:topicId`.
5. **Load Topic JSON:** `StudyView` fetches `${import.meta.env.BASE_URL}data/topics/<topicId>.json` and validates its structure.
6. **View Initial or Resumed Card:** If valid progress exists in `flashcards:v1:progress` for `:topicId`, `StudyView` opens at that saved card index; otherwise it starts at card `1 / N` showing the front face (`sourceLang` text, optional `article` and `plural`).
7. **Flip Card:** The learner clicks the card (or presses `Space` / `Enter`). `FlashcardItem` rotates smoothly to reveal the back face (`targetLang` translation, optional `example` and `notes`).
8. **Navigate Cards:** The learner clicks **Next** / **Previous** (or presses `ArrowRight` / `ArrowLeft`). The card resets to the front face without flashing the next card's translation, then displays the target card.
9. **Track Progress:** The position counter (`5 / 30`) and `ProgressBar` update immediately, and the new index is persisted to `flashcards:v1:progress` (when Shuffle is off).
10. **Adjust Direction or Preferences:** At any point, the learner can click `DirectionToggle` directly in `StudyView` to reverse `DE -> UA` / `UA -> DE`, or open `SettingsModal` from `AppHeader` to adjust language pair, UI language, or theme without losing their place.
11. **Complete or Return:** Advancing past the final card transitions to `SessionComplete`, where the learner can **Restart Topic** or go **Back to Topics**. Returning to `#/` mid-session preserves their current index for later resumption.

---

### 6.2 Edge-Case and Error Workflows

#### A. Missing / 404 Topic JSON or Deep-Link to Unknown ID (`#/topics/unknown-id`)

```text
  User opens #/topics/unknown-id (direct URL, bookmark, or reload)
          |
          v
  Fetch public/data/topics/unknown-id.json
          |
          +--> [HTTP 404 / Network Error]
                    |
                    v
              Render ErrorState
              ("Topic could not be found or loaded")
                    |
          +---------+---------+
          |                   |
          v                   v
       [Retry]         [Back to Topics]
    (re-fetches)       (navigates to #/)
```

- Because Hash Mode is used, reloading `#/topics/:topicId` on GitHub Pages always serves `index.html` and boots the SPA cleanly.
- If the topic ID does not exist or the file is missing, `StudyView` catches the failed fetch and renders `ErrorState` with **Retry** and **Back to Topics**.

#### B. Malformed JSON or Schema Validation Failure

```text
  Fetch topics.json or topics/<id>.json
          |
          v
  JSON.parse() + Runtime Schema Validator
          |
          +--> [SyntaxError or Missing Required Fields]
                    |
                    v
              Log technical details to console (dev debugging)
              Render ErrorState with safe user-friendly message
                    |
                    +--> [Retry] / [Back to Topics]
```

- Hand-edited JSON files can contain trailing commas or missing `words` arrays. The repository/validator layer catches both parse errors and structural mismatches, preventing runtime crashes in components.

#### C. Empty Topic (`words: []`)

```text
  Fetch topics/<id>.json --> Valid JSON, words.length === 0
          |
          v
  Skip FlashcardItem, ProgressBar, and StudyControls
          |
          v
  Render EmptyState ("No words in this topic yet")
          |
          v
  [Back to Topics] --> #/
```

- Prevents division-by-zero in `ProgressBar` and disabled/broken navigation controls.

#### D. Missing Translation for Selected Language

```text
  Render FlashcardItem for word[i] (sourceLang, targetLang)
          |
          +--> translations[sourceLang] or translations[targetLang] missing?
                    |
                    +--> YES: Render graceful inline fallback text
                    |         e.g. "(No translation available for UA)"
                    |         Keep Previous / Next navigation fully working
                    |
                    +--> NO:  Render normal text + optional metadata
```

- When a new language is added incrementally and some topic words are not yet translated, the learner is never blocked by an unhandled exception or blank card.

#### E. Mid-Session Direction Change (`DirectionToggle` or `SettingsModal`)

```text
  Active card at index i (possibly flipped: isFlipped === true)
          |
          v
  User toggles direction (e.g., DE -> UA becomes UA -> DE)
          |
          v
  1. Persist updated { sourceLang, targetLang } to flashcards:v1:settings
  2. Suppress flip transition (.no-transition) + set isFlipped = false
  3. Re-render card[i] showing new sourceLang on front
  4. Keep currentIndex = i intact; restore transition on next frame
```

- Ensures the learner immediately sees the new prompt language on the front face without jarring mid-flip flashes.

#### F. Toggling Shuffle Mid-Session

```text
  StudyView active (words[0..N-1], currentIndex = i)
          |
          +--> User enables Shuffle (isShuffled: false -> true)
          |         |
          |         v
          |    Generate shuffled index array (Fisher-Yates)
          |    Reset isFlipped = false (no transition flash)
          |    Set sessionCursor = 0 (card 1 of shuffled run)
          |    Pause writing linear resume index to flashcards:v1:progress
          |
          +--> User disables Shuffle (isShuffled: true -> false)
                    |
                    v
               Restore canonical order [0..N-1]
               Reset isFlipped = false (no transition flash)
               Resume at saved linear index (or index 0 if none)
```

- Keeps Shuffle predictable, session-scoped, and non-destructive to saved linear progress.

#### G. Saved Progress Out of Bounds (Topic Edited / Shortened)

```text
  Load flashcards:v1:progress[topicId] = savedIndex
          |
          v
  Validate against words.length:
    - If savedIndex is NaN or savedIndex < 0:
        Clamp safely to 0 and update stored value
    - Else if savedIndex >= words.length:
        Clamp safely to words.length - 1 and update stored value
    - Else:
        Open StudyView at savedIndex
```

- Protects against stale `localStorage` data if a topic's word list is trimmed in a future JSON update or if `localStorage` is unavailable/restricted in private browsing (in which case the app operates smoothly in memory without throwing).
