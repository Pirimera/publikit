import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { settle } from '@ui-sdk/core/testing';
import { InboxList, ListView } from '../src';

describe('ListView window', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(200);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('mounts the rows in view and not the rest of a long list', async () => {
    const items = Array.from({ length: 40 }, (_, index) => ({ id: String(index), title: `Row ${index}` }));
    render(
      <div style={{ height: 200 }}>
        <ListView items={items} renderItem={(item) => <span>{item.title}</span>} />
      </div>,
    );
    await act(settle);

    expect(screen.getByText('Row 0')).toBeInTheDocument();
    expect(screen.queryByText('Row 39')).toBeNull();
  });

  for (const layout of ['list', 'inbox'] as const) {
    it(`keeps the same keyboard and range order after collapsing a group in ${layout}`, async () => {
      const items = ['group:first', 'b', 'c', 'd'].map((id, index) => ({ id, group: ['first', 'middle', 'middle', 'last'][index] }));
      const select = vi.fn();
      const open = vi.fn();
      const props = {
        items,
        groupBy: (item: typeof items[number]) => item.group,
        selection: { selectedIds: [], onSelectionChange: select },
        onItemSelect: open,
      };
      render(layout === 'inbox' ? (
        <InboxList {...props} renderItem={item => item.id} getItemLabel={item => item.id} />
      ) : (
        <ListView {...props} renderItem={(item, state) => (
          <button type="button" aria-pressed={state.selected} {...state.controlProps}>{item.id}</button>
        )} />
      ));
      await act(settle);
      const button = (name: string) => screen.getByRole('button', { name });
      const header = button('middle');
      fireEvent.click(header);
      expect(header).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('button', { name: 'b' })).toBeNull();
      const first = button('group:first');
      fireEvent.click(first);
      fireEvent.keyDown(first, { key: 'ArrowDown' });
      expect(button('d')).toHaveFocus();
      fireEvent.click(button('d'), { shiftKey: true });
      expect(select).toHaveBeenLastCalledWith(['group:first', 'd']);
      expect(open).toHaveBeenCalledTimes(1);
      fireEvent.click(header);
      expect(button('b')).toBeInTheDocument();
    });
  }
});
