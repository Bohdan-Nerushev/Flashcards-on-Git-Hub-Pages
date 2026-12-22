# Static Deployment Specification

## Purpose

Ensure the Flashcards application runs entirely as a zero-backend static Single-Page Application on GitHub Pages under a repository subpath, using Hash Mode routing, subpath-safe asset and JSON data resolution, and an automated CI/CD build, test, and deployment pipeline.

## Requirements

### Requirement: Zero-Backend Static Runtime
The application SHALL operate exclusively as static client-side files (HTML, CSS, JavaScript, and JSON vocabulary datasets) with no backend server, API service, database, server-side rendering, or user authentication.

#### Scenario: Application runs from static file hosting
- **WHEN** the built distribution directory is served by a static file host such as GitHub Pages
- **THEN** all views, vocabulary loading, theme/language settings, and study progress function completely in the browser without external API calls or server-side logic

---

### Requirement: Hash Mode URL Routing
The application SHALL use Hash Mode URL routing for all client-side views (`#/` for the topic catalog and `#/topics/:topicId` for topic study sessions) so browser navigation, reloads, and deep links work without custom server rewrite rules.

#### Scenario: Page reload or direct deep link to a topic
- **WHEN** a learner opens or reloads `https://<username>.github.io/<repo>/#/topics/<topic-id>` directly in the browser
- **THEN** the static host serves `index.html` with HTTP 200 (no HTTP 404)
- **AND** the application routes directly to the requested topic's study screen

#### Scenario: Browser Back and Forward navigation
- **WHEN** a learner navigates from `#/` to `#/topics/<topic-id>` and activates the browser Back or Forward button
- **THEN** the application transitions cleanly between the topic catalog and the topic study screen

#### Scenario: Unknown hash route or unknown topic identifier
- **WHEN** a learner navigates to an unrecognized hash path or `#/topics/<unknown-id>`
- **THEN** the application handles the route gracefully without a blank screen or unhandled error (redirecting unknown root paths to `#/` or displaying a recoverable error state with a link back to `#/` for an unknown topic)

---

### Requirement: Subpath Base URL Asset and Data Resolution
All bundled static assets (scripts, stylesheets, icons) and runtime JSON fetches (`data/topics.json` and `data/topics/<topic-id>.json`) SHALL resolve relative to the configured deployment base path so the application works identically at root (`/`) during local development and under a repository subpath (`/<repo>/`) on GitHub Pages.

#### Scenario: Deployed under a GitHub Pages repository subpath
- **WHEN** the application is built with a configured subpath base (for example, `/<repo>/`) and opened at `https://<username>.github.io/<repo>/`
- **THEN** all JavaScript and CSS bundles load from `/<repo>/assets/...` with HTTP 200
- **AND** runtime fetches request `/<repo>/data/topics.json` and `/<repo>/data/topics/<topic-id>.json` with HTTP 200 rather than domain-root `/data/...` paths

#### Scenario: Fresh vocabulary JSON after deployment
- **WHEN** updated vocabulary JSON files are deployed to GitHub Pages and a returning learner visits the site
- **THEN** runtime JSON fetches revalidate with the host (for example, via `no-cache` conditional requests) so updated topic lists and words are retrieved promptly rather than serving stale cached JSON indefinitely

---

### Requirement: Automated CI/CD Quality Gate and GitHub Pages Deployment
An automated CI/CD workflow SHALL validate code quality, automated tests, vocabulary JSON integrity, and the single subpath production build on pull requests (`master` and `push-for-deployment`) and pushes to `push-for-deployment`, deploying the built static artifact to GitHub Pages only after all checks pass on `push-for-deployment` or manual dispatch.

#### Scenario: Pull request triggers verification without deploying
- **WHEN** a pull request is opened or updated against `master` or `push-for-deployment`
- **THEN** the CI workflow runs dependency installation, linting, type-checking, unit/component tests, JSON data validation, the single subpath production build, and end-to-end tests against that build
- **AND** the deployment job does NOT run for pull requests

#### Scenario: Push to deployment branch passes all checks and deploys
- **WHEN** commits are pushed to `push-for-deployment` (or the workflow is triggered manually) and all quality, validation, build, and test steps succeed
- **THEN** the workflow uploads the built static artifact and deploys it to GitHub Pages automatically

#### Scenario: Failing check blocks deployment
- **WHEN** any typecheck, lint, unit/component test, end-to-end test, JSON validation, or build step fails
- **THEN** the CI workflow fails immediately and does NOT deploy a broken build to GitHub Pages
