import { expect, it, vi } from 'bun:test';
import { render, waitFor } from '@testing-library/react';
import { AnimatedWidth } from './animated-width';

it('measures replacement content without locking the control to the previous width', async () => {
  const width = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
    if (this.style.maxWidth !== 'none') return 48;
    return this.textContent === 'Longer' ? 180 : 72;
  });
  try {
    const { container, rerender } = render(<AnimatedWidth constrainContent>Short</AnimatedWidth>);
    const wrapper = container.querySelector('[data-slot=animated-width]');
    expect(wrapper).toHaveStyle({ width: '72px' });
    rerender(<AnimatedWidth constrainContent>Longer</AnimatedWidth>);
    await waitFor(() => expect(wrapper).toHaveStyle({ width: '180px' }));
    expect(wrapper?.firstElementChild).toHaveClass('max-w-full');
    expect(wrapper?.querySelector('div')?.style.maxWidth).toBe('');
  } finally {
    width.mockRestore();
  }
});
