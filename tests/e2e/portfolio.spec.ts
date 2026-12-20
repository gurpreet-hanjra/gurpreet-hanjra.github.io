import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

const STATUS_ON = 'Showing the headings, links and landmarks a screen reader uses.';
const STATUS_OFF = 'Stopped inspecting.';

async function expectNoAxeViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

async function heroButton(page: Page, name: string): Promise<Locator> {
  return page.getByRole('banner').getByRole('button', { name });
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
});

test.describe('accessibility', () => {
  test('has no axe violations in light mode', async ({ page }) => {
    await expectNoAxeViolations(page);
  });

  test.describe('dark mode', () => {
    test.use({ colorScheme: 'dark' });

    test('has no axe violations', async ({ page }) => {
      await expectNoAxeViolations(page);
    });
  });

  test('has no axe violations while inspecting', async ({ page }) => {
    await (await heroButton(page, 'Inspect this page')).click();
    await expectNoAxeViolations(page);
  });

  test('has one h1 with the name and the expected landmarks', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gurpreet Singh Hanjra');
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.getByRole('navigation', { name: 'Sections' })).toHaveCount(1);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
  });

  test('offers a skip link as the first stop for keyboard users', async ({ page }) => {
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
  });

  test('shows a visible focus indicator on every control', async ({ page }) => {
    const stops = await page.getByRole('link').or(page.getByRole('button')).count();
    for (let i = 0; i < stops; i++) {
      await page.keyboard.press('Tab');
      const indicator = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return 'nothing focused';
        const s = getComputedStyle(el);
        const hasOutline = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2;
        const hasRing = s.boxShadow !== 'none';
        return hasOutline || hasRing ? 'ok' : `no indicator on ${el.outerHTML.slice(0, 80)}`;
      });
      expect(indicator).toBe('ok');
    }
  });
});

test.describe('layout', () => {
  test('never scrolls sideways', async ({ page }) => {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });

  test('loads everything from this site, with no third-party requests', async ({ page }) => {
    const external: string[] = [];
    page.on('request', (r) => {
      const url = new URL(r.url());
      if (url.protocol !== 'data:' && url.origin !== 'http://localhost:4173') external.push(r.url());
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
    expect(external).toEqual([]);
  });

  test('section links in the top bar jump to their sections', async ({ page }) => {
    const nav = page.getByRole('navigation', { name: 'Sections' });
    for (const [link, heading] of [
      ['Work', 'Selected work at Verimi'],
      ['Projects', 'Side projects'],
      ['Leadership', 'How I lead'],
      ['Contact', "Let's talk"],
    ] as const) {
      await nav.getByRole('link', { name: link }).click();
      await expect(page.getByRole('heading', { name: heading })).toBeInViewport();
    }
  });
});

test.describe('content stays the same during the redesign', () => {
  test('keeps every section and story heading', async ({ page }) => {
    for (const name of [
      'Selected work at Verimi',
      'From paper contracts to signing on the spot',
      'A frontend platform built for partners',
      'Design system, accessibility and quality',
      'Side projects',
      'Fitness Dashboard',
      'One-Line Journal',
      'AML Investigation Agent',
      'How I lead',
      'Disagreeing usefully',
      'Measuring, not guessing',
      'Working with AI agents',
      'Before Verimi',
      "Let's talk",
    ]) {
      await expect(page.getByRole('heading', { name, exact: true })).toHaveCount(1);
    }
  });

  test('keeps the contact and profile links', async ({ page }) => {
    const banner = page.getByRole('banner');
    await expect(banner.getByRole('link', { name: 'Email me' })).toHaveAttribute('href', 'mailto:gurpreet.hanjra@gmail.com');
    await expect(banner.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/gurpreet-hanjra');
    await expect(banner.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://linkedin.com/in/gurpreethanjra');
    await expect(page.getByRole('contentinfo').getByRole('link', { name: 'gurpreet.hanjra@gmail.com' })).toHaveAttribute(
      'href',
      'mailto:gurpreet.hanjra@gmail.com',
    );
  });

  test('keeps the project screenshots with their descriptions', async ({ page }) => {
    await expect(page.getByRole('img', { name: 'Fitness dashboard with a weight trend chart and workout advice' })).toBeVisible();
    await expect(page.getByRole('img', { name: 'Journal entry form with a mood choice and a week strip' })).toBeVisible();
  });
});

test.describe('inspect this page', () => {
  test('starts off, with an empty status message ready to announce changes', async ({ page }) => {
    await expect(await heroButton(page, 'Inspect this page')).toBeVisible();
    const status = page.getByRole('status');
    await expect(status).toHaveAttribute('aria-live', 'polite');
    await expect(status).toHaveText('');
    await expect(page.getByText('Heading level 1', { exact: true })).toHaveCount(0);
  });

  test('labels headings, navigation and the main action, then explains what it shows', async ({ page }) => {
    await (await heroButton(page, 'Inspect this page')).click();

    await expect(page.getByRole('status')).toHaveText(STATUS_ON);
    await expect(page.getByText('Heading level 1', { exact: true })).toBeVisible();
    await expect(page.getByText('Navigation: Sections', { exact: true })).toBeVisible();
    await expect(page.getByText('Link: Email me', { exact: true })).toBeVisible();

    for (const level of [2, 3] as const) {
      const headings = await page.getByRole('heading', { level }).count();
      await expect(page.getByText(`Heading level ${level}`, { exact: true })).toHaveCount(headings);
    }
  });

  test('keeps its labels out of the screen reader output', async ({ page }) => {
    const before = await page.locator('body').ariaSnapshot();
    await (await heroButton(page, 'Inspect this page')).click();
    const after = await page.locator('body').ariaSnapshot();
    // The toggle's name and the status message are meant to change; nothing else should.
    const strip = (s: string) =>
      s
        .split('\n')
        .filter((line) => !line.trimStart().startsWith('- status'))
        .join('\n')
        .replace(/Inspect this page|Stop inspecting/g, 'TOGGLE');
    expect(strip(after)).toBe(strip(before));
  });

  test('turns off again and says so', async ({ page }) => {
    await (await heroButton(page, 'Inspect this page')).click();
    await (await heroButton(page, 'Stop inspecting')).click();

    await expect(await heroButton(page, 'Inspect this page')).toBeVisible();
    await expect(page.getByRole('status')).toHaveText(STATUS_OFF);
    await expect(page.getByText('Heading level 1', { exact: true })).toHaveCount(0);
  });

  test('works from the keyboard, and Escape turns it off', async ({ page }) => {
    const button = await heroButton(page, 'Inspect this page');
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('status')).toHaveText(STATUS_ON);

    await page.keyboard.press('Escape');
    await expect(page.getByRole('status')).toHaveText(STATUS_OFF);
    await expect(await heroButton(page, 'Inspect this page')).toBeFocused();
  });

  test('never covers the hero buttons with its status message', async ({ page }) => {
    await (await heroButton(page, 'Inspect this page')).click();
    const box = await page.getByRole('status').boundingBox();
    expect(box).not.toBeNull();
    for (const control of await page.getByRole('banner').getByRole('link').or(page.getByRole('banner').getByRole('button')).all()) {
      const other = await control.boundingBox();
      if (!box || !other) continue;
      const overlaps =
        box.x < other.x + other.width && other.x < box.x + box.width && box.y < other.y + other.height && other.y < box.y + box.height;
      expect(overlaps, `status covers ${await control.textContent()}`).toBe(false);
    }
  });
});

test.describe('results strip', () => {
  const results = (page: Page) => page.getByRole('region', { name: 'Results' });
  const runningAnimations = (region: Locator) =>
    region.evaluate((el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length);

  test('lists each of the four results once for screen readers', async ({ page }) => {
    await expect(results(page).getByRole('listitem')).toHaveCount(4);
    for (const text of ['~10%', '10→6 days', '~70%', '15+']) {
      await expect(results(page).getByRole('listitem').filter({ hasText: text })).toHaveCount(1);
    }
  });

  test('scrolls, and the pause button stops and restarts it', async ({ page }) => {
    expect(await runningAnimations(results(page))).toBeGreaterThan(0);

    await results(page).getByRole('button', { name: 'Pause scrolling results' }).click();
    expect(await runningAnimations(results(page))).toBe(0);

    await results(page).getByRole('button', { name: 'Play scrolling results' }).click();
    expect(await runningAnimations(results(page))).toBeGreaterThan(0);
  });

  test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('stays still and shows every result in full, without sideways clipping', async ({ page }) => {
      expect(await runningAnimations(results(page))).toBe(0);
      const width = page.viewportSize()?.width ?? 0;
      for (const item of await results(page).getByRole('listitem').all()) {
        await item.scrollIntoViewIfNeeded();
        await expect(item).toBeVisible();
        const box = await item.boundingBox();
        expect(box).not.toBeNull();
        if (!box) continue;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
      }
    });
  });
});
