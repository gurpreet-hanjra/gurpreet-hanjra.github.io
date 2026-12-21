// @ts-check
import { inspectLabel } from './inspect.js';

const STATUS_ON = 'Showing the headings, links and landmarks a screen reader uses.';
const STATUS_OFF = 'Stopped inspecting.';
// The design labels headings, the section navigation and the main action.
const TARGETS = 'h1, h2, h3, h4, h5, h6, nav, [data-inspect]';

/**
 * Wires up the "Inspect this page" toggle. The only state is `inspecting`;
 * everything on screen is rendered from it.
 * @param {HTMLButtonElement} button
 * @param {HTMLElement} status
 */
function setUpInspect(button, status) {
  let inspecting = false;

  /** @param {boolean} on */
  function render(on) {
    document.documentElement.classList.toggle('inspecting', on);
    // Only the text changes, so the decorative arrow inside the button stays.
    const text = button.querySelector('.btn-text') ?? button;
    text.textContent = on ? 'Stop inspecting' : 'Inspect this page';
    status.textContent = on ? STATUS_ON : STATUS_OFF;

    for (const old of document.querySelectorAll('.inspect-label')) old.remove();
    if (!on) return;
    for (const target of document.querySelectorAll(TARGETS)) {
      const text = inspectLabel(target);
      if (!text) continue;
      const label = document.createElement('span');
      label.className = 'inspect-label';
      label.setAttribute('aria-hidden', 'true'); // visual only: screen readers already hear this
      label.textContent = text;
      target.prepend(label);
    }
  }

  /** @param {boolean} on */
  function set(on) {
    inspecting = on;
    render(inspecting);
  }

  button.addEventListener('click', () => set(!inspecting));
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !inspecting) return;
    set(false);
    button.focus();
  });
}

/**
 * Wires up the pause/play button of the scrolling results strip.
 * @param {HTMLElement} strip
 * @param {HTMLButtonElement} toggle
 */
function setUpResults(strip, toggle) {
  let paused = false;
  toggle.addEventListener('click', () => {
    paused = !paused;
    strip.classList.toggle('paused', paused);
    toggle.setAttribute('aria-label', paused ? 'Play scrolling results' : 'Pause scrolling results');
  });
}

const strip = document.getElementById('results');
const resultsToggle = document.getElementById('results-toggle');
if (strip && resultsToggle instanceof HTMLButtonElement) setUpResults(strip, resultsToggle);

const button = document.getElementById('inspect-toggle');
const status = document.getElementById('inspect-status');
if (button instanceof HTMLButtonElement && status) setUpInspect(button, status);
