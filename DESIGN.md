# Design System — Flashcards on GitHub Pages

Extracted from `src/styles/tokens.css`.

## 1. Color Palette

### Light Theme (Paper & Ink)
- **Background (`--color-bg`):** `#f9f6f0`
- **Surface (`--color-surface`):** `#ffffff`
- **Surface Elevated (`--color-surface-elevated`):** `#fffdf9`
- **Surface Muted (`--color-surface-muted`):** `#f1ece3`
- **Text Primary (`--color-text`):** `#1e1b18` (WCAG 2.1 AA >= 4.5:1)
- **Text Muted (`--color-text-muted`):** `#5c554e`
- **Border (`--color-border`):** `#ddd5c7`
- **Border Strong (`--color-border-strong`):** `#8a8075` (UI controls >= 3:1)
- **Accent (`--color-accent`):** `#2557a7`
- **Accent Hover (`--color-accent-hover`):** `#1d4688`
- **Accent Subtle (`--color-accent-subtle`):** `#ebf1fa`
- **Accent Text (`--color-accent-text`):** `#ffffff`
- **Focus Ring (`--color-focus-ring`):** `#2557a7`

### Dark Theme (Charcoal)
- **Background (`--color-bg`):** `#171513`
- **Surface (`--color-surface`):** `#221f1c`
- **Surface Elevated (`--color-surface-elevated`):** `#2b2723`
- **Surface Muted (`--color-surface-muted`):** `#2e2a25`
- **Text Primary (`--color-text`):** `#f4efe6`
- **Text Muted (`--color-text-muted`):** `#beb5a8`
- **Border (`--color-border`):** `#3d3731`
- **Border Strong (`--color-border-strong`):** `#92887d`
- **Accent (`--color-accent`):** `#7baef7`
- **Accent Hover (`--color-accent-hover`):** `#99c2fa`
- **Accent Subtle (`--color-accent-subtle`):** `#1e2c42`
- **Accent Text (`--color-accent-text`):** `#101722`
- **Focus Ring (`--color-focus-ring`):** `#7baef7`

### Semantic Status
- **Success (`--color-success`):** `#1b6e3a` (light) / `#6ed292` (dark)
- **Warning (`--color-warning`):** `#8f5100` (light) / `#f0b45b` (dark)
- **Danger (`--color-danger`):** `#b3261e` (light) / `#f28b82` (dark)

### German Article Accents
- **der:** `#1e56a0` on `#ebf2fc` (light) | `#8ab8f8` on `#1d2c44` (dark)
- **die:** `#a82848` on `#fcecef` (light) | `#f28da5` on `#3e1d27` (dark)
- **das:** `#1b6e47` on `#eaf6f0` (light) | `#74d6a3` on `#1a3628` (dark)

## 2. Typography
- **Sans (`--font-sans`):** `system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`
- **Mono (`--font-mono`):** `ui-monospace, 'SFMono-Regular', Menlo, Monaco, Consolas, monospace`
- **Sizes:** `xs` (`0.75rem`), `sm` (`0.875rem`), `base` (`1.0625rem`), `lg` (`1.1875rem`), `xl` (`1.375rem`), `2xl` (`1.625rem`), `3xl` (`2.25rem`), `article` (`1.25rem`)
- **Line Heights:** `tight` (`1.25`), `normal` (`1.5`), `relaxed` (`1.65`)
- **Weights:** `normal` (`400`), `medium` (`500`), `semibold` (`600`), `bold` (`700`)

## 3. Spacing, Radii & Elevation
- **Spacing:** `4px` (`0.25rem`) to `48px` (`3rem`) scale (`--space-1`..`--space-12`)
- **Radii:** `sm` (`0.375rem`), `md` (`0.625rem`), `lg` (`1rem`), `xl` (`1.25rem`), `full` (`9999px`)
- **Shadows:** `sm`, `md`, `lg` (warm ink-tinted in light mode, deep charcoal in dark mode)

## 4. Motion & Layout
- **Transitions:** `fast` (`150ms ease`), `base` (`220ms ease`), `flip` (`420ms cubic-bezier(0.22, 1, 0.36, 1)`)
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` disables 3D flip rotation and falls back to opacity.
- **Touch Target Minimum:** `44px` (`--touch-target-min`)
- **Container Max Width:** `1240px` (`--container-max-width`)
- **Card Max Width:** `680px` (`--card-max-width`)
