import { execSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { expect, test, type Locator, type Page } from '@playwright/test';

const SUBPATH_PREFIX = '/Flashcards-on-Git-Hub-Pages';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const VIEWPORTS = [
  { name: 'Desktop', width: 1280, height: 800 },
  { name: 'Tablet', width: 768, height: 1024 },
  { name: 'Mobile', width: 375, height: 812 },
] as const;

function startStaticSubpathServer(
  rootDir: string,
  prefix: string,
): Promise<{ server: http.Server; baseUrl: string }> {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url ?? '/').split('?')[0] ?? '/';
      if (!urlPath.startsWith(prefix)) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }

      const relativePath = urlPath.slice(prefix.length).replace(/^\/+/, '');
      const targetPath = path.resolve(rootDir, relativePath || 'index.html');
      if (!targetPath.startsWith(rootDir)) {
        res.statusCode = 403;
        res.end('Forbidden');
        return;
      }

      const filePath =
        fs.existsSync(targetPath) && fs.statSync(targetPath).isFile()
          ? targetPath
          : path.join(rootDir, 'index.html');

      if (!fs.existsSync(filePath)) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }

      const ext = path.extname(filePath);
      res.setHeader('Content-Type', MIME_TYPES[ext] ?? 'application/octet-stream');
      res.statusCode = 200;
      fs.createReadStream(filePath).pipe(res);
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address() as AddressInfo;
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${address.port}${prefix}/`,
      });
    });
  });
}

function attachNetworkAndErrorWatchers(page: Page, baseUrl: string) {
  const failedRequests: string[] = [];
  const badStatuses: Array<{ url: string; status: number }> = [];
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on('response', (response) => {
    const url = response.url();
    if (url.startsWith(baseUrl) && response.status() >= 400) {
      badStatuses.push({ url, status: response.status() });
    }
  });
  page.on('requestfailed', (request) => {
    failedRequests.push(`${request.url()} (${request.failure()?.errorText ?? 'failed'})`);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  return {
    assertClean() {
      expect(failedRequests, 'failed network requests').toEqual([]);
      expect(badStatuses, 'HTTP >= 400 responses').toEqual([]);
      expect(consoleErrors, 'console.error messages').toEqual([]);
      expect(pageErrors, 'uncaught page errors').toEqual([]);
    },
  };
}

async function assertNoHorizontalOverflow(page: Page, contextLabel: string): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `${contextLabel}: scrollWidth (${metrics.scrollWidth}) <= innerWidth (${metrics.innerWidth})`,
  ).toBeLessThanOrEqual(metrics.innerWidth);
}

async function assertInteractiveTouchTargets(page: Page, contextLabel: string): Promise<void> {
  const violations = await page.evaluate(() => {
    const selector = 'button, a[href], select, [role="button"]';
    const elements = Array.from(document.querySelectorAll<HTMLElement>(selector));
    const bad: Array<{ tag: string; text: string; width: number; height: number }> = [];

    for (const el of elements) {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') {
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        continue;
      }
      if (rect.width < 43.5 || rect.height < 43.5) {
        bad.push({
          tag: `${el.tagName.toLowerCase()}.${Array.from(el.classList).join('.')}`,
          text: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 40),
          width: Math.round(rect.width * 100) / 100,
          height: Math.round(rect.height * 100) / 100,
        });
      }
    }
    return bad;
  });

  expect(violations, `${contextLabel}: touch target >= 44x44 violations`).toEqual([]);
}

async function getContrastSample(locator: Locator): Promise<{
  fg: string;
  bg: string;
  ratio: number;
  isLargeText: boolean;
}> {
  return locator.evaluate((el) => {
    function parseRgb(color: string): [number, number, number, number] {
      const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!match) {
        return [0, 0, 0, 1];
      }
      return [
        Number(match[1]),
        Number(match[2]),
        Number(match[3]),
        match[4] !== undefined ? Number(match[4]) : 1,
      ];
    }

    function resolveOpaqueBg(node: Element | null): [number, number, number] {
      let current: Element | null = node;
      while (current) {
        const bg = parseRgb(window.getComputedStyle(current).backgroundColor);
        if (bg[3] > 0.9) {
          return [bg[0], bg[1], bg[2]];
        }
        current = current.parentElement;
      }
      return [255, 255, 255];
    }

    function relativeLuminance([r, g, b]: [number, number, number]): number {
      const toLinear = (c: number) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
    }

    const style = window.getComputedStyle(el);
    const fgRgba = parseRgb(style.color);
    const fg: [number, number, number] = [fgRgba[0], fgRgba[1], fgRgba[2]];
    const bg = resolveOpaqueBg(el);

    const l1 = relativeLuminance(fg);
    const l2 = relativeLuminance(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);

    const fontSize = parseFloat(style.fontSize);
    const fontWeight = parseInt(style.fontWeight, 10) || 400;
    const isLargeText = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);

    return {
      fg: style.color,
      bg: `rgb(${bg[0]}, ${bg[1]}, ${bg[2]})`,
      ratio: Math.round(ratio * 100) / 100,
      isLargeText,
    };
  });
}

test.describe('Task 9.3 Responsive, A11y, Contrast, Motion & Subpath Audit', () => {
  let server: http.Server;
  let baseUrl: string;
  let subpathOutDir: string;

  test.beforeAll(async ({}, testInfo) => {
    subpathOutDir = path.resolve(
      process.cwd(),
      `test-results/audit-subpath-dist-w${testInfo.workerIndex}-${process.pid}`,
    );
    execSync(`npx vite build --outDir "${subpathOutDir}"`, {
      cwd: process.cwd(),
      env: {
        ...process.env,
        VITE_BASE_PATH: `${SUBPATH_PREFIX}/`,
      },
      stdio: 'pipe',
    });

    const started = await startStaticSubpathServer(subpathOutDir, SUBPATH_PREFIX);
    server = started.server;
    baseUrl = started.baseUrl;
  });

  test.afterAll(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    if (subpathOutDir) {
      fs.rmSync(subpathOutDir, { recursive: true, force: true });
    }
  });

  for (const viewport of VIEWPORTS) {
    test(`${viewport.name} (${viewport.width}x${viewport.height}): zero overflow and >=44px touch targets across TopicsView, StudyView, and SettingsModal`, async ({
      page,
    }) => {
      const watcher = attachNetworkAndErrorWatchers(page, baseUrl);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });

      await page.goto(`${baseUrl}#/`);
      await expect(page.locator('#topics-view-heading')).toBeVisible();
      await assertNoHorizontalOverflow(page, `${viewport.name} TopicsView`);
      await assertInteractiveTouchTargets(page, `${viewport.name} TopicsView`);

      // Open SettingsModal on TopicsView
      await page.locator('.app-header__settings-btn').click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await assertNoHorizontalOverflow(page, `${viewport.name} SettingsModal`);
      await assertInteractiveTouchTargets(page, `${viewport.name} SettingsModal`);

      if (viewport.width >= 640) {
        const selectAlignment = await page.evaluate(() => {
          const src = document.querySelector('#settings-source-lang')?.getBoundingClientRect();
          const tgt = document.querySelector('#settings-target-lang')?.getBoundingClientRect();
          if (!src || !tgt) {
            return null;
          }
          return {
            heightDiff: Math.abs(src.height - tgt.height),
            topDiff: Math.abs(src.top - tgt.top),
          };
        });
        expect(selectAlignment).not.toBeNull();
        expect(selectAlignment!.heightDiff, `${viewport.name} SettingsModal select height diff`).toBeLessThanOrEqual(1);
        expect(selectAlignment!.topDiff, `${viewport.name} SettingsModal select top diff`).toBeLessThanOrEqual(1);
      }

      await page.getByTestId('settings-close-btn').click();
      await expect(page.getByRole('dialog')).toBeHidden();

      // Navigate to StudyView (first card is everyday-objects "der Tisch" with article + plural + notes)
      await page.locator('.topic-card').first().click();
      await expect(page.locator('.flashcard')).toBeVisible();
      await assertNoHorizontalOverflow(page, `${viewport.name} StudyView`);
      await assertInteractiveTouchTargets(page, `${viewport.name} StudyView`);

      // Verify FlashcardItem faces do not clip or scroll internally
      const faceMetrics = await page.evaluate(() => {
        const faces = Array.from(document.querySelectorAll<HTMLElement>('.flashcard__face'));
        return faces.map((face) => ({
          scrollHeight: face.scrollHeight,
          clientHeight: face.clientHeight,
        }));
      });
      expect(faceMetrics.length).toBe(2);
      for (const face of faceMetrics) {
        expect(
          face.scrollHeight,
          `${viewport.name} FlashcardItem face scrollHeight (${face.scrollHeight}) <= clientHeight + 2 (${face.clientHeight + 2})`,
        ).toBeLessThanOrEqual(face.clientHeight + 2);
      }

      // Verify StudyControls all fit on a single row (even at 375px Mobile)
      const controlRowTops = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll<HTMLElement>('.study-controls__btn'));
        return buttons.map((btn) => Math.round(btn.getBoundingClientRect().top));
      });
      expect(controlRowTops.length).toBe(3);
      expect(
        Math.max(...controlRowTops) - Math.min(...controlRowTops),
        `${viewport.name} StudyControls single-row alignment`,
      ).toBeLessThanOrEqual(2);

      watcher.assertClean();
    });
  }

  test('Light and Dark themes update computed colors and satisfy WCAG 2.1 AA contrast', async ({
    page,
  }) => {
    const watcher = attachNetworkAndErrorWatchers(page, baseUrl);
    await page.goto(`${baseUrl}#/`);
    await expect(page.locator('#topics-view-heading')).toBeVisible();

    const samplesByTheme: Record<
      'light' | 'dark',
      Record<string, { fg: string; bg: string; ratio: number; isLargeText: boolean }>
    > = {
      light: {},
      dark: {},
    };

    for (const theme of ['light', 'dark'] as const) {
      await page.locator('.app-header__settings-btn').click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await page.getByTestId(`settings-theme-${theme}`).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

      samplesByTheme[theme].modalDialog = await getContrastSample(dialog);
      samplesByTheme[theme].activeThemeBtn = await getContrastSample(
        page.getByTestId(`settings-theme-${theme}`),
      );
      await page.getByTestId('settings-close-btn').click();

      samplesByTheme[theme].body = await getContrastSample(page.locator('body'));
      samplesByTheme[theme].topicCard = await getContrastSample(page.locator('.topic-card').first());
      samplesByTheme[theme].settingsBtn = await getContrastSample(
        page.locator('.app-header__settings-btn'),
      );

      // Check StudyView elements
      await page.locator('.topic-card').first().click();
      await expect(page.locator('.flashcard')).toBeVisible();

      samplesByTheme[theme].flashcardFrontText = await getContrastSample(
        page.locator('.flashcard__face--front .flashcard__text'),
      );
      samplesByTheme[theme].primaryBtn = await getContrastSample(
        page.locator('.study-controls__btn--primary'),
      );
      samplesByTheme[theme].secondaryBtn = await getContrastSample(
        page.locator('.study-controls__btn--secondary'),
      );

      for (const [key, sample] of Object.entries(samplesByTheme[theme])) {
        const minRatio = sample.isLargeText ? 3.0 : 4.5;
        expect(
          sample.ratio,
          `${theme} theme ${key} contrast (${sample.ratio}:1, fg=${sample.fg}, bg=${sample.bg}) >= ${minRatio}:1`,
        ).toBeGreaterThanOrEqual(minRatio);
      }

      await page.locator('.study-view__back').click();
      await expect(page.locator('#topics-view-heading')).toBeVisible();
    }

    // Verify light and dark theme colors actually changed
    expect(samplesByTheme.light.body!.bg).not.toBe(samplesByTheme.dark.body!.bg);
    expect(samplesByTheme.light.body!.fg).not.toBe(samplesByTheme.dark.body!.fg);
    expect(samplesByTheme.light.topicCard!.bg).not.toBe(samplesByTheme.dark.topicCard!.bg);
    expect(samplesByTheme.light.primaryBtn!.bg).not.toBe(samplesByTheme.dark.primaryBtn!.bg);
    expect(samplesByTheme.light.modalDialog!.bg).not.toBe(samplesByTheme.dark.modalDialog!.bg);

    watcher.assertClean();
  });

  test('Full keyboard-only walkthrough with visible focus and SettingsModal focus trap', async ({
    page,
  }) => {
    const watcher = attachNetworkAndErrorWatchers(page, baseUrl);
    await page.goto(`${baseUrl}#/`);
    await expect(page.locator('#topics-view-heading')).toBeVisible();

    // Tab to settings button and open modal with Enter
    const settingsBtn = page.locator('.app-header__settings-btn');
    await settingsBtn.focus();
    await expect(settingsBtn).toBeFocused();
    const outlineStyle = await settingsBtn.evaluate((el) => window.getComputedStyle(el).outlineStyle);
    expect(outlineStyle).not.toBe('none');

    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // Verify focus is inside dialog and Tab / Shift+Tab wrap inside the modal
    const closeBtn = page.getByTestId('settings-close-btn');
    await expect(closeBtn).toBeFocused();

    // Shift+Tab from first focusable wraps to last focusable (dark theme button)
    await page.keyboard.press('Shift+Tab');
    const darkThemeBtn = page.getByTestId('settings-theme-dark');
    await expect(darkThemeBtn).toBeFocused();

    // Tab from last focusable wraps back to first focusable (close button)
    await page.keyboard.press('Tab');
    await expect(closeBtn).toBeFocused();

    // Escape closes modal and restores focus to settings trigger
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(settingsBtn).toBeFocused();

    // Tab to first topic card and activate via Enter
    const firstTopicCard = page.locator('.topic-card').first();
    await firstTopicCard.focus();
    await expect(firstTopicCard).toBeFocused();
    await page.keyboard.press('Enter');

    const flashcard = page.locator('.flashcard');
    await expect(flashcard).toBeVisible();
    await expect(page.locator('.progress-bar__text')).toHaveText('1 / 8');

    // Focus flashcard and flip with Space & Enter
    await flashcard.focus();
    await expect(flashcard).toBeFocused();
    await page.keyboard.press('Space');
    await expect(flashcard).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Enter');
    await expect(flashcard).toHaveAttribute('aria-pressed', 'false');

    // Navigate cards with ArrowRight and ArrowLeft
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.progress-bar__text')).toHaveText('2 / 8');
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('.progress-bar__text')).toHaveText('1 / 8');

    watcher.assertClean();
  });

  test('prefers-reduced-motion: reduce disables 3D rotation on FlashcardItem', async ({ page }) => {
    const watcher = attachNetworkAndErrorWatchers(page, baseUrl);
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await page.goto(`${baseUrl}#/topics/travel-phrases`);
    const flashcard = page.locator('.flashcard');
    await expect(flashcard).toBeVisible();

    const inner = page.locator('.flashcard__inner');
    const backFace = page.locator('.flashcard__face--back');

    await flashcard.click();
    await expect(flashcard).toHaveAttribute('aria-pressed', 'true');

    const styles = await Promise.all([
      inner.evaluate((el) => {
        const s = window.getComputedStyle(el);
        return { transform: s.transform, transitionDuration: s.transitionDuration };
      }),
      backFace.evaluate((el) => {
        const s = window.getComputedStyle(el);
        return { transform: s.transform, opacity: s.opacity };
      }),
    ]);

    expect(styles[0].transform).toBe('none');
    expect(styles[0].transitionDuration).toBe('0s');
    expect(styles[1].transform).toBe('none');
    await expect(backFace).toHaveCSS('opacity', '1');

    watcher.assertClean();
  });
});
