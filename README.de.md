**Sprachen:** [English](README.md) · [Українська](README.uk.md) · [Deutsch](README.de.md)

# Flashcards on GitHub Pages

Eine schlanke, statische Webanwendung zum Lernen von Fremdsprachen mit interaktiven Lernkarten. Läuft direkt auf GitHub Pages – ganz ohne Backend oder Datenbank.

## Tech-Stack

- **Framework:** Vue 3 (Composition API)
- **Build-Tool:** Vite
- **Sprache:** TypeScript (Strict Mode)
- **Routing:** Vue Router (Hash Mode für statische GitHub-Pages-Kompatibilität)
- **State-Management:** Pinia
- **Styling:** Vanilla CSS mit Design-Tokens
- **Unit- & Komponententests:** Vitest + Vue Test Utils
- **End-to-End-Tests:** Playwright
- **Linting:** ESLint (`eslint-plugin-vue`, `typescript-eslint`)
- **CI/CD & Hosting:** GitHub Actions + GitHub Pages

## Hauptfunktionen

- **Mehrsprachige Lernkarten (DE / UK / EN):** Wechseln Sie zwischen Ausgangs- und Zielsprache (Deutsch, Ukrainisch, Englisch) und lernen Sie kuratierte Themenbereiche.
- **3D-Kartenwendung & Barrierefreiheit:** Flüssige 3D-Flip-Animation mit Unterstützung für `prefers-reduced-motion` und Tastatursteuerung.
- **Fortschrittsspeicherung:** Lernfortschritt, Spracheinstellungen und Sitzungsstatus werden automatisch im `localStorage` gespeichert.
- **JSON-Inhalte ohne Programmieraufwand:** Fügen Sie neue Themen, Vokabeln oder Sprachen einfach über JSON-Dateien in `public/data/` hinzu – ohne Änderungen an TypeScript oder Vue.
- **GitHub-Pages-Subpath-Unterstützung:** Konfigurierbares `VITE_BASE_PATH` in `vite.config.ts`, sodass Assets sauber unter `/<repo-name>/` aufgelöst werden.

---

## Erste Schritte

### Voraussetzungen

- **Node.js** 20+ (in der CI wird Node 24 verwendet)
- **npm** (im Lieferumfang von Node.js enthalten)

### 1. Installation & lokale Entwicklung

Repository klonen, Abhängigkeiten installieren und den Entwicklungsserver starten:

```bash
npm install
npm run dev
```

Vite gibt eine lokale URL aus (standardmäßig `http://localhost:5173/`), unter der die App mit Hot Reload läuft.

### 2. Tests & Qualitätsprüfungen ausführen

Unit-/Komponententests, Datenvalidierung, Linting und Type-Checking ausführen:

```bash
# Unit- & Komponententests (Vitest)
npm run test

# Statische JSON-Daten in public/data/ validieren
npm run validate:data

# Code mit ESLint prüfen
npm run lint

# TypeScript-Typprüfung (vue-tsc)
npm run type-check
```

Für End-to-End-Tests (E2E) mit Playwright zunächst den Chromium-Browser installieren:

```bash
npx playwright install chromium
npm run build
npm run test:e2e
```

> **Hinweis:** Auf Linux-Systemen ohne vorinstallierte Browser-Abhängigkeiten verwenden Sie `npx playwright install --with-deps chromium`.

### 3. Produktions-Build erstellen

Standard-Build im Verzeichnis `dist/` erstellen:

```bash
npm run build
```

Build für einen GitHub-Pages-Subpath (passend zum Namen dieses Repositories):

```bash
VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/ npm run build
```

Produktions-Build vor dem Deployment lokal testen:

```bash
npm run preview
```

---

## Neue Themen oder Sprachen hinzufügen

Alle Lernkarten-Daten liegen in `public/data/` und werden durch `scripts/validate-data.mjs` validiert.

1. **Themendatei anlegen** unter `public/data/topics/<id>.json`:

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

   Optionale Übersetzungsfelder sind `article`, `plural`, `example` und `notes`.

2. **Thema (oder neue Sprache) in `public/data/topics.json` registrieren:**
   - Fügen Sie unter `topics` einen Eintrag mit `id`, lokalisiertem `title`, optionaler lokalisierter `description`, `wordCount` (entspricht der Anzahl der Einträge in `words`) und `file` (z. B. `"topics/my-topic.json"`) hinzu.
   - Um eine neue Sprache hinzuzufügen, ergänzen Sie `{ "code", "name", "nativeName" }` in `supportedLanguages` und fügen Sie Übersetzungen für diesen `code` in den Themendateien hinzu.

3. **JSON-Änderungen vor dem Commit validieren:**

   ```bash
   npm run validate:data
   ```

---

## Deployment auf GitHub Pages

Das Deployment erfolgt automatisiert über [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml).

### 1. GitHub Actions als Pages-Quelle aktivieren

Konfigurieren Sie das GitHub-Repository vor dem ersten Deployment so, dass Pages über GitHub Actions bereitgestellt wird:

- **Über die GitHub-Oberfläche:** Öffnen Sie **Settings → Pages → Build and deployment → Source** und wählen Sie **GitHub Actions**.
- **Über die GitHub CLI (`gh`):**

  ```bash
  gh api -X PUT repos/<owner>/<repo>/pages -f build_type=workflow
  ```

  *(Falls GitHub Pages für das Repository noch nicht aktiviert wurde, verwenden Sie `-X POST` statt `-X PUT`.)*

### 2. Automatisches Deployment

- Jeder Push auf `push-for-deployment` (oder ein manueller Start über **Actions → CI/CD and Deploy to GitHub Pages → Run workflow**) führt Linting, Type-Checking, Unit-Tests und Datenvalidierung aus, erstellt genau einen Build mit `VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/`, führt darauf die Playwright-E2E-Tests aus und veröffentlicht `dist/` auf GitHub Pages.
- Pull Requests auf `master` oder `push-for-deployment` führen alle Qualitätsprüfungen und den Build ohne Deployment aus.
- Falls Deployment-Branches eingeschränkt sind, stellen Sie sicher, dass `push-for-deployment` unter **Settings → Environments → `github-pages` → Deployment branches and tags** erlaubt ist.
