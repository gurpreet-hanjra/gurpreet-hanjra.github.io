import { describe, expect, it } from 'vitest';
import { inspectLabel } from '../../js/inspect.js';

/** Builds a detached element from HTML so each case stays self-contained. */
function el(html: string): Element {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  const node = template.content.firstElementChild;
  if (!node) throw new Error(`No element in: ${html}`);
  return node;
}

describe('inspectLabel', () => {
  it.each([1, 2, 3, 4, 5, 6])('names an h%i by its heading level', (level) => {
    expect(inspectLabel(el(`<h${level}>Title</h${level}>`))).toBe(`Heading level ${level}`);
  });

  it('names a labelled nav with its label', () => {
    expect(inspectLabel(el('<nav aria-label="Sections"><a href="#a">A</a></nav>'))).toBe('Navigation: Sections');
  });

  it('names an unlabelled nav without a trailing colon', () => {
    expect(inspectLabel(el('<nav><a href="#a">A</a></nav>'))).toBe('Navigation');
  });

  it.each([
    ['<main></main>', 'Main content'],
    ['<footer></footer>', 'Footer'],
  ])('names the landmark %s', (html, label) => {
    expect(inspectLabel(el(html))).toBe(label);
  });

  it('names a link by its visible text', () => {
    expect(inspectLabel(el('<a href="mailto:x@example.com">Email me</a>'))).toBe('Link: Email me');
  });

  it('ignores decorative content hidden from screen readers', () => {
    const link = el('<a href="#">Email me<span aria-hidden="true">↘</span></a>');
    expect(inspectLabel(link)).toBe('Link: Email me');
  });

  it('collapses whitespace in accessible names', () => {
    expect(inspectLabel(el('<a href="#">\n  Email\n   me  </a>'))).toBe('Link: Email me');
  });

  it('prefers aria-label over visible text, as screen readers do', () => {
    expect(inspectLabel(el('<button aria-label="Pause scrolling results">II</button>'))).toBe(
      'Button: Pause scrolling results',
    );
  });

  it('uses an image alt text inside a link', () => {
    expect(inspectLabel(el('<a href="#"><img src="x.png" alt="GitHub"></a>'))).toBe('Link: GitHub');
  });

  it.each(['<p>Text</p>', '<div>Box</div>', '<span>Bit</span>', '<a>No href</a>'])(
    'returns null for %s, which screen readers do not announce as a landmark, heading or control',
    (html) => {
      expect(inspectLabel(el(html))).toBeNull();
    },
  );

  it('does not change the element it describes', () => {
    const link = el('<a href="#">Email me</a>');
    const before = link.outerHTML;
    inspectLabel(link);
    expect(link.outerHTML).toBe(before);
  });
});
