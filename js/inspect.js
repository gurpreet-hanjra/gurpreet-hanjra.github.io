// @ts-check
// Labels for "Inspect this page": what a screen reader would announce for an
// element as a heading, landmark or control. Plain JS with JSDoc types so
// GitHub Pages can serve it without a build step; `tsc` checks it strictly.

/** @param {string} text */
const collapse = (text) => text.replace(/\s+/g, ' ').trim();

/**
 * The text a screen reader reads out for a node's contents: skips anything
 * marked aria-hidden and uses an image's alt text.
 * @param {Node} node
 * @returns {string}
 */
function readableText(node) {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (!(node instanceof Element)) return '';
  if (node.getAttribute('aria-hidden') === 'true') return '';
  if (node.tagName === 'IMG') return ` ${node.getAttribute('alt') ?? ''} `;
  return Array.from(node.childNodes, readableText).join('');
}

/**
 * The accessible name: aria-label wins, as it does for screen readers;
 * otherwise the readable text.
 * @param {Element} el
 * @returns {string}
 */
function accessibleName(el) {
  const label = collapse(el.getAttribute('aria-label') ?? '');
  return label || collapse(readableText(el));
}

/**
 * Describes an element the way a screen reader announces it, or returns null
 * when it is not a heading, landmark or control. Never changes the element.
 * @param {Element} el
 * @returns {string | null}
 */
export function inspectLabel(el) {
  const tag = el.tagName.toLowerCase();
  const heading = /^h([1-6])$/.exec(tag);
  if (heading) return `Heading level ${heading[1]}`;

  switch (tag) {
    case 'nav': {
      const name = collapse(el.getAttribute('aria-label') ?? '');
      return name ? `Navigation: ${name}` : 'Navigation';
    }
    case 'main':
      return 'Main content';
    case 'footer':
      return 'Footer';
    case 'a':
      return el.hasAttribute('href') ? `Link: ${accessibleName(el)}` : null;
    case 'button':
      return `Button: ${accessibleName(el)}`;
    default:
      return null;
  }
}
