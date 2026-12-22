**Languages:** [English](README.md) · [Українська](README.uk.md) · [Deutsch](README.de.md)

# Flashcards on GitHub Pages

A lightweight, static web application for learning foreign languages with interactive flashcards. Built to run directly on GitHub Pages without a backend or database.

## Tech Stack

- **Framework:** Vue 3 (Composition API)
- **Build Tool:** Vite
- **Language:** TypeScript (strict mode)
- **Routing:** Vue Router (Hash Mode for static GitHub Pages compatibility)
- **State Management:** Pinia
- **Styling:** Vanilla CSS with design tokens
- **Unit & Component Testing:** Vitest + Vue Test Utils
- **End-to-End Testing:** Playwright
- **Linting:** ESLint (`eslint-plugin-vue`, `typescript-eslint`)
- **CI/CD & Hosting:** GitHub Actions + GitHub Pages

## Key Features

- **Multilingual Flashcards (DE / UK / EN):** Switch between source and target languages (German, Ukrainian, English) and study curated vocabulary topics.
- **3D Card Flip & Accessibility:** Smooth 3D flip animation with `prefers-reduced-motion` support and keyboard navigation.
- **Progress Persistence:** Study progress, language preferences, and session state are saved automatically in `localStorage`.
- **Zero-Code JSON Content Authoring:** Add new topics, words, or languages by editing JSON files under `public/data/`—no TypeScript or Vue changes required.
- **GitHub Pages Subpath Support:** Configurable `VITE_BASE_PATH` in `vite.config.ts` so assets resolve cleanly under `/<repo-name>/`.

---

## Getting Started

### Prerequisites

- **Node.js** 20+ (CI uses Node 24)
- **npm** (included with Node.js)

### 1. Installation & Local Development

Clone the repository, install dependencies, and start the development server:

```bash
npm install
npm run dev
```

Vite will print a local URL (typically `http://localhost:5173/`) where you can use the app with hot reload.

### 2. Running Tests & Quality Checks

Run unit/component tests, data validation, linting, and type-checking:

```bash
# Unit & component tests (Vitest)
npm run test

# Validate static JSON data in public/data/
npm run validate:data

# Lint code (ESLint)
npm run lint

# TypeScript type-check (vue-tsc)
npm run type-check
```

For end-to-end (E2E) tests with Playwright, install the Chromium browser binary first:

```bash
npx playwright install chromium
npm run build
npm run test:e2e
```

> **Note:** On Linux systems missing system browser libraries, run `npx playwright install --with-deps chromium`.

### 3. Building for Production

Create a standard production build in `dist/`:

```bash
npm run build
```

To build for a GitHub Pages repository subpath (matching this repository's name):

```bash
VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/ npm run build
```

Preview the production build locally before deploying:

```bash
npm run preview
```

---

## Adding New Topics or Languages

All flashcard content lives in `public/data/` and is validated by `scripts/validate-data.mjs`.

1. **Create a topic file** at `public/data/topics/<id>.json`:

   ```json
   {
     "schemaVersion": 1,
     "id": "my-topic",
     "words": [
       {
         "id": "word-1",
         "translations": {
           "de": {
             "text": "Tisch",
             "article": "der",
             "plural": "Tische",
             "example": "Das Buch liegt auf dem Tisch.",
             "notes": "Masculine noun"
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
       }
     ]
   }
   ```

   Optional translation fields are `article`, `plural`, `example`, and `notes`.

2. **Register the topic (or a new language)** in `public/data/topics.json`:
   - Add an entry to `topics` with `id`, localized `title`, optional localized `description`, `wordCount` (matching the number of items in `words`), and `file` (e.g. `"topics/my-topic.json"`).
   - To add a new language, add its `{ "code", "name", "nativeName" }` entry to `supportedLanguages` and provide translations for that `code` in your topic files.

3. **Validate your JSON changes** before committing:

   ```bash
   npm run validate:data
   ```

---

## Deploying to GitHub Pages

Deployment is automated via [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml).

### 1. Enable GitHub Actions as the Pages Source

Before the first deployment, configure your GitHub repository to deploy Pages from GitHub Actions:

- **Via GitHub UI:** Go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
- **Via GitHub CLI (`gh`):**

  ```bash
  gh api -X PUT repos/<owner>/<repo>/pages -f build_type=workflow
  ```

  *(If Pages has not been enabled yet on the repository, use `-X POST` instead of `-X PUT`.)*

### 2. Automatic Deployment

- Every push to `push-for-deployment` (or manual trigger via **Actions → CI/CD and Deploy to GitHub Pages → Run workflow**) runs linting, type-checking, unit tests, data validation, builds once with `VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/`, runs Playwright E2E tests against that build, and deploys `dist/` to GitHub Pages.
- Pull requests targeting `master` or `push-for-deployment` run all quality checks and the build without deploying.
- Ensure `push-for-deployment` is allowed under **Settings → Environments → `github-pages` → Deployment branches and tags** if deployment branch restrictions are enabled.
