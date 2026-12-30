import { afterEach, expect, it, setSystemTime, vi } from 'bun:test';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { settle } from '@ui-sdk/core/testing';
import { CalendarView, KanbanBoardView, ListView, TableView, type ViewItemState } from '../src';

const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
const renderItem = (item: { id: string }, state: ViewItemState) => (
  <button type="button" onClick={state.onSelect} {...state.controlProps}>{item.id}</button>
);
const columns = [{ key: 'id', label: 'Name', value: (item: { id: string }) => item.id }];
const monthEnd = new Date(2028, 0, 31, 14, 27);

afterEach(() => {
  cleanup();
  setSystemTime();
});

it('walks calendar months even at month end and uses the host month label', () => {
  setSystemTime(monthEnd);
  render(<CalendarView items={items} renderItem={renderItem} layout="month"
    labels={{ month: (date) => `Month ${date.getMonth() + 1}` }} />);
  const next = screen.getByRole('button', { name: 'Next' });
  fireEvent.click(next);
  expect(screen.getByText('Month 2')).toBeInTheDocument();
  fireEvent.click(next);
  expect(screen.getByText('Month 3')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
  expect(screen.getByText('Month 2')).toBeInTheDocument();
});

it('ignores clicks, outside releases and cancelled drags, and preserves time on a real drop', () => {
  setSystemTime(monthEnd);
  const change = vi.fn();
  const { container } = render(<CalendarView items={items} renderItem={renderItem} layout="month"
    onItemDateChange={change} getDate={() => monthEnd} />);
  const item = screen.getByText('a');
  const day = container.querySelector('[data-cal-day="2028-02-01"]');
  if (!day) throw new Error('Missing adjacent day');
  const down = () => fireEvent.pointerDown(item, { pointerId: 1, button: 0, isPrimary: true });
  const up = (where: Element) => fireEvent.pointerUp(where, { pointerId: 1 });
  down();
  up(item);
  down();
  up(document.body);
  up(day);
  down();
  fireEvent.pointerCancel(item, { pointerId: 1 });
  up(day);
  expect(change).not.toHaveBeenCalled();
  down();
  up(day);
  expect(change).toHaveBeenCalledExactlyOnceWith(items[0], new Date(2028, 1, 1, 14, 27));
});

it('limits selection and keyboard focus to valid days on screen in calendar order', () => {
  setSystemTime(monthEnd);
  const select = vi.fn();
  const dates = [monthEnd, new Date(2028, 0, 30), new Date(2028, 5, 1), new Date(NaN)];
  render(<div dir="rtl"><CalendarView layout="month" items={[...items, { id: 'd' }]}
    renderItem={renderItem} getDate={({ id }) => dates['abcd'.indexOf(id)]}
    selection={{ selectedIds: [], onSelectionChange: select }} /></div>);
  fireEvent.keyDown(screen.getByText('b'), { key: 'a', ctrlKey: true });
  expect(select).toHaveBeenCalledWith(['b', 'a']);
  fireEvent.keyDown(screen.getByText('b'), { key: 'j' });
  expect(screen.getByText('a')).toHaveFocus();
});

it('moves a date in the visual direction in RTL', () => {
  setSystemTime(monthEnd);
  const change = vi.fn();
  render(<div dir="rtl"><CalendarView layout="week" items={items} renderItem={renderItem}
    getDate={() => monthEnd} onItemDateChange={change} /></div>);
  fireEvent.keyDown(screen.getByText('a'), { key: 'ArrowLeft', shiftKey: true });
  expect(change).toHaveBeenCalledWith(items[0], new Date(2028, 1, 1, 14, 27));
});

it('does not move focus into another mounted list with the same item ids', async () => {
  const list = <ListView items={items} renderItem={renderItem} />;
  render(<>{list}{list}</>);
  await act(settle);
  const a = screen.getAllByText('a')[1];
  for (let n = 0; n < 2; n++) {
    a.focus();
    fireEvent.keyDown(a, { key: 'j' });
    expect(screen.getAllByText('b')[1]).toHaveFocus();
  }
});

it('uses one scroll viewport for wide tables and keeps a usable column after preferences go stale', () => {
  const { container } = render(<TableView items={items} columns={columns} visibleColumnKeys={['removed']} />);
  const header = screen.getByRole('columnheader', { name: /Name/ });
  const viewport = container.querySelector('[data-slot="scroll-area-viewport"]');
  if (!viewport) throw new Error('Missing viewport');
  expect(viewport).toContainElement(header);
  expect(viewport).not.toHaveClass('overflow-x-hidden!');
  expect(header.closest('.overflow-hidden.rounded-lg')).toBeNull();
});

it('keeps table grouping from the layout, including the empty group id', () => {
  render(<TableView items={items} columns={columns} groupBy={item => item.id === 'a' ? '' : 'all'}
    groupLabel={id => id || 'Unassigned'} />);
  expect(screen.getByText('Unassigned')).toBeInTheDocument();
  expect(screen.getAllByRole('grid')).toHaveLength(2);
});

const groupedTable = {
  items,
  columns: [...columns, { key: 'desk', label: 'Desk', width: '120px' }],
  groupBy: (item: { id: string }) => item.id === 'a' ? 'First' : 'Second',
};

function resizeAndMoveName() {
  const header = screen.getAllByRole('columnheader', { name: 'Name' })[0];
  act(() => header.focus());
  fireEvent.keyDown(header, { key: 'ArrowRight', shiftKey: true });
  fireEvent.keyDown(header, { key: ' ' });
  fireEvent.keyDown(header, { key: 'ArrowRight' });
  fireEvent.keyDown(header, { key: ' ' });
}

function expectGroupColumns(names: string[], widths: string) {
  const grids = screen.getAllByRole('grid');
  expect(grids).toHaveLength(2);
  for (const grid of grids) {
    expect(within(grid).getAllByRole('columnheader').map(header => header.textContent)).toEqual(names);
    expect(within(grid).getByRole('presentation')).toHaveStyle({ gridTemplateColumns: widths });
  }
}

it('shares column order and widths across groups and keeps them after reopening a group', async () => {
  render(<TableView {...groupedTable} />);
  await act(settle);
  resizeAndMoveName();
  expectGroupColumns(['Desk', 'Name'], '120px 176px');
  const first = screen.getByRole('button', { name: 'First' });
  fireEvent.click(first);
  expect(screen.getAllByRole('grid')).toHaveLength(1);
  fireEvent.click(first);
  await act(settle);
  expectGroupColumns(['Desk', 'Name'], '120px 176px');
});

it('leaves controlled column changes to the host for every group', async () => {
  const onColumnOrderChange = vi.fn();
  const onColumnWidthsChange = vi.fn();
  const props = { ...groupedTable, onColumnOrderChange, onColumnWidthsChange };
  const { rerender } = render(<TableView {...props} columnOrder={['id', 'desk']} columnWidths={{ id: 200 }} />);
  await act(settle);
  resizeAndMoveName();
  expect(onColumnOrderChange).toHaveBeenCalledExactlyOnceWith(['desk', 'id']);
  expect(onColumnWidthsChange).toHaveBeenCalledExactlyOnceWith({ id: 216 });
  expectGroupColumns(['Name', 'Desk'], '200px 120px');
  rerender(<TableView {...props} columnOrder={['desk', 'id']} columnWidths={{ id: 216 }} />);
  await act(settle);
  expectGroupColumns(['Desk', 'Name'], '120px 216px');
});

it('keeps the selection in other groups when toggling a group header', () => {
  const select = vi.fn();
  render(<TableView items={items} columns={columns} groupBy={(item) => item.id === 'a' ? 'A' : 'B'}
    selection={{ selectedIds: ['c'], onSelectionChange: select }} />);
  const group = screen.getAllByRole('grid')[0];
  fireEvent.click(within(group).getByLabelText('Select all rows'));
  expect(select.mock.calls[0][0].sort()).toEqual(['a', 'c']);
});

it('honors host labels for empty lists and loading boards', () => {
  const { rerender } = render(<ListView items={[]} renderItem={renderItem} labels={{ noItems: 'Empty list' }} />);
  expect(screen.getByText('Empty list')).toBeInTheDocument();
  rerender(<KanbanBoardView items={[]} columns={[]} getItemColumnId={item => item.id}
    renderItem={renderItem} loading labels={{ loading: 'Busy' }} />);
  expect(screen.getByText('Busy')).toBeInTheDocument();
});

it('keeps the agenda inside a single scroll viewport with local keyboard navigation', () => {
  const { container } = render(<CalendarView items={items} getDate={() => monthEnd} renderItem={renderItem} />);
  const viewports = container.querySelectorAll('[data-slot="scroll-area-viewport"]');
  expect(viewports).toHaveLength(1);
  expect(viewports[0]).toContainElement(screen.getByText('c'));
  fireEvent.keyDown(screen.getByText('a'), { key: 'j' });
  expect(screen.getByText('b')).toHaveFocus();
});

it('moves to the primary control even when another toggle comes first', async () => {
  render(<KanbanBoardView items={items} columns={[{ id: 'open', label: 'Open' }]}
    getItemColumnId={() => 'open'} renderItem={(item, state) => (
      <>
        <button type="button" aria-pressed={false}>Star {item.id}</button>
        {renderItem(item, state)}
      </>
    )} />);
  await act(settle);
  fireEvent.keyDown(screen.getByText('a'), { key: 'ArrowDown' });
  expect(screen.getByText('b')).toHaveFocus();
});

it('skips collapsed columns in focus, selection and keyboard moves', async () => {
  const move = vi.fn();
  const select = vi.fn();
  render(<KanbanBoardView items={items} columns={items.map(({ id }) => ({ id, label: id.toUpperCase() }))}
    getItemColumnId={(item) => item.id} renderItem={renderItem} collapsedColumnIds={['b']}
    selection={{ selectedIds: [], onSelectionChange: select }} onItemMove={move} />);
  await act(settle);
  const first = screen.getByText('a');
  fireEvent.keyDown(first, { key: 'ArrowRight' });
  expect(screen.getByText('c')).toHaveFocus();
  fireEvent.keyDown(first, { key: 'a', ctrlKey: true });
  expect(select).toHaveBeenCalledWith(['a', 'c']);
  fireEvent.keyDown(first, { key: 'ArrowRight', shiftKey: true });
  expect(move).toHaveBeenCalledWith('a', 'c', 0);
});

it('reaches the last card in a virtualized column with End', async () => {
  const many = Array.from({ length: 100 }, (_, i) => ({ id: `Card ${i}` }));
  render(<KanbanBoardView items={many} columns={[{ id: 'todo', label: 'Todo' }]}
    getItemColumnId={() => 'todo'} renderItem={renderItem} />);
  await act(settle);
  expect(screen.queryByText('Card 99')).toBeNull();
  fireEvent.keyDown(screen.getByText('Card 0'), { key: 'End' });
  await act(settle);
  expect(document.activeElement?.textContent).toBe('Card 99');
});
