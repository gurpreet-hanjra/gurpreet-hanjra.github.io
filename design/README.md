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
- **Hero image:** the journal screenshot for now.
- **"GSH" mark:** a placeholder.
- **Dark mode:** not designed yet.
- **Message position:** while inspecting, the status message should sit below the button.

## Content pass (later)
- Should the title be "Lead" or "Senior"?
- Which story does the ~70% figure belong to?
- Is "Available immediately, open to relocation" still true?
