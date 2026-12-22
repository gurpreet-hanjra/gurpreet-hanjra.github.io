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
    // How an element's outline and shadow look right now.
    const lookOf = (el: Element) => {
      const s = getComputedStyle(el);
      return { outline: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`, outlineVisible: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2, shadow: s.boxShadow };
    };

    // Tab until focus leaves the page or comes back round, tagging each stop
    // and recording how it looks while focused.
    const stops: { html: string; focused: ReturnType<typeof lookOf> }[] = [];
    for (let i = 0; i < 200; i++) {
      await page.keyboard.press('Tab');
      const html = await page.evaluate((index) => {
        const el = document.activeElement;
        if (!el || el === document.body || el.hasAttribute('data-focus-test')) return null;
        el.setAttribute('data-focus-test', String(index));
        return el.outerHTML.slice(0, 80);
      }, stops.length);
      if (html === null) break;
      stops.push({ html, focused: await page.locator(`[data-focus-test="${stops.length}"]`).evaluate(lookOf) });
    }
    expect(stops.length).toBeGreaterThan(0);

    // Compare with each stop's look without focus, so a shadow that is always
    // there (like the pill buttons' solid shadow) does not count as an indicator.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    for (const [index, { html, focused }] of stops.entries()) {
      const rest = await page.locator(`[data-focus-test="${index}"]`).evaluate(lookOf);
      const outlineAdded = focused.outlineVisible && focused.outline !== rest.outline;
      const ringAdded = focused.shadow !== 'none' && focused.shadow !== rest.shadow;
      expect(outlineAdded || ringAdded, `no focus indicator on ${html}`).toBe(true);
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

  test('has a favicon and a home screen icon, and both load as images', async ({ page, request }) => {
    for (const rel of ['icon', 'apple-touch-icon']) {
      const href = await page.locator(`link[rel="${rel}"]`).first().getAttribute('href', { timeout: 1_000 }).catch(() => null);
      if (!href) throw new Error(`no <link rel="${rel}"> in the page`);
      const response = await request.get(new URL(href, page.url()).href);
      expect(response.ok(), `${rel} at ${href} loads`).toBe(true);
      expect(response.headers()['content-type'], `${rel} is an image`).toMatch(/^image\//);
    }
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

  test('shows every section link without a menu button, wrapping on narrow screens', async ({ page }) => {
    const nav = page.getByRole('navigation', { name: 'Sections' });
    for (const link of ['Work', 'Projects', 'Leadership', 'Contact']) {
      await expect(nav.getByRole('link', { name: link })).toBeVisible();
    }
    await expect(page.getByRole('button', { name: /menu/i })).toHaveCount(0);
  });

  test('scrolls smoothly to a section when a top bar link is clicked', async ({ page }) => {
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('smooth');
  });

  test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('jumps straight to the section instead of scrolling smoothly', async ({ page }) => {
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
    });
  });

  test('puts each story section heading on top, with its three cards in a row on wide screens and stacked on narrow ones', async ({ page }) => {
    const wide = (page.viewportSize()?.width ?? 0) >= 1000;
    for (const name of ['Selected work at Verimi', 'How I lead']) {
      const section = page.locator('section').filter({ has: page.getByRole('heading', { level: 2, name, exact: true }) });
      const heading = await section.getByRole('heading', { level: 2 }).boundingBox();
      const cards = await Promise.all((await section.locator('article').all()).map((card) => card.boundingBox()));
      expect(cards, `${name} has three cards`).toHaveLength(3);
      const [first, second, third] = cards;
      if (!heading || !first || !second || !third) throw new Error(`${name}: a heading or card is not on screen`);

      expect(first.y, `${name}: heading sits above the cards`).toBeGreaterThanOrEqual(heading.y + heading.height);
      if (wide) {
        for (const card of [second, third]) expect(Math.abs(card.y - first.y), `${name}: cards share a row`).toBeLessThanOrEqual(1);
        expect(first.x < second.x && second.x < third.x, `${name}: cards run left to right`).toBe(true);
      } else {
        expect(first.y < second.y && second.y < third.y, `${name}: cards stack`).toBe(true);
        for (const card of [second, third]) expect(Math.abs(card.x - first.x), `${name}: cards line up`).toBeLessThanOrEqual(1);
      }
    }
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

  test('lists the roles before Verimi as four entries, each a name with what was done there', async ({ page }) => {
    const section = page.locator('section').filter({ has: page.getByRole('heading', { level: 2, name: 'Before Verimi', exact: true }) });
    const entries = section.getByRole('listitem');
    await expect(entries).toHaveCount(4);
    const expected = [
      ['finleap', 'White-label banking and D3.js dashboards'],
      ['McKinsey & Company', 'Brought in React and GraphQL'],
      ['Nagarro and NetEnt', 'Flash games to HTML5, live-dealer multiplayer'],
      ['Earlier', 'Flash/Flex team lead roles'],
    ] as const;
    for (const [index, [name, work]] of expected.entries()) {
      const entry = entries.nth(index);
      await expect(entry.getByText(name, { exact: true })).toBeVisible();
      await expect(entry.getByText(work, { exact: true })).toBeVisible();
    }
  });

  test('keeps the contact and profile links', async ({ page }) => {
    const banner = page.getByRole('banner');
    await expect(banner.getByRole('link', { name: 'Email me' })).toHaveAttribute('href', 'mailto:gurpreet.hanjra@gmail.com');
    await expect(banner.getByRole('link', { name: 'GitHub (opens in a new tab)', exact: true })).toHaveAttribute('href', 'https://github.com/gurpreet-hanjra');
    await expect(banner.getByRole('link', { name: 'LinkedIn (opens in a new tab)', exact: true })).toHaveAttribute('href', 'https://linkedin.com/in/gurpreethanjra');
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

test.describe('links', () => {
  test('opens every link to another site in a new tab, and says so to screen readers', async ({ page }) => {
    const outside = page.locator('a[href^="http"]');
    expect(await outside.count()).toBeGreaterThan(0);
    for (const link of await outside.all()) {
      const href = await link.getAttribute('href');
      await expect(link, `${href} opens a new tab`).toHaveAttribute('target', '_blank');
      await expect(link, `${href} has rel=noopener`).toHaveAttribute('rel', /noopener/);
      await expect(link, `${href} says it opens a new tab`).toHaveAccessibleName(/\(opens in a new tab\)$/);
    }
    for (const link of await page.locator('a[href^="mailto:"]').all()) {
      await expect(link, 'email links open the mail app, not a new tab').not.toHaveAttribute('target', '_blank');
    }
  });

  test('offers email, GitHub and LinkedIn in the footer', async ({ page }) => {
    const footer = page.getByRole('contentinfo');
    await expect(footer.getByRole('link', { name: 'gurpreet.hanjra@gmail.com', exact: true })).toHaveAttribute('href', 'mailto:gurpreet.hanjra@gmail.com');
    await expect(footer.getByRole('link', { name: 'GitHub (opens in a new tab)', exact: true })).toHaveAttribute('href', 'https://github.com/gurpreet-hanjra');
    await expect(footer.getByRole('link', { name: 'LinkedIn (opens in a new tab)', exact: true })).toHaveAttribute('href', 'https://linkedin.com/in/gurpreethanjra');
  });
});

test.describe('hero card', () => {
  test('links the hero sample run to its GitHub project in a new tab', async ({ page }) => {
    const link = page.getByRole('banner').getByRole('link', { name: 'aml-mini-agent on GitHub (opens in a new tab)' });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', 'https://github.com/gurpreet-hanjra/aml-mini-agent');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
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

  test('shows its status message below the inspect button', async ({ page }) => {
    await (await heroButton(page, 'Inspect this page')).click();
    const button = await (await heroButton(page, 'Stop inspecting')).boundingBox();
    const status = await page.getByRole('status').boundingBox();
    expect(button).not.toBeNull();
    expect(status).not.toBeNull();
    if (!button || !status) return;
    expect(status.y).toBeGreaterThanOrEqual(button.y + button.height);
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

  test('keeps the pause button on top of the moving text at any point in the loop', async ({ page }) => {
    // Screen-position checks only work in view; at 375px the strip starts below the first screen.
    await results(page).scrollIntoViewIfNeeded();
    // Jump halfway through the loop, when the text has scrolled under the button.
    await results(page).evaluate((el) => {
      for (const a of el.getAnimations({ subtree: true })) a.currentTime = (Number(a.effect?.getComputedTiming().duration) || 0) / 2;
    });
    const pause = results(page).getByRole('button', { name: 'Pause scrolling results' });
    const onTop = await pause.evaluate((button) => {
      const r = button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    });
    expect(onTop, 'moving text covers the pause button').toBe(true);

    await pause.click();
    expect(await runningAnimations(results(page))).toBe(0);
  });

  test('pauses while the pointer is over the moving text, and resumes when it leaves', async ({ page }) => {
    // Screen-position checks only work in view; at 375px the strip starts below the first screen.
    await results(page).scrollIntoViewIfNeeded();
    const box = await results(page).boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2);
    await expect.poll(() => runningAnimations(results(page))).toBe(0);

    await page.mouse.move(box.x + box.width * 0.6, box.y - 40);
    await expect.poll(() => runningAnimations(results(page))).toBeGreaterThan(0);
  });

  test('stays paused after the pointer leaves, when the pause button stopped it', async ({ page }) => {
    await results(page).getByRole('button', { name: 'Pause scrolling results' }).click();
    const box = await results(page).boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2);
    await page.mouse.move(box.x + box.width * 0.6, box.y - 40);
    expect(await runningAnimations(results(page))).toBe(0);
    await expect(results(page).getByRole('button', { name: 'Play scrolling results' })).toBeVisible();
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
