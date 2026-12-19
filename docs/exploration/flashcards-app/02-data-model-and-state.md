# 02 - Data Model, Registry Mechanism & State Management

This document specifies the JSON data contracts, the static registry loading mechanism, and the client-side state and persistence architecture for the Flashcards web application (Vue 3 Composition API + Vite + TypeScript, hosted statically on GitHub Pages).

All static content lives under `public/data/` and is fetched at runtime via `${import.meta.env.BASE_URL}data/...`. Adding new topics or languages requires editing JSON files only, with zero application code changes.

---

## 7. JSON Data Structures

### 7.1 Data Modeling Principles

1. **Two-tier static split**: Topic metadata (`public/data/topics.json`) is separated from individual topic word lists (`public/data/topics/<topic-id>.json`). The landing view (`TopicsView`) loads only the lightweight registry; full word lists are fetched lazily when the user opens a topic in `StudyView`.
2. **Multilingual map (`translations`)**: Every word stores its translations keyed by ISO 639-1 language code (`de`, `uk`, `en`, etc.) rather than hardcoded `german` / `ukrainian` fields. This enables arbitrary language pairs and zero-code expansion to new languages.
3. **Optional linguistic metadata**: Only `text` is required per language entry. Language-specific details such as `article` (e.g., German `der`/`die`/`das`), `plural`, `example`, and `notes` are optional and rendered conditionally when present.
4. **Explicit schema versioning**: Both the registry and every topic file declare `schemaVersion: 1` so future breaking changes can be detected cleanly at runtime.

---

### 7.2 `public/data/topics.json` - Registry Schema & Example

The registry file at `public/data/topics.json` is the single entry point for discovering supported languages and available topics.

#### Field Specification

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `schemaVersion` | `number` | Yes | Schema version identifier (currently `1`). |
| `defaultSourceLang` | `string` | Yes | Default front-of-card language code (e.g., `"de"`). Must exist in `supportedLanguages`. |
| `defaultTargetLang` | `string` | Yes | Default back-of-card language code (e.g., `"uk"`). Must exist in `supportedLanguages` and differ from `defaultSourceLang`. |
| `supportedLanguages` | `LanguageMeta[]` | Yes | Ordered list of languages selectable in `SettingsModal` and `DirectionToggle`. |
| `supportedLanguages[].code` | `string` | Yes | Short language code (ISO 639-1, e.g., `"de"`, `"uk"`, `"en"`). |
| `supportedLanguages[].name` | `string` | Yes | English or canonical display name (e.g., `"German"`). |
| `supportedLanguages[].nativeName` | `string` | Yes | Endonym shown in language selectors (e.g., `"Deutsch"`, `"Українська"`). |
| `topics` | `TopicMeta[]` | Yes | Ordered list of available flashcard topics. |
| `topics[].id` | `string` | Yes | URL-safe slug used in `#/topics/:topicId` and progress storage keys. Must be unique. |
| `topics[].file` | `string` | Yes | Filename inside `public/data/topics/` (e.g., `"everyday-objects.json"`). |
| `topics[].title` | `Record<string, string>` | Yes | Localized topic title keyed by language code. |
| `topics[].description` | `Record<string, string>` | Yes | Short localized description shown on `TopicCard`. |
| `topics[].wordCount` | `number` | Yes | Expected card count displayed on `TopicsView` before the topic file is fetched. |
| `topics[].languages` | `string[]` | Yes | Language codes available in this topic file (e.g., `["de", "uk"]`). |
| `topics[].level` | `string` | No | Optional CEFR proficiency indicator (e.g., `"A1"`, `"A2"`, `"B1"`). |
| `topics[].tags` | `string[]` | No | Optional categorization tags (e.g., `["home", "nouns"]`) for future filtering. |

#### Complete Example (`public/data/topics.json`)

```json
{
  "schemaVersion": 1,
  "defaultSourceLang": "de",
  "defaultTargetLang": "uk",
  "supportedLanguages": [
    {
      "code": "de",
      "name": "German",
      "nativeName": "Deutsch"
    },
    {
      "code": "uk",
      "name": "Ukrainian",
      "nativeName": "Українська"
    },
    {
      "code": "en",
      "name": "English",
      "nativeName": "English"
    }
  ],
  "topics": [
    {
      "id": "everyday-objects",
      "file": "everyday-objects.json",
      "title": {
        "de": "Alltagsgegenstände",
        "uk": "Повсякденні речі",
        "en": "Everyday Objects"
      },
      "description": {
        "de": "Wichtige Gegenstände für zu Hause und unterwegs.",
        "uk": "Основні предмети для дому та щоденного вжитку.",
        "en": "Common items at home and in daily life."
      },
      "wordCount": 5,
      "languages": ["de", "uk", "en"],
      "level": "A1",
      "tags": ["home", "basics", "nouns"]
    },
    {
      "id": "food-and-drink",
      "file": "food-and-drink.json",
      "title": {
        "de": "Essen und Trinken",
        "uk": "Їжа та напої",
        "en": "Food and Drink"
      },
      "description": {
        "de": "Lebensmittel, Getränke und Bestellen im Café.",
        "uk": "Продукти, напої та замовлення у кафе.",
        "en": "Groceries, drinks, and ordering at a cafe."
      },
      "wordCount": 24,
      "languages": ["de", "uk"],
      "level": "A1",
      "tags": ["food", "daily-life"]
    }
  ]
}
```

---

### 7.3 Topic Word File (`public/data/topics/<topic-id>.json`) - Schema & Example

Each topic has its own JSON file under `public/data/topics/`. Keeping topics in separate files prevents merge conflicts when contributors add vocabulary and keeps individual HTTP responses small.

#### Field Specification

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `schemaVersion` | `number` | Yes | Schema version identifier (currently `1`). |
| `topicId` | `string` | Yes | Must match the corresponding `id` in `topics.json`. |
| `words` | `WordEntry[]` | Yes | Ordered array of flashcards for this topic. |
| `words[].id` | `string` | Yes | Stable unique identifier within the topic (e.g., `"obj-001"`). |
| `words[].translations` | `Record<string, WordTranslation>` | Yes | Map of language code to translation object. |
| `words[].translations[lang].text` | `string` | Yes | Primary word or phrase to display on the card face. |
| `words[].translations[lang].article` | `string` | No | Grammatical article (e.g., `"der"`, `"die"`, `"das"` for German nouns). |
| `words[].translations[lang].plural` | `string` | No | Plural form (e.g., `"die Tische"`). |
| `words[].translations[lang].example` | `string` | No | Short contextual example sentence in that language. |
| `words[].translations[lang].notes` | `string` | No | Optional grammar hint, usage nuance, or false-friend warning. |

#### Complete Example (`public/data/topics/everyday-objects.json`)

This example demonstrates:
- German nouns with full metadata (`article`, `plural`, `example`, `notes`).
- Simpler words (such as adjectives or non-noun vocabulary) using only `text` (and optional `example`).
- A third language (`en`) slotting cleanly into `translations` alongside `de` and `uk` without any schema or code changes.

```json
{
  "schemaVersion": 1,
  "topicId": "everyday-objects",
  "words": [
    {
      "id": "obj-001",
      "translations": {
        "de": {
          "text": "Tisch",
          "article": "der",
          "plural": "die Tische",
          "example": "Das Buch liegt auf dem Tisch."
        },
        "uk": {
          "text": "стіл",
          "plural": "столи",
          "example": "Книга лежить на столі."
        },
        "en": {
          "text": "table",
          "plural": "tables",
          "example": "The book is on the table."
        }
      }
    },
    {
      "id": "obj-002",
      "translations": {
        "de": {
          "text": "Lampe",
          "article": "die",
          "plural": "die Lampen",
          "example": "Mach bitte die Lampe an."
        },
        "uk": {
          "text": "лампа",
          "example": "Увімкни, будь ласка, лампу."
        },
        "en": {
          "text": "lamp",
          "example": "Please turn on the lamp."
        }
      }
    },
    {
      "id": "obj-003",
      "translations": {
        "de": {
          "text": "Fenster",
          "article": "das",
          "plural": "die Fenster",
          "example": "Kannst du das Fenster öffnen?",
          "notes": "Singular and plural forms are identical; only the article changes."
        },
        "uk": {
          "text": "вікно",
          "plural": "вікна",
          "example": "Можеш відчинити вікно?"
        },
        "en": {
          "text": "window",
          "plural": "windows",
          "example": "Can you open the window?"
        }
      }
    },
    {
      "id": "obj-004",
      "translations": {
        "de": {
          "text": "Schlüssel",
          "article": "der",
          "plural": "die Schlüssel",
          "example": "Ich finde meinen Schlüssel nicht."
        },
        "uk": {
          "text": "ключ",
          "plural": "ключі"
        },
        "en": {
          "text": "key"
        }
      }
    },
    {
      "id": "obj-005",
      "translations": {
        "de": {
          "text": "kaputt",
          "notes": "Colloquial adjective meaning broken or out of order."
        },
        "uk": {
          "text": "зламаний"
        },
        "en": {
          "text": "broken"
        }
      }
    }
  ]
}
```

---

### 7.4 TypeScript Interface Blueprint (Documentation Reference)

The interfaces below serve as the contract reference for the future TypeScript implementation (`src/types/`).

```ts
export type LangCode = string; // ISO 639-1 code, e.g. 'de' | 'uk' | 'en'
export type ThemeMode = 'system' | 'light' | 'dark';
export type AsyncStatus = 'idle' | 'loading' | 'ready' | 'empty' | 'error';

export type LocalizedText = Record<LangCode, string>;

export interface LanguageMeta {
  code: LangCode;
  name: string;
  nativeName: string;
}

export interface TopicMeta {
  id: string;
  file: string;
  title: LocalizedText;
  description: LocalizedText;
  wordCount: number;
  languages: LangCode[];
  level?: string;
  tags?: string[];
}

export interface TopicsRegistry {
  schemaVersion: 1;
  defaultSourceLang: LangCode;
  defaultTargetLang: LangCode;
  supportedLanguages: LanguageMeta[];
  topics: TopicMeta[];
}

export interface WordTranslation {
  text: string;
  article?: string;
  plural?: string;
  example?: string;
  notes?: string;
}

export interface WordEntry {
  id: string;
  translations: Record<LangCode, WordTranslation>;
}

export interface TopicData {
  schemaVersion: 1;
  topicId: string;
  words: WordEntry[];
}

export interface UserSettings {
  sourceLang: LangCode;
  targetLang: LangCode;
  uiLang: LangCode;
  theme: ThemeMode;
}

export interface TopicProgress {
  currentIndex: number;
  updatedAt: string; // ISO 8601 timestamp
}

export type ProgressMap = Record<string, TopicProgress>;
```

---

### 7.5 Runtime JSON Validation Strategy

TypeScript interfaces are erased at build time, while static JSON files are authored by hand and fetched over the network. Therefore, all fetched payloads must pass through a lightweight runtime validation layer (`src/data/validators.ts`) using pure TypeScript type guards (no heavy third-party schema library required).

#### Validation Pipeline

```text
fetch(url)
   |
   +--> HTTP !ok (404 / 500 / network error) --> ErrorState (retryable)
   |
   v
response.json()
   |
   +--> SyntaxError (malformed JSON) ----------> ErrorState (invalid data)
   |
   v
validateSchema(payload)
   |
   +--> Invalid root / wrong schemaVersion ----> ErrorState (incompatible data)
   |
   v
sanitizeEntries(items)
   |
   +--> 0 valid items -------------------------> EmptyState
   |
   v
Ready (validated, typed data cached in memory)
```

#### Edge-Case Handling Matrix

| Failure / Edge Case | Detection | Runtime Behavior |
| :--- | :--- | :--- |
| **Network error or HTTP 404** | `!response.ok` or rejected `fetch()` | Set resource status to `error`, render `ErrorState` with a clear message and a **Retry** button. |
| **Malformed JSON syntax** | `response.json()` throws `SyntaxError` | Catch error, log diagnostic detail in `console.error` (no sensitive data), render `ErrorState`. |
| **Unsupported `schemaVersion`** | `payload.schemaVersion !== 1` | Reject payload with a typed validation error; render `ErrorState`. |
| **Missing required top-level fields** | `!Array.isArray(payload.topics)` or `!Array.isArray(payload.words)` | Reject payload and render `ErrorState`. |
| **Empty `words` array (`[]`)** | `words.length === 0` after validation | Not an error. Transition to `empty` status and render `EmptyState` with navigation back to `TopicsView`. |
| **Malformed individual word entry** | Missing `id`, non-object `translations`, or empty `text` | Skip the malformed entry, log a warning identifying `topicId` and index, and continue with the remaining valid entries. If 0 valid entries remain, show `EmptyState`. |
| **Duplicate `topic.id` or `word.id`** | Seen-ID `Set` during validation | Keep the first valid occurrence, skip duplicates, and log a warning. |
| **Mismatched `wordCount`** | `topicMeta.wordCount !== validatedWords.length` | Treat `validatedWords.length` as authoritative (see Section 8.4). |
| **Missing translation for selected language pair** | Card lacks `translations[sourceLang]?.text` or `translations[targetLang]?.text` | Keep the card in the deck and render a safe inline fallback placeholder on the missing card face (e.g., *"Translation unavailable"*) rather than crashing or displaying `undefined`. *(Alternative under open question `Q-05`: filtering out incomplete cards for the active pair and showing `EmptyState` if 0 cards remain.)* |
| **Missing localized topic `title` for `uiLang`** | `topic.title[uiLang]` is undefined | Fallback chain: `title[uiLang]` --> `title[defaultSourceLang]` --> `title['en']` --> first available key --> `topic.id`. |

---

## 8. `topics.json` Registry Mechanism

### 8.1 Why GitHub Pages Requires a Centralized Manifest

GitHub Pages is a purely static file host:

- It does **not** expose directory listings (requesting `${import.meta.env.BASE_URL}data/topics/` returns HTTP 404).
- There is no server-side API to scan the filesystem at runtime.
- Bundling all JSON files directly into the JavaScript bundle via Vite imports would break zero-code content updates without rebuilding and would inflate initial bundle size as the vocabulary grows.

A centralized `public/data/topics.json` manifest solves these constraints cleanly:
1. **Runtime discovery**: The client fetches one predictable URL (`${import.meta.env.BASE_URL}data/topics.json`) to discover every topic and supported language.
2. **Lazy topic loading**: `TopicsView` renders immediately using manifest metadata (`title`, `description`, `wordCount`, `languages`, `level`) without downloading all word files upfront.
3. **Subpath safety**: Prefixing all fetches with `${import.meta.env.BASE_URL}data/...` guarantees that URLs resolve correctly both on local dev (`http://localhost:5173/data/...`) and on GitHub Pages subpaths (`https://<user>.github.io/<repo>/data/...`).

---

### 8.2 Data Loading Lifecycle

The diagram below shows both the standard navigation flow (`#/` --> `#/topics/:topicId`) and the direct deep-link flow (user opens `#/topics/everyday-objects` directly on cold start).

```text
User / Router                  App Composables                 In-Memory Cache        GitHub Pages (public/data/)
     |                                |                               |                            |
     |--- 1. App Startup (#/) ------->|                               |                            |
     |                                |--- check registry cache ----->|                            |
     |                                |<-- miss ----------------------|                            |
     |                                |                               |                            |
     |                                |--- GET ${BASE_URL}data/topics.json ----------------------->|
     |                                |<-- 200 OK (JSON) ------------------------------------------|
     |                                |                               |                            |
     |                                |--- validateTopicsRegistry() ->|                            |
     |                                |--- store registry ----------->|                            |
     |<-- Render TopicsView ----------|                               |                            |
     |                                |                               |                            |
     |--- 2. Select Topic ----------->|                               |                            |
     |    (#/topics/:topicId)         |                               |                            |
     |                                |--- ensure registry loaded --->| (if deep-link cold start,  |
     |                                |<-- TopicMeta (file) ----------|  fetch topics.json first)  |
     |                                |                               |                            |
     |                                |--- check topic cache -------->|                            |
     |                                |<-- miss ----------------------|                            |
     |                                |                               |                            |
     |                                |--- GET ${BASE_URL}data/topics/<file> --------------------->|
     |                                |<-- 200 OK (JSON) ------------------------------------------|
     |                                |                               |                            |
     |                                |--- validateTopicData() ------>|                            |
     |                                |--- store TopicData ---------->|                            |
     |                                |--- sync wordCount & clamp --->| (read localStorage index)  |
     |<-- Render StudyView -----------|                               |                            |
     |                                |                               |                            |
     |--- 3. Re-open Same Topic ----->|                               |                            |
     |                                |--- check topic cache -------->|                            |
     |                                |<-- hit (instant) -------------|                            |
     |<-- Render StudyView -----------|                               |                            |
```

Key properties of this lifecycle:
- **In-memory caching**: Both `TopicsRegistry` and loaded `TopicData` objects are cached in a module-scoped `Map` for the lifetime of the browser tab. Re-visiting `TopicsView` or switching back to a previously opened topic requires zero additional network requests.
- **Deep-link resilience**: If a user bookmarks or refreshes `#/topics/everyday-objects`, `StudyView` ensures `topics.json` is loaded first so it can resolve the topic's `file` path and validate that the `topicId` exists. If `topicId` is not found in the registry, `StudyView` renders an `ErrorState` ("Topic not found") with a link back to `TopicsView`.

---

### 8.3 Zero-Code Contributor Guides

#### Guide A: Adding a New Topic (No Code Changes)

1. **Choose a URL-safe topic ID**: Use lowercase kebab-case, e.g., `travel-basics`.
2. **Create the topic JSON file**: Add `public/data/topics/travel-basics.json` following the Section 7.3 schema (`schemaVersion: 1`, `topicId: "travel-basics"`, `words: [...]`).
3. **Register the topic**: Open `public/data/topics.json` and append a new object to the `topics` array with matching `id`, `file: "travel-basics.json"`, localized `title` and `description`, accurate `wordCount`, `languages`, and optional `level`/`tags`.
4. **Verify**: Validate JSON syntax (and optionally preview locally via `npm run dev` or `npm run preview`).
5. **Publish**: Commit and push to the deployment branch; GitHub Actions builds and deploys the updated static files automatically.

#### Guide B: Adding a New Language (No Code Changes)

1. **Register the language**: Add a new entry to `supportedLanguages` in `public/data/topics.json` (e.g., `{ "code": "es", "name": "Spanish", "nativeName": "Español" }`).
2. **Update topic metadata**: For each topic that will support the new language, add its localized `title` and `description` entries and append the language code (e.g., `"es"`) to that topic's `languages` array in `public/data/topics.json`.
3. **Add card translations**: In each participating `public/data/topics/<topic-id>.json`, add the new language key under `words[].translations` (with at least `text`, plus optional `article`, `plural`, `example`, `notes`).
4. **Incremental rollout**: Not every topic needs to be translated at once. Topics without the new language simply omit it from their `languages` array, and cards missing a translation for the active language render a safe inline fallback placeholder rather than crashing.

*Note on UI chrome localization (`uiLang`)*: Adding a language to `topics.json` immediately makes it available for flashcard study (`sourceLang` / `targetLang`). If UI labels (buttons, headings) do not yet have translations for that language, `uiLang` automatically falls back to the default UI locale.

---

### 8.4 Handling `wordCount` Discrepancies

Because `topics.json` and `topics/<file>.json` are edited manually, `TopicMeta.wordCount` can drift from the actual number of valid items in `TopicData.words`.

To prevent UI bugs or out-of-bounds navigation:

1. **Before load (`TopicsView`)**: `TopicMeta.wordCount` is used strictly as an informational badge hint on `TopicCard`.
2. **After load (`StudyView`)**: `actualCount = validatedWords.length` is the **single source of truth** for:
   - `ProgressBar` total count (`currentIndex + 1` of `actualCount`).
   - Next/Previous bounds and `SessionComplete` detection.
   - Clamping persisted `currentIndex` from `localStorage`.
3. **In-memory reconciliation**: Once a topic file is loaded, the in-memory `TopicMeta.wordCount` can be updated to `actualCount` so returning to `TopicsView` displays the exact count without re-fetching.
4. **Development/CI guard (recommended)**: In development mode, log a `console.warn` when `topicMeta.wordCount !== validatedWords.length`. A lightweight validation script can also be added to CI later to flag mismatches in Pull Requests.

---

## 9. State & Settings Model

### 9.1 Separation of Concerns (Three State Layers)

Application state is managed with **Pinia (Setup Stores)** for shared, persistent domains (`useSettingsStore`, `useTopicsStore`, `useProgressStore`) and a Vue 3 composable (`useStudySession`) for ephemeral session state. State is partitioned into three distinct layers by lifetime and responsibility:

```text
+-------------------------------------------------------------------------+
| 1. PERSISTENT STATE (localStorage, survives reload)                     |
|    - flashcards:v1:settings  (sourceLang, targetLang, uiLang, theme)    |
|    - flashcards:v1:progress  ({ [topicId]: { currentIndex, updatedAt }})|
+-------------------------------------------------------------------------+
                                   |
                        hydrated on startup /
                        debounced or immediate write
                                   v
+-------------------------------------------------------------------------+
| 2. SESSION STATE (in-memory, scoped to active StudyView session)        |
|    - currentIndex (active card position in current order)               |
|    - isFlipped (front vs back face)                                     |
|    - isShuffled (boolean, always false on new session)                  |
|    - shuffledOrder (number[] index permutation when shuffled)           |
|    - isCompleted (true after advancing past last card)                  |
+-------------------------------------------------------------------------+
                                   ^
                        reads validated deck from
                                   |
+-------------------------------------------------------------------------+
| 3. ASYNC FETCH STATE (in-memory, per resource + cache)                  |
|    - registryStatus: idle | loading | ready | empty | error             |
|    - topicStatus:    idle | loading | ready | empty | error             |
|    - error:          { code, message, retryable } | null                |
|    - cache:          registry + Map<topicId, TopicData>                 |
+-------------------------------------------------------------------------+
```

#### State Inventory & Ownership

| State Field | Layer | Owner Store / Composable | Initial / Default Value | Reset Trigger |
| :--- | :--- | :--- | :--- | :--- |
| `settings.sourceLang` | Persistent | `useSettingsStore` | From `topics.json` (`"de"`) | User changes in `SettingsModal` or `DirectionToggle` |
| `settings.targetLang` | Persistent | `useSettingsStore` | From `topics.json` (`"uk"`) | User changes in `SettingsModal` or `DirectionToggle` |
| `settings.uiLang` | Persistent | `useSettingsStore` | `"uk"` (or `defaultTargetLang`) | User changes in `SettingsModal` |
| `settings.theme` | Persistent | `useSettingsStore` | `"system"` | User changes in `SettingsModal` |
| `progress[topicId]` | Persistent | `useProgressStore` | `{ currentIndex: 0, updatedAt }` | Card navigation in sequential mode; **Reset Progress** action |
| `isFlipped` | Session | `useStudySession` | `false` | Card change, direction swap, shuffle toggle, restart |
| `isShuffled` | Session | `useStudySession` | `false` | Route leave (`StudyView` unmount) or user toggle |
| `shuffledOrder` | Session | `useStudySession` | `[]` | Generated on Shuffle ON; cleared on Shuffle OFF / unmount |
| `sessionCursor` | Session | `useStudySession` | `0` (when shuffled) | Incremented/decremented while `isShuffled === true` |
| `isCompleted` | Session | `useStudySession` | `false` | Set `true` after last card; reset on Restart or topic change |
| `registryStatus` | Async Fetch | `useTopics` | `'idle'` | Transitions `idle --> loading --> ready | empty | error` |
| `topicStatus` | Async Fetch | `useStudySession` | `'idle'` | Transitions on topic change or retry |

---

### 9.2 Per-Session Shuffle Mechanics

Shuffle is strictly **ephemeral in-memory** so that random practice never corrupts a learner's saved sequential place in a topic:

1. **Sequential mode (`isShuffled === false`)**:
   - The active card is `deck[currentIndex]`.
   - Moving Next/Previous updates `currentIndex` and persists `{ currentIndex, updatedAt }` to `flashcards:v1:progress[topicId]`.
2. **Enabling Shuffle (`isShuffled === true`)**:
   - Generates a Fisher-Yates shuffled array of indices `[0..deck.length - 1]` stored in `shuffledOrder`.
   - Sets `sessionCursor = 0`, `isFlipped = false`, `isCompleted = false`.
   - The active card is `deck[shuffledOrder[sessionCursor]]`.
   - Moving Next/Previous updates `sessionCursor` **in memory only**; `localStorage` is **not** written.
3. **Disabling Shuffle (`isShuffled === false`)**:
   - Clears `shuffledOrder`, sets `isFlipped = false`, and resumes sequential mode at the preserved `currentIndex` from `useProgress` (clamped to `deck.length - 1`).
4. **Leaving the topic or reloading**:
   - `isShuffled` resets to `false`, and the user's sequential progress remains intact.

---

### 9.3 `localStorage` Key Schema & Versioning

All persisted keys use a versioned application namespace (`flashcards:v1:`).

> **GitHub Pages Origin Note**: Every repository published under `https://<username>.github.io/<repo>/` shares the same browser origin (`https://<username>.github.io`) and therefore the same `localStorage` pool. Using an explicit `flashcards:v1:` prefix prevents key collisions with other static projects hosted under the same GitHub account.

#### Key 1: `flashcards:v1:settings`

Stores user preferences across sessions.

```json
{
  "sourceLang": "de",
  "targetLang": "uk",
  "uiLang": "uk",
  "theme": "system"
}
```

Validation rules on hydration:
- `theme` must be one of `"system" | "light" | "dark"`; otherwise fall back to `"system"`.
- `sourceLang` and `targetLang` are validated against `topics.json`'s `supportedLanguages` once the registry loads. If a stored language code is no longer supported or `sourceLang === targetLang`, reset to `defaultSourceLang` / `defaultTargetLang`.
- `uiLang` falls back to default UI locale if unrecognized.

#### Key 2: `flashcards:v1:progress`

Stores sequential card position per topic ID.

```json
{
  "everyday-objects": {
    "currentIndex": 3,
    "updatedAt": "2026-12-18T19:45:12.000Z"
  },
  "food-and-drink": {
    "currentIndex": 11,
    "updatedAt": "2026-12-17T08:15:00.000Z"
  }
}
```

Validation rules on hydration:
- Entries with non-integer or negative `currentIndex` default to `0`.
- Orphaned entries (topics later removed from `topics.json`) are ignored silently and do not cause errors.

#### Versioning Strategy

If a future release introduces a breaking storage format change, it will write to `flashcards:v2:*` and run a one-time read-and-migrate routine from `flashcards:v1:*` on startup, preserving existing user progress where possible.

---

### 9.4 Safe Storage Wrapper & Index Clamping

Direct calls to `window.localStorage.getItem` / `setItem` can throw exceptions in restricted environments (Safari private browsing, disabled storage policies, full quota, or manually corrupted values). All persistence must pass through a single safe wrapper (`src/data/storage.ts`):

1. **Safe Read (`readStorage<T>(key, fallback, validator)`)**:
   - Wraps `localStorage.getItem(key)` and `JSON.parse(...)` in `try / catch`.
   - Runs a lightweight shape validator on the parsed value.
   - Returns `fallback` on any error (`SecurityError`, `SyntaxError`, or invalid shape) without throwing.
2. **Safe Write (`writeStorage<T>(key, value)`)**:
   - Wraps `localStorage.setItem(key, JSON.stringify(value))` in `try / catch`.
   - Catches `QuotaExceededError` and `SecurityError`, logs a non-intrusive warning, and keeps the state working in memory for the current session.
3. **Clamping `currentIndex` When a Topic Shrinks**:
   - If a contributor removes cards from a topic JSON file, a user's saved `currentIndex` may exceed the new `deck.length - 1`.
   - Whenever a topic deck is loaded, `StudyView` computes:
     ```ts
     const clampedIndex =
       deck.length === 0
         ? 0
         : Math.max(0, Math.min(savedIndex, deck.length - 1));
     ```
   - If `clampedIndex !== savedIndex`, the clamped value is applied immediately so `FlashcardItem` never renders `undefined`.

---

### 9.5 Explicit Limitations of Client-Only Storage

Because the application runs exclusively on GitHub Pages with no backend or user accounts, `localStorage` persistence carries explicit, accepted limitations for v1:

- **Device- and browser-bound**: Progress and settings do not synchronize across devices (e.g., laptop vs. phone) or across different browsers on the same machine.
- **Volatile on site-data wipe**: Clearing browser storage, cookies/site data, or using ephemeral/incognito sessions permanently resets saved progress and settings.
- **Shared origin quota**: On `username.github.io`, the browser's ~5 MB `localStorage` quota is shared across all repositories hosted under that account (though this app stores only a few kilobytes of JSON).
- **No multi-user profiles**: Multiple learners sharing the same browser profile share one `flashcards:v1:*` state.
