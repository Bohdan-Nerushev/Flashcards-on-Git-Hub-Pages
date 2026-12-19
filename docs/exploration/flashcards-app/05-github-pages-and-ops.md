# GitHub Pages Deployment and Operations

> Status: Exploration Document (Pre-Implementation)
> Scope: GitHub Pages static hosting constraints, Vite base path & runtime asset loading, Hash Mode routing, GitHub Actions CI/CD workflow, caching, local preview verification, and future-only storage outlook.

---

## 11. GitHub Pages Deployment Architecture

### 11.1 Static Hosting Constraints

The Flashcards application is deployed **exclusively to GitHub Pages**, which imposes clear operational boundaries:

- **Static Files Only:** GitHub Pages serves only static assets (HTML, CSS, JS, JSON, images). There is no server-side rendering, no API runtime, no database, and no server-side authentication.
- **Subpath Deployment:** Project sites are served under a repository subpath:
  `https://<username>.github.io/<repo>/` (for example, `https://<username>.github.io/Flashcards-on-Git-Hub-Pages/`).
- **No Custom Server Rewrites:** GitHub Pages does not support `.htaccess`, Nginx `try_files`, or custom redirect rules for arbitrary SPA paths. Any unknown path returns an HTTP `404` page.
- **Public Assets Only:** Everything in `dist/` (including `public/data/*.json`) is publicly readable over HTTPS. No secrets or private data may be stored in the repository or build output.

---

### 11.2 Vite `base` Path Handling

Because the site is hosted under `/<repo>/` rather than `/`, all built asset URLs (JS bundles, CSS files, icons) must include the repository prefix.

- **Configuration Strategy (`vite.config.ts`):**
  - Use an environment-driven `base` path with a safe repository default so both local development and GitHub Actions deployments work seamlessly:
    - Local dev (`vite`): `/` (or the same subpath if explicitly testing subpath behavior).
    - Production build (`vite build`): `process.env.VITE_BASE_PATH ?? '/Flashcards-on-Git-Hub-Pages/'` (must start and end with `/`).
- **Why Env-Driven Matters:** If the repository is renamed, forked under another name, or later attached to a custom domain (`base: '/'`), the deployment workflow can override `VITE_BASE_PATH` in GitHub Actions without changing application source code.

---

### 11.3 Runtime JSON Fetches via `import.meta.env.BASE_URL`

Static vocabulary files live in `public/data/`:
- `public/data/topics.json`
- `public/data/topics/<topic-id>.json`

Vite copies `public/` directly into `dist/`, preserving the `data/` directory structure. However, **hardcoding root-relative URLs like `fetch('/data/topics.json')` will break on GitHub Pages** because the browser resolves `/data/topics.json` against `https://<username>.github.io/data/topics.json` instead of `https://<username>.github.io/<repo>/data/topics.json`.

**Required Pattern:**
All runtime data fetches must go through the Data Repository using Vite's injected `import.meta.env.BASE_URL`:

```text
topics registry URL:  `${import.meta.env.BASE_URL}data/topics.json`
topic deck URL:       `${import.meta.env.BASE_URL}data/topics/${encodeURIComponent(topicId)}.json`
```

Because Vite guarantees `import.meta.env.BASE_URL` ends with a trailing slash (`/` in dev, `/<repo>/` in prod), concatenating `data/...` without a leading slash produces valid URLs in every environment:
- Local dev (`base: '/'`): `/data/topics.json`
- GitHub Pages (`base: '/Flashcards-on-Git-Hub-Pages/'`): `/Flashcards-on-Git-Hub-Pages/data/topics.json`

---

### 11.4 Hash Mode SPA Routing Rationale

The application uses Vue Router with **`createWebHashHistory()`**:

- Topic catalog route: `#/` (`TopicsView`)
- Study session route: `#/topics/:topicId` (`StudyView`)
- Settings UI: `SettingsModal` (overlay dialog, not a route)

**Why Hash Mode is Chosen for GitHub Pages:**
1. **Zero 404 Errors on Refresh or Deep Links:** Everything after `#` is handled purely by the browser; the HTTP request to GitHub Pages always targets `/<repo>/index.html`, which returns HTTP `200 OK`.
2. **No `404.html` Redirect Hack:** Avoids brittle custom `404.html` scripts that bounce through `sessionStorage` and break browser history or SEO/HTTP status codes.
3. **Subpath-Proof:** Hash fragments work identically whether hosted at `/`, `/<repo>/`, or opened in local `vite preview`.
4. **Bookmarkable & Shareable:** Learners can bookmark or share `#/topics/greetings` directly and land straight in the topic deck.

---

### 11.5 GitHub Actions CI/CD Workflow Design

Deployment is fully automated using GitHub's official Pages Actions (no legacy `gh-pages` branch force-pushes).

```text
+--------------------+     +-------------------------------------------+
|  Trigger           |     |  Job 1: quality-and-build                 |
|                    |     |                                           |
|  - push to main    | --> |  1. actions/checkout                      |
|  - pull_request    |     |  2. actions/setup-node (with npm cache)   |
|  - workflow_dispatch     |  3. npm ci                                |
+--------------------+     |  4. Lint + Typecheck (vue-tsc --noEmit)   |
                           |  5. Unit/Component Tests (vitest run)     |
                           |  6. E2E Tests (playwright test)           |
                           |  7. Optional JSON schema integrity check  |
                           |  8. Build (VITE_BASE_PATH=/<repo>/        |
                           |     npm run build)                        |
                           |  9. actions/upload-pages-artifact (dist/) |
                           +---------------------+---------------------+
                                                 |
                                                 | (only on push to main
                                                 |  or workflow_dispatch)
                                                 v
                           +-------------------------------------------+
                           |  Job 2: deploy                            |
                           |                                           |
                           |  - environment: github-pages              |
                           |  - needs: quality-and-build               |
                           |  - actions/deploy-pages                   |
                           +---------------------+---------------------+
                                                 |
                                                 v
                           +-------------------------------------------+
                           |  Live Site:                               |
                           |  https://<user>.github.io/<repo>/         |
                           +-------------------------------------------+
```

#### Key Workflow Requirements

- **Repository Setting:** In GitHub repository settings -> Pages -> Build and deployment -> Source must be set to **GitHub Actions**.
- **Minimal Permissions:**
  - `contents: read` (checkout code)
  - `pages: write` (deploy to GitHub Pages)
  - `id-token: write` (OIDC token for `actions/deploy-pages`)
- **Concurrency Control:**
  - `group: "pages"`
  - `cancel-in-progress: false` (prevents cancelling an active deployment mid-flight while queuing the latest commit).
- **Pull Request Safety:** PRs run lint, typecheck, tests, and `vite build` to catch broken code or invalid paths before merge, while skipping the `deploy` job.
- **Recommended CI Content Gate (Low-Cost Extension):** Because topics are authored by hand in `public/data/`, adding a lightweight Node validation step in CI (reusing the same schema rules as `src/data/validators.ts`) can verify before deploy that:
  - `public/data/topics.json` is valid JSON matching the expected schema.
  - Every `topicId` listed in `topics.json` has a corresponding `public/data/topics/<topic-id>.json` file.
  - Every topic deck is valid JSON and its `words` array matches expected structure.

---

### 11.6 Caching Considerations for JSON Updates

Static assets on GitHub Pages fall into two distinct caching categories:

| Asset Type | Path in `dist/` | Content-Hashed? | Caching Behavior & Impact |
| :--- | :--- | :--- | :--- |
| **App Bundles (JS/CSS)** | `dist/assets/index-<hash>.js` | Yes (by Vite) | Safe for aggressive browser caching. Every new build generates new filenames referenced by `index.html`. |
| **Entry HTML** | `dist/index.html` | No | Served by GitHub Pages with short cache (`max-age=600`, ~10 min) + `ETag` revalidation. |
| **Vocabulary Data (JSON)** | `dist/data/topics.json`, `dist/data/topics/<id>.json` | No (copied from `public/`) | Served with GitHub Pages default `Cache-Control: max-age=600` + `ETag`. Returning learners may see previous JSON for up to 10 minutes after a deploy unless revalidated. |

#### Practical Mitigation Strategies

1. **Default Revalidation (`fetch(..., { cache: 'no-cache' })`):**
   - Instructs the browser to send a conditional request (`If-None-Match` / `ETag`) to GitHub Pages before using a cached copy. If unchanged, GitHub Pages responds with `304 Not Modified` (minimal bandwidth); if updated, the fresh JSON is downloaded immediately.
2. **In-Memory Session Cache:**
   - Within a single browser session, `useTopics()` and the Data Repository can cache already-fetched decks in memory so navigating back and forth between `#/` and `#/topics/:topicId` is instantaneous without redundant network requests.
3. **Optional Build-Time Version Query Param:**
   - If stronger cache-busting is ever needed, Vite can inject `__APP_BUILD_ID__` (e.g., commit SHA or build timestamp) and append `?v=<buildId>` to `topics.json` requests. For v1, `{ cache: 'no-cache' }` is simpler and sufficient.

---

### 11.7 Local Preview Testing

Before pushing changes or merging a PR, developers should verify the production bundle locally with the exact GitHub Pages subpath:

1. **Build with production base path:**
   - Run `VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/ npm run build`.
2. **Serve production output locally:**
   - Run `npm run preview` (`vite preview`), which serves `dist/` at `http://localhost:4173/Flashcards-on-Git-Hub-Pages/`.
3. **Verification Checklist:**
   - Open `http://localhost:4173/Flashcards-on-Git-Hub-Pages/#/` and confirm `topics.json` loads with HTTP `200` from `/Flashcards-on-Git-Hub-Pages/data/topics.json`.
   - Open a topic (`#/topics/<topic-id>`) and hard-refresh the browser to verify Hash Mode routing works without 404s.
   - Check DevTools Network tab for zero `404` responses on JS, CSS, or JSON assets.
   - Verify `localStorage` entries (`flashcards:v1:settings`, `flashcards:v1:progress`) persist across page reloads.

---

## Future Data Storage Outlook

> **IMPORTANT — FUTURE-ONLY SCOPE:**
> The current application scope is strictly **100% static JSON in `public/data/` + browser `localStorage`** with no backend, no database, and no user accounts. The comparison below is documented solely as a long-term architectural outlook in case future versions introduce cross-device progress sync, community-submitted decks, or very large datasets.

Because the Data Access Layer (`src/data/repository.ts`) and Persistence Layer (`src/data/storage.ts`) are isolated behind clean interfaces, swapping or augmenting the static JSON / `localStorage` backend in a future version would not require rewriting views or components.

### Candidate Free / Stable Options (Future Reference)

| Option | Best Fit For | Free Tier / Stability | Pros | Tradeoffs / Limitations |
| :--- | :--- | :--- | :--- | :--- |
| **GitHub Repo / Raw + Pull Requests** | Curated open-source vocabulary decks contributed by a small group or community. | Free for public repos; very high long-term stability. | Zero new infrastructure; Git history, diffs, and PR review for every word edit; pairs naturally with CI JSON validation; zero runtime cost. | No per-user cloud sync; contributors need a GitHub account (or web editor) to submit changes; GitHub Raw has rate limits if used directly instead of GitHub Pages. |
| **Cloudflare R2 / Workers KV** | Serving large media/audio assets (e.g., pronunciation MP3s) or thousands of decks globally without bloating the Git repo. | Generous free tier (R2: 10 GB storage, zero egress fees; KV: 100k reads/day). | Extremely fast global edge delivery; decouples large content/audio from Git history; simple HTTP JSON reads. | Requires a Cloudflare account and external deployment/upload pipeline; adds CORS configuration; KV is eventually consistent and not a relational DB. |
| **Supabase (Postgres + Auth)** | Cross-device user progress sync, spaced repetition (SRS) schedules, and user-created private decks. | Free tier (500 MB Postgres, 50k MAU auth, row-level security). | Full relational queries, authentication, and real-time sync; clean JS/TS SDK; avoids building a custom backend server. | Free-tier projects pause after 7 days of inactivity; introduces auth UX, privacy/GDPR considerations, and API key/RLS management; fundamentally changes the zero-account simplicity of the app. |

### Migration Readiness Summary

- **Stay Static (Current Scope):** Static JSON in `public/data/` + `localStorage` (`flashcards:v1:settings`, `flashcards:v1:progress`) is the optimal choice for v1 — zero operational cost, zero downtime risk, offline-friendly browser caching, and instant onboarding.
- **If Deck Count or Audio Grows (v2+):** Keep GitHub Pages for the SPA and offload large static assets (audio/large JSON) to Cloudflare R2 while keeping the same `repository.ts` fetch contract.
- **If Cross-Device Sync Is Requested (v3+):** Introduce an optional sync adapter behind `storage.ts` (e.g., Supabase or export/import JSON backup first as a zero-backend stepping stone).
