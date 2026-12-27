import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, spyOn, vi } from 'bun:test';
import { GlassLayer, type GlassLayerProps } from '../src';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Host(props: GlassLayerProps) {
  return <button type="button" data-glass-host="" className="fallback">
    <GlassLayer {...props} />
    Save
  </button>;
}

describe('GlassLayer', () => {
  it('renders on the server without probing the browser or hiding the CSS fallback', () => {
    const context = spyOn(HTMLCanvasElement.prototype, 'getContext');
    const html = renderToString(<Host surface="hybrid" />);
    expect(context).not.toHaveBeenCalled();
    expect(html).toContain('class="fallback"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toMatch(/<button[^>]+data-glass-ready/);
  });

  it('skips GPU setup for disabled glass and leaves host actions usable', () => {
    const context = spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const click = vi.fn();
    const { getByRole } = render(
      <StrictMode>
        <button type="button" data-glass-host="" onClick={click}>
          <GlassLayer disabled live />
          Open
        </button>
      </StrictMode>,
    );
    const button = getByRole('button', { name: 'Open' });
    expect(context.mock.calls.some(([kind]) => kind === 'webgl2')).toBe(false);
    fireEvent.click(button);
    expect(click).toHaveBeenCalledTimes(1);
    expect(button.hasAttribute('data-glass-ready')).toBe(false);
  });

  for (const surface of ['liquid', 'hybrid', 'frosted', 'clear'] as const) {
    it(`keeps ${surface} decorative and preserves the focused host without WebGL`, () => {
      const { getByRole, rerender } = render(<Host surface={surface} />);
      const button = getByRole('button', { name: 'Save' });
      button.focus();
      rerender(<Host surface={surface} look={{ adaptive: true }} disabled />);
      expect(document.activeElement).toBe(button);
      expect(button.querySelectorAll('canvas')).toHaveLength(1);
      const canvas = button.querySelector('canvas');
      expect(canvas?.style.pointerEvents).toBe('none');
      expect(canvas?.tabIndex).toBe(-1);
      expect(button.hasAttribute('data-glass-tone')).toBe(false);
      expect(button.hasAttribute('data-glass-ready')).toBe(false);
    });
  }

  it('keeps the host CSS look when WebGL2 is unavailable', () => {
    const { container } = render(
      <div data-glass-host="" className="bg-background/85">
        <GlassLayer swell={false} />
        <span>content</span>
      </div>,
    );
    const host = container.firstElementChild as HTMLElement;
    const canvas = host.querySelector('canvas');
    expect(canvas).not.toBeNull();
    expect(canvas?.getAttribute('aria-hidden')).toBe('true');
    expect(host.hasAttribute('data-glass-ready')).toBe(false);
    expect(host.textContent).toBe('content');
  });
});
