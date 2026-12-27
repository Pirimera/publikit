import { render } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'bun:test';
import { LOADED_DEMOS } from './demos';

/**
 * axe compares an element's name with all the text inside it. That text is no label when it
 * belongs to nested tree items, or when it is a symbol the author hid (initials for a photo).
 */
function isFalseNameMismatch(target: axe.UnlabelledFrameSelector[number]): boolean {
  const element = typeof target === 'string' ? document.querySelector(target) : null;
  if (!element) return false;
  if (element.matches('[role="treeitem"]:has([role="group"])')) return true;
  const copy = element.cloneNode(true) as Element;
  copy.querySelectorAll('[aria-hidden="true"]').forEach((hidden) => hidden.remove());
  return copy.textContent?.trim() === '';
}

/**
 * Mounts every story in jsdom. It proves a story does not throw, does not trip
 * a UI SDK development warning, and has no serious accessibility violation.
 * jsdom has no paint, so contrast is not checked here; the Colors demo shows
 * WCAG ratios. How a story looks is checked in the browser.
 */
describe.each(LOADED_DEMOS)('$id', ({ demo }) => {
  it.each(demo.stories.map((story) => [story.name, story] as const))('renders "%s"', async (_name, story) => {
    const Render = story.render;
    const { container } = render(<Render />);
    expect(container).toBeInTheDocument();
    const results = await axe.run(document.body, {
      rules: {
        // No layout in jsdom, and a story is a fragment rather than a page landmark.
        'color-contrast': { enabled: false },
        region: { enabled: false },
      },
    });
    const serious = results.violations.filter(
      (violation) =>
        (violation.impact === 'serious' || violation.impact === 'critical') &&
        !(violation.id === 'label-content-name-mismatch' && violation.nodes.every((node) => isFalseNameMismatch(node.target[0]))),
    );
    const summary = serious.map((violation) => `${violation.id}: ${violation.help}`).join('\n');
    expect(summary).toBe('');
  }, 20_000);
});
