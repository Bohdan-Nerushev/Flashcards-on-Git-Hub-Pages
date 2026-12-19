import { execSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SUBPATH_PREFIX = '/Flashcards-on-Git-Hub-Pages';
const SUBPATH_OUT_DIR = path.resolve(process.cwd(), 'test-results/subpath-dist');

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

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

async function selectTravelTopic(page: Page): Promise<void> {
  await page.goto('/#/');
  const topicCard = page.locator('.topic-card', { hasText: 'У подорожі' });
  await expect(topicCard).toBeVisible();
  await topicCard.click();
  await expect(page).toHaveURL(/#\/topics\/travel-phrases$/);
  await expect(page.locator('.progress-bar__text')).toHaveText('1 / 6');
}

test.describe('Flashcards E2E', () => {
  test('completes full study happy path with reload persistence and restart', async ({ page }) => {
    await selectTravelTopic(page);

    const flashcard = page.locator('.flashcard');
    const frontText = page.locator('.flashcard__face--front .flashcard__text');
    const progressText = page.locator('.progress-bar__text');

    await expect(frontText).toHaveText('Bahnhof');
    await expect(flashcard).toHaveAttribute('aria-pressed', 'false');

    // Flip via click, then flip back via Space
    await flashcard.click();
    await expect(flashcard).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Space');
    await expect(flashcard).toHaveAttribute('aria-pressed', 'false');

    const prevButton = page.getByRole('button', { name: 'Назад' });
    const nextButton = page.getByRole('button', { name: 'Далі' });
    await expect(prevButton).toBeDisabled();

    // Navigate with buttons and keyboard arrows
    await nextButton.click();
    await expect(progressText).toHaveText('2 / 6');
    await expect(frontText).toHaveText('Fahrkarte');

    await page.keyboard.press('ArrowRight');
    await expect(progressText).toHaveText('3 / 6');
    await expect(frontText).toHaveText('Gleis');

    await page.keyboard.press('ArrowLeft');
    await expect(progressText).toHaveText('2 / 6');

    await prevButton.click();
    await expect(progressText).toHaveText('1 / 6');
    await expect(prevButton).toBeDisabled();

    // Advance to card 3 and reload page at #/topics/travel-phrases
    await nextButton.click();
    await nextButton.click();
    await expect(progressText).toHaveText('3 / 6');
    await expect(frontText).toHaveText('Gleis');

    const reloadResponse = await page.reload();
    expect(reloadResponse?.status()).toBe(200);
    await expect(page).toHaveURL(/#\/topics\/travel-phrases$/);
    await expect(progressText).toHaveText('3 / 6');
    await expect(frontText).toHaveText('Gleis');

    // Complete remaining cards (4, 5, 6 -> Finish)
    await nextButton.click();
    await expect(progressText).toHaveText('4 / 6');
    await nextButton.click();
    await expect(progressText).toHaveText('5 / 6');
    await nextButton.click();
    await expect(progressText).toHaveText('6 / 6');

    const finishButton = page.getByRole('button', { name: 'Завершити' });
    await finishButton.click();

    await expect(page.locator('#session-complete-title')).toHaveText('Набір завершено!');

    // Restart deck
    await page.getByRole('button', { name: 'Почати спочатку' }).click();
    await expect(progressText).toHaveText('1 / 6');
    await expect(frontText).toHaveText('Bahnhof');

    // Return to #/
    await page.locator('.study-view__back').click();
    await expect(page).toHaveURL(/#\/$/);
    await expect(page.locator('#topics-view-heading')).toHaveText('Теми');
  });

  test('DirectionToggle swaps without flashing translation and Shuffle preserves sequential resume index', async ({
    page,
  }) => {
    await selectTravelTopic(page);

    const flashcard = page.locator('.flashcard');
    const frontLang = page.locator('.flashcard__face--front .flashcard__lang');
    const frontText = page.locator('.flashcard__face--front .flashcard__text');
    const directionToggle = page.getByTestId('direction-toggle');
    const progressText = page.locator('.progress-bar__text');

    await expect(directionToggle).toContainText('DE');
    await expect(directionToggle).toContainText('UK');
    await expect(frontLang).toHaveText('DE');
    await expect(frontText).toHaveText('Bahnhof');

    // Flip card to expose back face, then swap direction
    await flashcard.click();
    await expect(flashcard).toHaveAttribute('aria-pressed', 'true');

    await directionToggle.click();

    // Must immediately unflip and show swapped front language without exposing old back
    await expect(flashcard).toHaveAttribute('aria-pressed', 'false');
    await expect(directionToggle).toContainText('UK');
    await expect(directionToggle).toContainText('DE');
    await expect(frontLang).toHaveText('UK');
    await expect(frontText).toHaveText('вокзал');

    // Swap back to DE -> UK and advance to sequential card 2 / 6
    await directionToggle.click();
    await expect(frontLang).toHaveText('DE');
    await page.getByRole('button', { name: 'Далі' }).click();
    await expect(progressText).toHaveText('2 / 6');
    await expect(frontText).toHaveText('Fahrkarte');

    // Enable shuffle: starts shuffled session at 1 / 6 without overwriting sequential progress
    const shuffleButton = page.locator('.study-controls__btn--toggle');
    await expect(shuffleButton).toContainText('Перемішати');
    await shuffleButton.click();
    await expect(shuffleButton).toHaveAttribute('aria-pressed', 'true');
    await expect(shuffleButton).toContainText('Перемішано');
    await expect(progressText).toHaveText('1 / 6');

    // Navigate inside shuffled mode
    await page.getByRole('button', { name: 'Далі' }).click();
    await expect(progressText).toHaveText('2 / 6');

    // Disable shuffle: restores preserved sequential index (2 / 6: Fahrkarte)
    await shuffleButton.click();
    await expect(shuffleButton).toHaveAttribute('aria-pressed', 'false');
    await expect(shuffleButton).toContainText('Перемішати');
    await expect(progressText).toHaveText('2 / 6');
    await expect(frontText).toHaveText('Fahrkarte');
  });

  test('SettingsModal updates UI language (uk -> en -> de), theme (dark), and persists across reload', async ({
    page,
  }) => {
    await page.goto('/#/');
    await expect(page.locator('#topics-view-heading')).toHaveText('Теми');

    await page.locator('.app-header__settings-btn').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    const uiLangSelect = page.locator('#settings-ui-lang');
    await uiLangSelect.selectOption('en');
    await expect(page.locator('#settings-modal-title')).toHaveText('Settings');
    await expect(page.locator('#topics-view-heading')).toHaveText('Topics');

    await uiLangSelect.selectOption('de');
    await expect(page.locator('#settings-modal-title')).toHaveText('Einstellungen');
    await expect(page.locator('#topics-view-heading')).toHaveText('Themen');

    const darkThemeBtn = page.getByTestId('settings-theme-dark');
    await darkThemeBtn.click();
    await expect(darkThemeBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.getByTestId('settings-close-btn').click();
    await expect(dialog).toBeHidden();

    // Reload and verify UI language & dark theme persist
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#topics-view-heading')).toHaveText('Themen');
  });

  test('unknown route renders recoverable ErrorState with working Back to Topics action', async ({
    page,
  }) => {
    await page.goto('/#/topics/does-not-exist');

    const errorAlert = page.getByRole('alert');
    await expect(errorAlert).toBeVisible();

    const backButton = errorAlert.getByRole('button', { name: 'До тем' });
    await expect(backButton).toBeVisible();
    await backButton.click();

    await expect(page).toHaveURL(/#\/$/);
    await expect(page.locator('#topics-view-heading')).toHaveText('Теми');
  });

  test('subpath build (VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/) loads all JS, CSS, and JSON assets with HTTP 200', async ({
    page,
  }) => {
    execSync(`npx vite build --outDir "${SUBPATH_OUT_DIR}"`, {
      cwd: process.cwd(),
      env: {
        ...process.env,
        VITE_BASE_PATH: `${SUBPATH_PREFIX}/`,
      },
      stdio: 'pipe',
    });

    const { server, baseUrl } = await startStaticSubpathServer(SUBPATH_OUT_DIR, SUBPATH_PREFIX);

    const assetStatuses: Array<{ url: string; status: number }> = [];
    const failedRequests: string[] = [];
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('response', (response) => {
      const url = response.url();
      if (url.startsWith(baseUrl)) {
        assetStatuses.push({ url, status: response.status() });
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

    try {
      await page.goto(`${baseUrl}#/`);
      await expect(page.locator('#topics-view-heading')).toHaveText('Теми');

      await page.locator('.topic-card', { hasText: 'У подорожі' }).click();
      await expect(page).toHaveURL(new RegExp(`${SUBPATH_PREFIX}/#/topics/travel-phrases$`));
      await expect(page.locator('.flashcard__face--front .flashcard__text')).toHaveText('Bahnhof');

      expect(failedRequests).toEqual([]);
      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);

      const notOk = assetStatuses.filter((item) => item.status !== 200);
      expect(notOk).toEqual([]);

      const hasJs = assetStatuses.some((item) => item.url.endsWith('.js') && item.status === 200);
      const hasCss = assetStatuses.some((item) => item.url.endsWith('.css') && item.status === 200);
      const hasJson = assetStatuses.some(
        (item) => item.url.endsWith('.json') && item.status === 200,
      );

      expect(hasJs).toBe(true);
      expect(hasCss).toBe(true);
      expect(hasJson).toBe(true);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      fs.rmSync(SUBPATH_OUT_DIR, { recursive: true, force: true });
    }
  });
});
