import { expect, test, type Locator, type Page } from '@playwright/test';

const VIEWPORTS = [
  { name: 'Desktop', width: 1280, height: 800 },
  { name: 'Tablet', width: 768, height: 1024 },
  { name: 'Mobile', width: 375, height: 812 },
] as const;

const LOCAL_ORIGIN = 'http://localhost:4173';

function attachNetworkAndErrorWatchers(page: Page) {
  const failedRequests: string[] = [];
  const badStatuses: Array<{ url: string; status: number }> = [];
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on('response', (response) => {
    const status = response.status();
    if (response.url().startsWith(LOCAL_ORIGIN) && status !== 200 && status !== 304) {
      badStatuses.push({ url: response.url(), status });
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
      expect(badStatuses, 'non-200 HTTP responses').toEqual([]);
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

async function getContrastSample(
  locator: Locator,
  mode: 'text' | 'border' = 'text',
): Promise<{
  fg: string;
  bg: string;
  ratio: number;
  isLargeText: boolean;
}> {
  return locator.evaluate((el, sampleMode) => {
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
    const fgColor = sampleMode === 'border' ? style.borderTopColor : style.color;
    const fgRgba = parseRgb(fgColor);
    const fg: [number, number, number] = [fgRgba[0], fgRgba[1], fgRgba[2]];
    const bg = resolveOpaqueBg(sampleMode === 'border' ? el.parentElement : el);

    const l1 = relativeLuminance(fg);
    const l2 = relativeLuminance(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);

    const fontSize = parseFloat(style.fontSize);
    const fontWeight = parseInt(style.fontWeight, 10) || 400;
    const isLargeText = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);

    return {
      fg: fgColor,
      bg: `rgb(${bg[0]}, ${bg[1]}, ${bg[2]})`,
      ratio: Math.round(ratio * 100) / 100,
      isLargeText,
    };
  }, mode);
}

async function selectFirstTopic(page: Page): Promise<{ total: number; topicUrlPattern: RegExp }> {
  await page.goto('#/');
  // Index 0 is the virtual Favorites card; index 1 is the first regular topic deck
  const topicCard = page.locator('.topic-card').nth(1);
  await expect(topicCard).toBeVisible();
  await topicCard.click();
  await expect(page).toHaveURL(/#\/topics\/[^/]+$/);

  const topicPath = new URL(page.url()).hash;
  const progressText = page.locator('.progress-bar__text');
  await expect(progressText).toHaveText(/^1 \/ \d+$/);
  const match = (await progressText.innerText()).match(/^1 \/ (\d+)$/);
  const total = Number(match![1]);
  expect(total).toBeGreaterThanOrEqual(3);

  return {
    total,
    topicUrlPattern: new RegExp(`${topicPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`),
  };
}

test.describe('Flashcards E2E', () => {
  let watcher: ReturnType<typeof attachNetworkAndErrorWatchers>;

  test.beforeEach(({ page }) => {
    watcher = attachNetworkAndErrorWatchers(page);
  });

  test.afterEach(() => {
    watcher.assertClean();
  });

  test('completes full study happy path with reload persistence and restart', async ({ page }) => {
    const { total, topicUrlPattern } = await selectFirstTopic(page);

    const flashcard = page.locator('.flashcard');
    const frontText = page.locator('.flashcard__face--front .flashcard__text');
    const progressText = page.locator('.progress-bar__text');

    // Verify favicon link exists, ends with favicon.svg, and fetches with HTTP 200
    const faviconHref = await page.locator('head link[rel="icon"]').getAttribute('href');
    expect(faviconHref).toBeTruthy();
    expect(faviconHref!).toMatch(/favicon\.svg$/);
    const faviconResponse = await page.request.get(new URL(faviconHref!, page.url()).toString());
    expect(faviconResponse.status()).toBe(200);

    // Verify flip hint footer was removed from FlashcardItem
    await expect(page.locator('.flashcard__footer')).toHaveCount(0);

    const firstCardText = (await frontText.innerText()).trim();
    expect(firstCardText.length).toBeGreaterThan(0);
    await expect(flashcard).toHaveAttribute('aria-pressed', 'false');

    // Flip via click, then flip back via Space
    await flashcard.click();
    await expect(flashcard).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Space');
    await expect(flashcard).toHaveAttribute('aria-pressed', 'false');

    const prevButton = page.getByRole('button', { name: 'Previous' });
    const nextButton = page.getByRole('button', { name: 'Next' });
    await expect(prevButton).toBeDisabled();

    // Navigate with buttons and keyboard arrows
    await nextButton.click();
    await expect(progressText).toHaveText(`2 / ${total}`);
    const secondCardText = (await frontText.innerText()).trim();
    expect(secondCardText).not.toBe(firstCardText);

    await page.keyboard.press('ArrowRight');
    await expect(progressText).toHaveText(`3 / ${total}`);
    const thirdCardText = (await frontText.innerText()).trim();
    expect(thirdCardText).not.toBe(secondCardText);

    await page.keyboard.press('ArrowLeft');
    await expect(progressText).toHaveText(`2 / ${total}`);
    await expect(frontText).toHaveText(secondCardText);

    await prevButton.click();
    await expect(progressText).toHaveText(`1 / ${total}`);
    await expect(frontText).toHaveText(firstCardText);
    await expect(prevButton).toBeDisabled();

    // Advance to card 3 and reload page
    await nextButton.click();
    await nextButton.click();
    await expect(progressText).toHaveText(`3 / ${total}`);
    await expect(frontText).toHaveText(thirdCardText);

    const reloadResponse = await page.reload();
    expect(reloadResponse?.status()).toBe(200);
    await expect(page).toHaveURL(topicUrlPattern);
    await expect(progressText).toHaveText(`3 / ${total}`);
    await expect(frontText).toHaveText(thirdCardText);

    // Complete remaining cards up to total -> Finish
    for (let current = 4; current <= total; current++) {
      await nextButton.click();
      await expect(progressText).toHaveText(`${current} / ${total}`);
    }

    const finishButton = page.getByRole('button', { name: 'Finish' });
    await finishButton.click();

    await expect(page.locator('#session-complete-title')).toHaveText('Deck completed!');
    await expect(page.locator('.study-view__title')).toHaveCount(0);
    await expect(page.locator('.session-complete__message')).toHaveCount(0);
    await expect(page.locator('.session-complete__topic')).toBeVisible();
    await expect(page.locator('.session-complete__stat')).toHaveText(`${total} / ${total}`);

    const restartBtn = page.getByRole('button', { name: 'Restart' });
    const completeBackLink = page.locator('.session-complete__actions').getByRole('link', {
      name: 'Back to topics',
    });
    const restartBox = await restartBtn.boundingBox();
    const backBox = await completeBackLink.boundingBox();
    expect(restartBox).not.toBeNull();
    expect(backBox).not.toBeNull();
    expect(restartBox!.height).toBeGreaterThanOrEqual(44);
    expect(backBox!.height).toBeGreaterThanOrEqual(44);
    expect(Math.abs(restartBox!.width - backBox!.width)).toBeLessThanOrEqual(2);
    expect(backBox!.y).toBeGreaterThan(restartBox!.y + restartBox!.height - 1);

    // Restart deck
    await restartBtn.click();
    await expect(progressText).toHaveText(`1 / ${total}`);
    await expect(frontText).toHaveText(firstCardText);

    // Return to #/
    await page.locator('.study-view__back').click();
    await expect(page).toHaveURL(/#\/$/);
    await expect(page.locator('#topics-view-heading')).toHaveText('Topics');
  });

  test('supports browser Back and Forward navigation between TopicsView and StudyView', async ({
    page,
  }) => {
    const { topicUrlPattern } = await selectFirstTopic(page);
    await expect(page.locator('.flashcard')).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/#\/$/);
    await expect(page.locator('#topics-view-heading')).toHaveText('Topics');

    await page.goForward();
    await expect(page).toHaveURL(topicUrlPattern);
    await expect(page.locator('.flashcard')).toBeVisible();
  });

  test('DirectionToggle swaps without flashing translation and Shuffle preserves sequential resume index', async ({
    page,
  }) => {
    const { total } = await selectFirstTopic(page);

    const flashcard = page.locator('.flashcard');
    const frontLang = page.locator('.flashcard__face--front .flashcard__lang');
    const frontText = page.locator('.flashcard__face--front .flashcard__text');
    const backText = page.locator('.flashcard__face--back .flashcard__text');
    const directionToggle = page.getByTestId('direction-toggle');
    const progressText = page.locator('.progress-bar__text');

    await expect(directionToggle).toContainText('DE');
    await expect(directionToggle).toContainText('UK');
    await expect(frontLang).toHaveText('DE');
    const firstFrontText = (await frontText.innerText()).trim();

    // Flip card to expose back face, capture translation, then swap direction
    await flashcard.click();
    await expect(flashcard).toHaveAttribute('aria-pressed', 'true');
    const firstBackText = (await backText.innerText()).trim();
    expect(firstBackText).not.toBe(firstFrontText);

    await directionToggle.click();

    // Must immediately unflip and show swapped front language without exposing old back
    await expect(flashcard).toHaveAttribute('aria-pressed', 'false');
    await expect(directionToggle).toContainText('UK');
    await expect(directionToggle).toContainText('DE');
    await expect(frontLang).toHaveText('UK');
    await expect(frontText).toHaveText(firstBackText);

    // Swap back to DE -> UK and advance to sequential card 2 / total
    await directionToggle.click();
    await expect(frontLang).toHaveText('DE');
    await expect(frontText).toHaveText(firstFrontText);

    await page.getByRole('button', { name: 'Next' }).click();
    await expect(progressText).toHaveText(`2 / ${total}`);
    const secondFrontText = (await frontText.innerText()).trim();
    expect(secondFrontText).not.toBe(firstFrontText);

    // Enable shuffle: starts shuffled session at 1 / total without overwriting sequential progress
    const shuffleButton = page.locator('.study-controls__btn--toggle');
    await expect(shuffleButton).toContainText('Shuffle');
    await shuffleButton.click();
    await expect(shuffleButton).toHaveAttribute('aria-pressed', 'true');
    await expect(shuffleButton).toContainText('Shuffled');
    await expect(progressText).toHaveText(`1 / ${total}`);

    // Navigate inside shuffled mode
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(progressText).toHaveText(`2 / ${total}`);

    // Disable shuffle: restores preserved sequential index (2 / total)
    await shuffleButton.click();
    await expect(shuffleButton).toHaveAttribute('aria-pressed', 'false');
    await expect(shuffleButton).toContainText('Shuffle');
    await expect(progressText).toHaveText(`2 / ${total}`);
    await expect(frontText).toHaveText(secondFrontText);
  });

  test('SettingsModal renders English language names, updates UI language (en -> uk -> de), theme (dark), and persists across reload', async ({
    page,
  }) => {
    await page.goto('#/');
    await expect(page.locator('#topics-view-heading')).toHaveText('Topics');

    await page.locator('.app-header__settings-btn').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    const uiLangSelect = page.locator('#settings-ui-lang');
    const uiLangOptionTexts = await uiLangSelect.locator('option').allInnerTexts();
    expect(uiLangOptionTexts).toEqual(expect.arrayContaining(['Ukrainian', 'English', 'German']));

    const sourceLangOptionTexts = await page
      .locator('#settings-source-lang option')
      .allInnerTexts();
    expect(sourceLangOptionTexts).toEqual(
      expect.arrayContaining(['Ukrainian', 'English', 'German']),
    );

    await uiLangSelect.selectOption('uk');
    await expect(page.locator('#settings-modal-title')).toHaveText('Налаштування');
    await expect(page.locator('#topics-view-heading')).toHaveText('Теми');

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
    await page.goto('#/topics/does-not-exist');

    const errorAlert = page.getByRole('alert');
    await expect(errorAlert).toBeVisible();

    const backButton = errorAlert.getByRole('button', { name: 'Back to topics' });
    await expect(backButton).toBeVisible();
    await backButton.click();

    await expect(page).toHaveURL(/#\/$/);
    await expect(page.locator('#topics-view-heading')).toHaveText('Topics');
  });

  for (const viewport of VIEWPORTS) {
    test(`${viewport.name} (${viewport.width}x${viewport.height}): zero overflow and >=44px touch targets across TopicsView, StudyView, and SettingsModal`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });

      await page.goto('#/');
      await expect(page.locator('#topics-view-heading')).toBeVisible();
      await assertNoHorizontalOverflow(page, `${viewport.name} TopicsView`);
      await assertInteractiveTouchTargets(page, `${viewport.name} TopicsView`);

      if (viewport.width >= 1200) {
        const gridColumns = await page.locator('.topics-view__grid').evaluate((grid) => {
          return window.getComputedStyle(grid).gridTemplateColumns.split(' ').length;
        });
        expect(gridColumns, `${viewport.name} TopicsView 4-column grid`).toBe(4);

        const unstartedCard = page.locator('.topic-card').nth(1);
        const actionLabel = unstartedCard.locator('.topic-card__action--hover-only');
        await expect(actionLabel).toHaveCSS('opacity', '0');
        await unstartedCard.hover();
        await expect(actionLabel).toHaveCSS('opacity', '1');
      }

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
        expect(
          selectAlignment!.heightDiff,
          `${viewport.name} SettingsModal select height diff`,
        ).toBeLessThanOrEqual(1);
        expect(
          selectAlignment!.topDiff,
          `${viewport.name} SettingsModal select top diff`,
        ).toBeLessThanOrEqual(1);
      }

      await page.getByTestId('settings-close-btn').click();
      await expect(page.getByRole('dialog')).toBeHidden();

      // Navigate to StudyView (skip virtual Favorites card at index 0)
      await page.locator('.topic-card').nth(1).click();
      await expect(page.locator('.flashcard')).toBeVisible();
      await assertNoHorizontalOverflow(page, `${viewport.name} StudyView`);
      await assertInteractiveTouchTargets(page, `${viewport.name} StudyView`);

      if (viewport.width >= 640) {
        await expect(page.locator('.app-header')).toBeVisible();
        await expect(page.getByTestId('study-mobile-settings-btn')).toBeHidden();
      } else {
        await expect(page.locator('.app-header')).toBeHidden();
        await expect(page.getByTestId('study-mobile-settings-btn')).toBeVisible();
      }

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

      // Verify flexible spacing between FlashcardItem and StudyControls
      const stageSpacing = await page.evaluate(() => {
        const card = document.querySelector('.flashcard')?.getBoundingClientRect();
        const controls = document.querySelector('.study-controls')?.getBoundingClientRect();
        return card && controls ? controls.top - card.bottom : null;
      });
      expect(stageSpacing).not.toBeNull();
      expect(
        stageSpacing!,
        `${viewport.name} StudyControls below FlashcardItem`,
      ).toBeGreaterThanOrEqual(0);

      if (viewport.width < 480) {
        // Mobile (<480px): 2-row grid with Previous/Next on row 1 (1fr 1fr) and Shuffle spanning row 2
        const mobileLayout = await page.evaluate(() => {
          const controls = document.querySelector('.study-controls')?.getBoundingClientRect();
          const prev = document.querySelector('.study-controls__btn--secondary')?.getBoundingClientRect();
          const next = document.querySelector('.study-controls__btn--primary')?.getBoundingClientRect();
          const shuffle = document.querySelector('.study-controls__btn--toggle')?.getBoundingClientRect();
          if (!controls || !prev || !next || !shuffle) {
            return null;
          }
          return { controls, prev, next, shuffle };
        });
        expect(mobileLayout).not.toBeNull();
        expect(
          Math.abs(mobileLayout!.prev.top - mobileLayout!.next.top),
          `${viewport.name} Previous & Next on row 1`,
        ).toBeLessThanOrEqual(2);
        expect(
          Math.abs(mobileLayout!.prev.width - mobileLayout!.next.width),
          `${viewport.name} Previous & Next equal 1fr columns`,
        ).toBeLessThanOrEqual(2);
        expect(
          mobileLayout!.shuffle.top,
          `${viewport.name} Shuffle on row 2 below Previous/Next`,
        ).toBeGreaterThan(Math.max(mobileLayout!.prev.bottom, mobileLayout!.next.bottom) - 1);
        expect(
          Math.abs(mobileLayout!.shuffle.width - mobileLayout!.controls.width),
          `${viewport.name} Shuffle spans full width`,
        ).toBeLessThanOrEqual(2);

        // Verify StudyControls position stays fixed even when card content is very tall
        const beforeControls = await page.locator('.study-controls').boundingBox();
        const beforeSlot = await page.locator('.study-view__card-slot').boundingBox();
        expect(beforeControls).not.toBeNull();
        expect(beforeSlot).not.toBeNull();

        await page.evaluate(() => {
          const body = document.querySelector('.flashcard__face--front .flashcard__body');
          if (body) {
            const spacer = document.createElement('p');
            spacer.id = 'e2e-tall-card-spacer';
            spacer.style.minHeight = '700px';
            spacer.textContent = 'Tall content';
            body.appendChild(spacer);
          }
        });

        const afterControls = await page.locator('.study-controls').boundingBox();
        const afterSlot = await page.locator('.study-view__card-slot').boundingBox();
        expect(afterControls).not.toBeNull();
        expect(afterSlot).not.toBeNull();
        expect(Math.abs(afterControls!.y - beforeControls!.y)).toBeLessThanOrEqual(1);
        expect(
          Math.abs(
            afterControls!.y + afterControls!.height - (beforeControls!.y + beforeControls!.height),
          ),
        ).toBeLessThanOrEqual(1);
        expect(afterControls!.y).toBeGreaterThanOrEqual(afterSlot!.y + afterSlot!.height - 1);

        await page.evaluate(() => {
          document.getElementById('e2e-tall-card-spacer')?.remove();
        });
      } else {
        // Tablet & Desktop (>=480px): all 3 controls on a single row
        const controlRowTops = await page.evaluate(() => {
          const buttons = Array.from(document.querySelectorAll<HTMLElement>('.study-controls__btn'));
          return buttons.map((btn) => Math.round(btn.getBoundingClientRect().top));
        });
        expect(controlRowTops.length).toBe(3);
        expect(
          Math.max(...controlRowTops) - Math.min(...controlRowTops),
          `${viewport.name} StudyControls single-row alignment`,
        ).toBeLessThanOrEqual(2);
      }
    });
  }

  test('Light and Dark themes update computed colors and satisfy WCAG 2.1 AA contrast', async ({
    page,
  }) => {
    await page.goto('#/');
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

      await expect(async () => {
        samplesByTheme[theme].modalDialog = await getContrastSample(dialog);
        samplesByTheme[theme].activeThemeBtn = await getContrastSample(
          page.getByTestId(`settings-theme-${theme}`),
        );
        for (const key of ['modalDialog', 'activeThemeBtn'] as const) {
          const sample = samplesByTheme[theme][key]!;
          const minRatio = sample.isLargeText ? 3.0 : 4.5;
          expect(
            sample.ratio,
            `${theme} theme ${key} contrast (${sample.ratio}:1, fg=${sample.fg}, bg=${sample.bg}) >= ${minRatio}:1`,
          ).toBeGreaterThanOrEqual(minRatio);
        }
      }).toPass({ timeout: 2000 });
      await page.getByTestId('settings-close-btn').click();

      await expect(async () => {
        samplesByTheme[theme].body = await getContrastSample(page.locator('body'));
        samplesByTheme[theme].topicCard = await getContrastSample(
          page.locator('.topic-card').nth(1),
        );
        const topicCardBorder = await getContrastSample(
          page.locator('.topic-card').nth(1),
          'border',
        );
        expect(
          topicCardBorder.ratio,
          `${theme} theme topicCard border contrast (${topicCardBorder.ratio}:1, border=${topicCardBorder.fg}, bg=${topicCardBorder.bg}) >= 3.0:1`,
        ).toBeGreaterThanOrEqual(3.0);
        samplesByTheme[theme].settingsBtn = await getContrastSample(
          page.locator('.app-header__settings-btn'),
        );
        for (const key of ['body', 'topicCard', 'settingsBtn'] as const) {
          const sample = samplesByTheme[theme][key]!;
          const minRatio = sample.isLargeText ? 3.0 : 4.5;
          expect(
            sample.ratio,
            `${theme} theme ${key} contrast (${sample.ratio}:1, fg=${sample.fg}, bg=${sample.bg}) >= ${minRatio}:1`,
          ).toBeGreaterThanOrEqual(minRatio);
        }
      }).toPass({ timeout: 2000 });

      // Check StudyView elements (advance once so Previous secondary button is enabled)
      await page.locator('.topic-card').nth(1).click();
      await expect(page.locator('.flashcard')).toBeVisible();
      await page.getByRole('button', { name: 'Next' }).click();
      const secondaryBtn = page.locator('.study-controls__btn--secondary');
      await expect(secondaryBtn).toBeEnabled();

      await expect(async () => {
        samplesByTheme[theme].flashcardFrontText = await getContrastSample(
          page.locator('.flashcard__face--front .flashcard__text'),
        );
        samplesByTheme[theme].primaryBtn = await getContrastSample(
          page.locator('.study-controls__btn--primary'),
        );
        samplesByTheme[theme].secondaryBtn = await getContrastSample(secondaryBtn);
        const secondaryBtnBorder = await getContrastSample(secondaryBtn, 'border');
        expect(
          secondaryBtnBorder.ratio,
          `${theme} theme secondaryBtn border contrast (${secondaryBtnBorder.ratio}:1, border=${secondaryBtnBorder.fg}, bg=${secondaryBtnBorder.bg}) >= 3.0:1`,
        ).toBeGreaterThanOrEqual(3.0);

        for (const key of ['flashcardFrontText', 'primaryBtn', 'secondaryBtn'] as const) {
          const sample = samplesByTheme[theme][key]!;
          const minRatio = sample.isLargeText ? 3.0 : 4.5;
          expect(
            sample.ratio,
            `${theme} theme ${key} contrast (${sample.ratio}:1, fg=${sample.fg}, bg=${sample.bg}) >= ${minRatio}:1`,
          ).toBeGreaterThanOrEqual(minRatio);
        }
      }).toPass({ timeout: 2000 });

      await page.locator('.study-view__back').click();
      await expect(page.locator('#topics-view-heading')).toBeVisible();
    }

    // Verify light and dark theme colors actually changed
    expect(samplesByTheme.light.body!.bg).not.toBe(samplesByTheme.dark.body!.bg);
    expect(samplesByTheme.light.body!.fg).not.toBe(samplesByTheme.dark.body!.fg);
    expect(samplesByTheme.light.topicCard!.bg).not.toBe(samplesByTheme.dark.topicCard!.bg);
    expect(samplesByTheme.light.primaryBtn!.bg).not.toBe(samplesByTheme.dark.primaryBtn!.bg);
    expect(samplesByTheme.light.modalDialog!.bg).not.toBe(samplesByTheme.dark.modalDialog!.bg);
  });

  test('prefers-reduced-motion: reduce disables 3D rotation and visual drag offset while preserving swipe navigation', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    const { total } = await selectFirstTopic(page);
    const flashcard = page.locator('.flashcard');
    const inner = page.locator('.flashcard__inner');
    const backFace = page.locator('.flashcard__face--back');
    const progressText = page.locator('.progress-bar__text');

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

    // Visual drag offset is disabled under reduced motion, while swipe still navigates
    const box = await flashcard.boundingBox();
    expect(box).not.toBeNull();
    const startX = box!.x + box!.width / 2;
    const startY = box!.y + box!.height / 2;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX - 80, startY, { steps: 5 });

    const dragTransform = await flashcard.evaluate(
      (el) => window.getComputedStyle(el).transform,
    );
    expect(dragTransform).toBe('none');

    await page.mouse.up();
    await expect(progressText).toHaveText(`2 / ${total}`);
  });

  test('Favorites virtual deck lifecycle: empty state, front/back bookmarking, snapshot stability, and no progress persistence', async ({
    page,
  }) => {
    await page.goto('#/');

    // Virtual Favorites card is always first in the grid with 0 cards when empty
    const favoritesCard = page.locator('.topic-card').first();
    await expect(favoritesCard).toContainText('Favorites');
    await expect(favoritesCard).toContainText('0 cards');

    await favoritesCard.click();
    await expect(page).toHaveURL(/#\/topics\/favorites$/);
    await expect(page.locator('.feedback-state--empty')).toBeVisible();
    await expect(page.locator('.feedback-state--empty')).toContainText(
      'No favorite cards yet. Tap the star on any card to save it here.',
    );

    // Return to catalog and open the first regular topic
    await page
      .locator('.feedback-state--empty')
      .getByRole('button', { name: 'Back to topics' })
      .click();
    await expect(page).toHaveURL(/#\/$/);
    await page.locator('.topic-card').nth(1).click();
    await expect(page.locator('.flashcard')).toBeVisible();

    const flashcard = page.locator('.flashcard');
    const frontText = page.locator('.flashcard__face--front .flashcard__text');
    const frontStar = page.locator('.flashcard__face--front .flashcard__favorite');
    const backStar = page.locator('.flashcard__face--back .flashcard__favorite');

    const card1Text = (await frontText.innerText()).trim();
    // Unflipped: front star is focusable (tabindex="0"), back star is hidden from focus (tabindex="-1")
    await expect(frontStar).toHaveAttribute('tabindex', '0');
    await expect(backStar).toHaveAttribute('tabindex', '-1');
    await expect(frontStar).toHaveAttribute('aria-pressed', 'false');
    await frontStar.click();
    await expect(frontStar).toHaveAttribute('aria-pressed', 'true');
    // Starring must not flip the card
    await expect(flashcard).toHaveAttribute('aria-pressed', 'false');

    // Advance to card 2, flip, and star via back face
    await page.getByRole('button', { name: 'Next' }).click();
    const card2Text = (await frontText.innerText()).trim();
    await flashcard.click();
    await expect(flashcard).toHaveAttribute('aria-pressed', 'true');
    // Flipped: back star is focusable (tabindex="0"), front star is hidden from focus (tabindex="-1")
    await expect(frontStar).toHaveAttribute('tabindex', '-1');
    await expect(backStar).toHaveAttribute('tabindex', '0');
    await backStar.click();
    await expect(backStar).toHaveAttribute('aria-pressed', 'true');
    await expect(flashcard).toHaveAttribute('aria-pressed', 'true');

    // Return to TopicsView and verify Favorites count updated to 2 cards
    await page.locator('.study-view__back').click();
    await expect(page).toHaveURL(/#\/$/);
    await expect(favoritesCard).toContainText('2 cards');

    // Study Favorites
    await favoritesCard.click();
    await expect(page).toHaveURL(/#\/topics\/favorites$/);
    const progressText = page.locator('.progress-bar__text');
    await expect(progressText).toHaveText('1 / 2');
    await expect(frontText).toHaveText(card1Text);

    // Unfavorite card 1 mid-session: snapshot remains 1 / 2 until leaving
    await frontStar.click();
    await expect(frontStar).toHaveAttribute('aria-pressed', 'false');
    await expect(progressText).toHaveText('1 / 2');

    await page.getByRole('button', { name: 'Next' }).click();
    await expect(progressText).toHaveText('2 / 2');
    await expect(frontText).toHaveText(card2Text);

    // Confirm flashcards:v1:progress has no 'favorites' entry
    const hasFavoritesProgress = await page.evaluate(() => {
      const raw = window.localStorage.getItem('flashcards:v1:progress');
      if (!raw) {
        return false;
      }
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      return 'favorites' in parsed;
    });
    expect(hasFavoritesProgress).toBe(false);

    // Reloading #/topics/favorites reflects the updated 1-card deck
    await page.reload();
    await expect(progressText).toHaveText('1 / 1');
    await expect(frontText).toHaveText(card2Text);
  });

  test('horizontal pointer swipe navigates cards, suppresses click-flip, and completes on last card', async ({
    page,
  }) => {
    const { total } = await selectFirstTopic(page);
    const flashcard = page.locator('.flashcard');
    const progressText = page.locator('.progress-bar__text');

    const box = await flashcard.boundingBox();
    expect(box).not.toBeNull();
    const centerX = box!.x + box!.width / 2;
    const centerY = box!.y + box!.height / 2;

    // Swipe right on the first card -> no-op, stays on 1 / total without flipping
    await page.mouse.move(centerX, centerY);
    await page.mouse.down();
    await page.mouse.move(centerX + 100, centerY, { steps: 6 });
    await page.mouse.up();
    await expect(progressText).toHaveText(`1 / ${total}`);
    await expect(flashcard).toHaveAttribute('aria-pressed', 'false');

    // Swipe left -> Next card (2 / total) without flipping
    await page.mouse.move(centerX, centerY);
    await page.mouse.down();
    await page.mouse.move(centerX - 100, centerY, { steps: 6 });
    await page.mouse.up();
    await expect(progressText).toHaveText(`2 / ${total}`);
    await expect(flashcard).toHaveAttribute('aria-pressed', 'false');

    // Swipe right -> Previous card (1 / total) without flipping
    await page.mouse.move(centerX, centerY);
    await page.mouse.down();
    await page.mouse.move(centerX + 100, centerY, { steps: 6 });
    await page.mouse.up();
    await expect(progressText).toHaveText(`1 / ${total}`);
    await expect(flashcard).toHaveAttribute('aria-pressed', 'false');

    // Flip card 1, then swipe left -> navigates to card 2 unflipped without back-face flash
    await flashcard.click();
    await expect(flashcard).toHaveAttribute('aria-pressed', 'true');
    await page.mouse.move(centerX, centerY);
    await page.mouse.down();
    await page.mouse.move(centerX - 100, centerY, { steps: 6 });
    await page.mouse.up();
    await expect(progressText).toHaveText(`2 / ${total}`);
    await expect(flashcard).toHaveAttribute('aria-pressed', 'false');

    // Advance to the last card, then swipe left -> SessionComplete
    const nextButton = page.getByRole('button', { name: 'Next' });
    for (let current = 3; current <= total; current++) {
      await nextButton.click();
    }
    await expect(progressText).toHaveText(`${total} / ${total}`);

    await page.mouse.move(centerX, centerY);
    await page.mouse.down();
    await page.mouse.move(centerX - 100, centerY, { steps: 6 });
    await page.mouse.up();
    await expect(page.locator('#session-complete-title')).toHaveText('Deck completed!');
  });

  test('mobile touch swipe (hasTouch: true, 375x812) navigates with vertical jitter without flipping', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      hasTouch: true,
      viewport: { width: 375, height: 812 },
    });

    try {
      const page = await context.newPage();
      const touchWatcher = attachNetworkAndErrorWatchers(page);

      const { total } = await selectFirstTopic(page);
      const flashcard = page.locator('.flashcard');
      const progressText = page.locator('.progress-bar__text');

      const box = await flashcard.boundingBox();
      expect(box).not.toBeNull();
      const startX = box!.x + box!.width / 2;
      const startY = box!.y + box!.height / 2;

      const dispatchTouchSwipe = async (dx: number, dy: number) => {
        await flashcard.evaluate(
          (el, { x, y, deltaX, deltaY }) => {
            const pointerId = 7;
            el.dispatchEvent(
              new PointerEvent('pointerdown', {
                bubbles: true,
                cancelable: true,
                pointerId,
                pointerType: 'touch',
                clientX: x,
                clientY: y,
              }),
            );
            window.dispatchEvent(
              new PointerEvent('pointermove', {
                bubbles: true,
                cancelable: true,
                pointerId,
                pointerType: 'touch',
                clientX: x + Math.sign(deltaX) * 10,
                clientY: y + Math.sign(deltaY) * 11,
              }),
            );
            window.dispatchEvent(
              new PointerEvent('pointermove', {
                bubbles: true,
                cancelable: true,
                pointerId,
                pointerType: 'touch',
                clientX: x + deltaX,
                clientY: y + deltaY,
              }),
            );
            window.dispatchEvent(
              new PointerEvent('pointerup', {
                bubbles: true,
                cancelable: true,
                pointerId,
                pointerType: 'touch',
                clientX: x + deltaX,
                clientY: y + deltaY,
              }),
            );
          },
          { x: startX, y: startY, deltaX: dx, deltaY: dy },
        );
      };

      // Touch swipe left with slight vertical jitter -> Next card (2 / total) without flipping
      await dispatchTouchSwipe(-90, 12);
      await expect(progressText).toHaveText(`2 / ${total}`);
      await expect(flashcard).toHaveAttribute('aria-pressed', 'false');

      // Touch swipe right with slight vertical jitter -> Previous card (1 / total) without flipping
      await dispatchTouchSwipe(90, -10);
      await expect(progressText).toHaveText(`1 / ${total}`);
      await expect(flashcard).toHaveAttribute('aria-pressed', 'false');

      touchWatcher.assertClean();
    } finally {
      await context.close();
    }
  });

  for (const height of [700, 812] as const) {
    test(`mobile compact study layout (375x${height}) fits 100dvh with aligned top bar and focus-restoring settings`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 375, height });
      await selectFirstTopic(page);
      await expect(page.locator('.flashcard')).toBeVisible();

      // AppHeader is hidden on mobile StudyView
      await expect(page.locator('.app-header')).toBeHidden();

      const backBtn = page.locator('.study-view__back');
      const directionToggle = page.getByTestId('direction-toggle');
      const settingsBtn = page.getByTestId('study-mobile-settings-btn');
      const titleEl = page.locator('h1.study-view__title');
      const progressBar = page.locator('.progress-bar');
      const flashcard = page.locator('.flashcard');
      const controls = page.locator('.study-controls');

      await expect(backBtn).toBeVisible();
      await expect(directionToggle).toBeVisible();
      await expect(settingsBtn).toBeVisible();

      const metrics = await page.evaluate(() => {
        const back = document.querySelector('.study-view__back')?.getBoundingClientRect();
        const dir = document
          .querySelector('[data-testid="direction-toggle"]')
          ?.getBoundingClientRect();
        const settings = document
          .querySelector('[data-testid="study-mobile-settings-btn"]')
          ?.getBoundingClientRect();
        const title = document.querySelector('h1.study-view__title');
        const titleRect = title?.getBoundingClientRect();
        const progress = document.querySelector('.progress-bar')?.getBoundingClientRect();
        const card = document.querySelector('.flashcard')?.getBoundingClientRect();
        const ctrl = document.querySelector('.study-controls')?.getBoundingClientRect();

        if (!back || !dir || !settings || !title || !titleRect || !progress || !card || !ctrl) {
          return null;
        }

        return {
          back,
          dir,
          settings,
          titleRect,
          titleScrollWidth: title.scrollWidth,
          titleClientWidth: title.clientWidth,
          progress,
          card,
          ctrl,
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight,
        };
      });

      expect(metrics).not.toBeNull();

      // Top bar controls >= 44x44 and aligned on a single row
      expect(metrics!.back.width).toBeGreaterThanOrEqual(43.5);
      expect(metrics!.back.height).toBeGreaterThanOrEqual(43.5);
      expect(metrics!.settings.width).toBeGreaterThanOrEqual(43.5);
      expect(metrics!.settings.height).toBeGreaterThanOrEqual(43.5);

      const tops = [metrics!.back.top, metrics!.dir.top, metrics!.settings.top];
      expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(6);

      // DirectionToggle centered within <= 12px of viewport midpoint
      const dirCenterX = metrics!.dir.left + metrics!.dir.width / 2;
      expect(Math.abs(dirCenterX - metrics!.viewportWidth / 2)).toBeLessThanOrEqual(12);

      // Title sits below top bar and above progress bar without horizontal clipping
      const topBarBottom = Math.max(
        metrics!.back.bottom,
        metrics!.dir.bottom,
        metrics!.settings.bottom,
      );
      expect(metrics!.titleRect.top).toBeGreaterThanOrEqual(topBarBottom - 1);
      expect(metrics!.progress.top).toBeGreaterThanOrEqual(metrics!.titleRect.bottom - 1);
      expect(metrics!.titleScrollWidth).toBeLessThanOrEqual(metrics!.titleClientWidth);

      // FlashcardItem and StudyControls fit cleanly inside 100dvh without overlap or clipping
      expect(metrics!.card.bottom).toBeLessThanOrEqual(metrics!.ctrl.top + 1);
      expect(metrics!.ctrl.bottom).toBeLessThanOrEqual(metrics!.viewportHeight + 1);
      await expect(titleEl).toBeVisible();
      await expect(progressBar).toBeVisible();
      await expect(flashcard).toBeVisible();
      await expect(controls).toBeVisible();

      // Mobile settings button opens SettingsModal and closing restores focus to it
      await settingsBtn.click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await page.getByTestId('settings-close-btn').click();
      await expect(dialog).toBeHidden();
      await expect(settingsBtn).toBeFocused();
    });
  }
});
