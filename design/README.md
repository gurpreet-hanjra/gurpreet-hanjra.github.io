# Portfolio redesign: checkpoint (20 December 2026)

## Chosen direction
- **Base:** clean layout from design option A. The text stays exactly as it is on the live site, because the content check is a separate pass later.
- **Style:** inspired by wero-wallet.eu, using its style but none of its brand. That means a split hero (screenshot on a blue gradient on the left, name on pale yellow on the right), thin black outlines, rounded buttons with an arrow circle and a solid shadow, a scrolling results strip with a pause button, and outlined project boxes with coloured panels.
- **Font:** Mona Sans, self-hosted. Headings are wide and heavy.
- **Colours:** ink `#141414`, white `#FFFFFF`, pale yellow `#FFF09A`, blue `#2F5BFF`, light cyan `#C9F3F7`.
- **"Inspect this page":** the loud version. It has 2.5px dashed blue outlines, solid blue labels with white text, and a black status message. The labels cover headings, navigation and the main action. The middle and quiet versions were compared and rejected (see `screens/inspect-side-by-side.png`).

## Files
- `mockups/portfolio.html`: static mockup of the chosen design
- `mockups/portfolio-inspect.html`: the same mockup with inspect mode on
- `mockups/screens/`: screenshots at 1280px and 375px

## Status
- Tests are written but **not yet run or reviewed**:
  - `tests/unit/inspect.test.ts` (Vitest)
  - `tests/e2e/portfolio.spec.ts` (Playwright and axe)
- Implementation has not started, so `index.html` is unchanged.

## Next steps
1. Review the tests.
2. Run them and confirm they fail for the right reasons.
3. Build the page until they pass.

## Open decisions
- **Hero image:** decided on 21 December. It's the aml-mini-agent terminal card from the LinkedIn banner, rebuilt in HTML (role="img" with a short description) and labelled "sample run, mock data".
- **"GSH" mark:** a placeholder.
- **Dark mode:** for later. The page is light-only until it's designed, and its test was dropped.
- **German and English versions:** for later.
- **"GSH" mark:** left out until decided.

## Progress (21 December)
- Done: `js/inspect.js` (labels), `js/main.js` (inspect toggle), and in `index.html` the skip link, inspect button and status message. Results strip done too.
- Restyle done: Mona Sans in `fonts/`, screenshots moved to `images/`, split hero, pill buttons, outlined project boxes. Light only. All tests pass (20 unit, 44 browser).

- Follow-ups: the pause button sits above the moving text, hovering pauses the strip, the hero card links to the aml-mini-agent repo in a new tab, and the Verimi stories have drawings (`mockups/verimi-art.html`). Smooth scrolling respects Reduce motion.
- 22 December: "Selected work at Verimi" and "How I lead" now have the heading on top and three cards in a row (stacked on mobile), and the leadership stories have drawings (`mockups/stories-row.html`). The layout options compared are in `mockups/verimi-layout-A.html` and `verimi-layout-B.html`. 
- 22 December: "Before Verimi" is a ruled list of four entries beside the heading (`mockups/before-A.html`, chosen over the cards in `before-B.html`).
- Smooth scrolling: it works in the page, but a Chrome extension on the user's machine turns it off. The user kept the CSS approach.
- Every link to another site opens in a new tab and tells screen readers so. The footer has GitHub and LinkedIn buttons under the email link. All tests pass (20 unit, 64 browser).

## Decided on 21 December
- **Mobile navigation:** the section links wrap onto their own row at 375px, with no menu button.
- **Message position:** while inspecting, the status message sits below the button (now tested).
- **Focus test:** it compares each control with and without focus, so an always-on shadow doesn't count as a focus indicator.

## Content pass (later)
- ~~Should the title be "Lead" or "Senior"?~~ Decided on 22 December: keep "Lead Frontend Developer", the official Verimi title. Target roles are hands-on senior IC roles and lead roles.
- Which story does the ~70% figure belong to?
- Is "Available immediately, open to relocation" still true?
