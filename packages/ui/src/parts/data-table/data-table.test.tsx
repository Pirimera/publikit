import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../dropdown-menu';
import { UiLabelsProvider } from '../../labels/ui-labels';
import { DataTable, type DataTableProps } from './data-table';

type Row = { id: string; name: string };
const make = (count: number): Row[] => Array.from({ length: count }, (_, index) => ({ id: `r${index}`, name: `Row ${index}` }));
const plain: DataTableProps<Row>['columns'] = [
  { id: 'name', header: 'Name', cell: (row) => row.name, sortable: true },
  { id: 'id', header: 'ID', cell: (row) => row.id },
];
const columns: DataTableProps<Row>['columns'] = [
  { ...plain[0], pin: 'start' },
  { id: 'action', header: 'Action', cell: (row) => <button type="button">Delete {row.id}</button> },
];

/** jsdom has no layout. */
const height = (element: HTMLElement, headerHeight = 45) => {
  if (element.matches('[role="grid"] > [role="presentation"]')) return headerHeight;
  return element.matches('[role=row], [data-index]') ? 48 : 400;
};
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) { return height(this); });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) { return new DOMRect(0, 0, 600, height(this)); });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function show(props: Partial<DataTableProps<Row>> = {}) {
  const view = render(<DataTable rows={make(8)} columns={columns} {...props} />);
  await act(settle);
  return view;
}
const cell = (name: string) => screen.getByRole('gridcell', { name });

describe('DataTable', () => {
  it('opens a row without replacing checked rows and retains the range anchor', async () => {
    const onRowSelect = vi.fn();
    const onSelectionChange = vi.fn();
    await show({ selectedIds: ['r0'], onSelectionChange, onRowSelect });
    fireEvent.click(cell('Row 2'));
    expect(onRowSelect).toHaveBeenCalledWith(make(3)[2]);
    expect(onSelectionChange).not.toHaveBeenCalled();
    fireEvent.click(cell('Row 3'), { shiftKey: true });
    expect(onSelectionChange.mock.calls[0][0]).toContain('r2');
    expect(onSelectionChange.mock.calls[0][0]).toContain('r3');
    expect(onRowSelect).toHaveBeenCalledTimes(1);
  });

  it('toggles a row by itself without an activation callback', async () => {
    const onSelectionChange = vi.fn();
    await show({ selectedIds: ['r0'], onSelectionChange });
    fireEvent.click(cell('Row 2'));
    expect(onSelectionChange).toHaveBeenCalledWith(['r0', 'r2']);
  });

  it('starts a Shift range at the focused row and moves the anchor with ordinary arrows', async () => {
    const onSelectionChange = vi.fn();
    await show({ selectedIds: [], onSelectionChange });
    act(() => screen.getByRole('columnheader', { name: 'Name' }).focus());
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{Shift>}{ArrowDown}{/Shift}');
    expect(onSelectionChange).toHaveBeenLastCalledWith(['r2', 'r3']);
    await userEvent.keyboard('{ArrowDown}{Shift>}{ArrowDown}{/Shift}');
    expect(onSelectionChange).toHaveBeenLastCalledWith(['r4', 'r5']);
  });

  it('keeps one Tab stop while offering selection and sorting on the grid cells', async () => {
    const onSelectionChange = vi.fn();
    const onRowSelect = vi.fn();
    const onSortChange = vi.fn();
    await show({ columns: plain, selectedIds: [], onSelectionChange, onRowSelect, onSortChange });
    const grid = screen.getByRole('grid');
    expect(grid).toHaveAttribute('aria-multiselectable', 'true');
    const [selectAll, name] = screen.getAllByRole('columnheader');
    expect([...grid.querySelectorAll<HTMLElement>('*')].filter(el => el.tabIndex >= 0)).toEqual([selectAll]);
    act(() => selectAll.focus());
    await userEvent.keyboard(' ');
    expect(onSelectionChange).toHaveBeenLastCalledWith(make(8).map(row => row.id));
    await userEvent.keyboard('{ArrowDown} ');
    expect(onSelectionChange).toHaveBeenLastCalledWith(['r0']);
    expect(onRowSelect).not.toHaveBeenCalled();
    await userEvent.keyboard('{ArrowUp}{ArrowRight}{Enter}');
    expect(name).toHaveFocus();
    expect(onSortChange).toHaveBeenCalledWith([{ id: 'name', direction: 'asc' }]);
  });

  it('continues grid navigation after clicking a built-in sort or selection control', async () => {
    const onSelectionChange = vi.fn();
    const onSortChange = vi.fn();
    await show({ columns: plain, onSelectionChange, onSortChange, getRowLabel: row => 'Check ' + row.name });
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(onSortChange).toHaveBeenCalledTimes(1);
    await userEvent.keyboard('{ArrowDown}');
    expect(cell('Row 0')).toHaveFocus();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Check Row 1' }));
    expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith(['r1']);
    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    expect(cell('Row 2')).toHaveFocus();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select all rows' }));
    expect(onSelectionChange).toHaveBeenLastCalledWith(make(8).map(row => row.id));
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveFocus();
  });

  it('leaves cursor movement to a text field in a column header', async () => {
    await show({ columns: [{ ...plain[0], header: <input aria-label="Filter" defaultValue="abcd" /> }, plain[1]] });
    const field = screen.getByRole<HTMLInputElement>('textbox', { name: 'Filter' });
    act(() => field.focus());
    await userEvent.keyboard('{Home}{ArrowRight}');
    expect(field).toHaveFocus();
    expect(field.selectionStart).toBe(1);
  });

  it('sorts from the keyboard instead of picking the column up', async () => {
    const onSortChange = vi.fn();
    await show({ onSortChange });
    act(() => screen.getByRole('button', { name: 'Name' }).focus());
    await userEvent.keyboard('{Enter}');
    expect(onSortChange).toHaveBeenCalledWith([{ id: 'name', direction: 'asc' }]);
    await userEvent.keyboard(' ');
    expect(onSortChange).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('columnheader', { name: 'Name' })).not.toHaveAttribute('data-dragging');
  });

  it('leaves the row alone when a control in a cell is pressed', async () => {
    const onRowSelect = vi.fn();
    await show({ onRowSelect });
    await userEvent.click(screen.getByRole('button', { name: 'Delete r1' }));
    expect(onRowSelect).not.toHaveBeenCalled();
    await userEvent.click(cell('Row 1'));
    expect(onRowSelect).toHaveBeenCalledTimes(1);
  });

  it('leaves focus, selection and activation to the popup inside a cell', async () => {
    const onRowSelect = vi.fn();
    const onSelectionChange = vi.fn();
    const onChange = vi.fn();
    const onAction = vi.fn();
    await show({
      rows: make(1), onRowSelect, onSelectionChange,
      columns: [{
        id: 'status', header: 'Status', cell: () => (
          <>
            <Select defaultValue="a" onValueChange={onChange}>
              <SelectTrigger aria-label="State"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="a">Open</SelectItem>
                <SelectItem value="b">Closed</SelectItem>
              </SelectContent>
            </Select>
            <DropdownMenu>
              <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
              <DropdownMenuContent><DropdownMenuItem onSelect={onAction}>Edit</DropdownMenuItem></DropdownMenuContent>
            </DropdownMenu>
          </>
        ),
      }],
    });
    const trigger = screen.getByRole('combobox', { name: 'State' });
    await userEvent.click(trigger);
    await act(settle);
    await userEvent.click(screen.getByRole('option', { name: 'Closed' }));
    await act(settle);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveTextContent('Closed');
    await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
    await act(settle);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    await act(settle);
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onRowSelect).not.toHaveBeenCalled();
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  it('keeps a tab stop, and working arrow keys, when the active row goes', async () => {
    const { rerender } = await show();
    await userEvent.click(cell('Row 7'));
    rerender(<DataTable rows={make(2)} columns={columns} />);
    await act(settle);
    expect(document.querySelectorAll('[role=gridcell][tabindex="0"], [role=columnheader][tabindex="0"]')).toHaveLength(1);
    act(() => screen.getByRole('columnheader', { name: 'Name' }).focus());
    await userEvent.keyboard('{ArrowDown}');
    expect(cell('Row 0')).toHaveFocus();
  });

  it('follows the focused record after sorting and opens the new neighbour', async () => {
    const rows = make(7);
    const onRowSelect = vi.fn();
    const { rerender } = await show({ rows, onRowSelect });
    await userEvent.click(cell('Row 1'));
    rerender(<DataTable rows={[...rows].reverse()} columns={columns} onRowSelect={onRowSelect} />);
    await act(settle);
    expect(cell('Row 1')).toHaveFocus();
    expect(cell('Row 1')).toHaveAttribute('tabindex', '0');
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(cell('Row 0')).toHaveFocus();
    expect(onRowSelect).toHaveBeenLastCalledWith(rows[0]);
  });

  it('keeps focus and reveals a record sorted beyond the old window', async () => {
    const rows = make(120);
    const { rerender } = await show({ rows });
    const viewport = document.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]');
    if (!viewport) throw new Error('Missing viewport');
    const scrollTo = vi.fn();
    viewport.scrollTo = scrollTo as unknown as typeof viewport.scrollTo;
    const focused = cell('Row 1');
    await userEvent.click(focused);
    rerender(<DataTable rows={[...rows].reverse()} columns={columns} />);
    await act(settle);
    expect(focused).toHaveFocus();
    expect(focused).toHaveAttribute('tabindex', '0');
    expect(focused.closest('[role=row]')).toHaveAttribute('aria-rowindex', '120');
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 119 * 48 - viewport.clientHeight });
  });

  it('moves down in the same column after a keyboard reorder', async () => {
    await show({ columns: plain });
    const name = screen.getByRole('columnheader', { name: 'Name' });
    act(() => name.focus());
    await userEvent.keyboard(' {ArrowRight} ');
    await act(settle);
    expect(screen.getAllByRole('columnheader')[1]).toBe(name);
    expect(name).toHaveFocus();
    expect(name).toHaveAttribute('tabindex', '0');
    await userEvent.keyboard('{ArrowDown}');
    expect(cell('Row 0')).toHaveFocus();
  });

  it('keeps a keyboard entry point when the host changes the selected row before focus', async () => {
    const rows = make(69);
    const { rerender } = await show({ rows, columns: plain, selectedId: 'r68' });
    expect(cell('Row 68')).toHaveAttribute('tabindex', '0');
    rerender(<DataTable rows={rows} columns={plain} selectedId="r0" />);
    await act(settle);
    expect(screen.queryByText('Row 68')).toBeNull();
    expect(cell('Row 0')).toHaveAttribute('tabindex', '0');
    await userEvent.tab();
    expect(cell('Row 0')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(cell('Row 1')).toHaveFocus();
  });

  it('retains a focused control when scrolling its row out of the window', async () => {
    await show({ rows: make(100) });
    const button = screen.getByRole('button', { name: 'Delete r0' });
    act(() => button.focus());
    const viewport = document.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]');
    if (!viewport) throw new Error('Missing viewport');
    viewport.scrollTop = 4000;
    fireEvent.scroll(viewport);
    await act(settle);
    expect(cell('Row 85')).toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it('states the full row count while it renders a window', async () => {
    await show({ rows: make(1000) });
    expect(screen.getByRole('grid')).toHaveAttribute('aria-rowcount', '1001');
    expect(screen.getAllByRole('row').length).toBeLessThan(100);
    expect(cell('Row 0').closest('[role=row]')).toHaveAttribute('aria-rowindex', '2');
  });

  it('follows its own viewport when the offset parent is far down the page', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockReturnValue(15196);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const top = this.matches('[role="grid"] > :last-child') ? 15196 : 15151;
      return new DOMRect(0, top, 600, height(this));
    });
    await show({ rows: make(69) });
    const viewport = document.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]');
    if (!viewport) throw new Error('Missing viewport');
    viewport.scrollTop = 45 + 69 * 48 - viewport.clientHeight;
    fireEvent.scroll(viewport);
    await act(settle);
    expect(cell('Row 68')).toBeInTheDocument();
    expect(screen.queryByText('Row 0')).toBeNull();
  });

  it('reveals rows relative to the inside of a scrolled, bordered viewport with leading content', async () => {
    const viewport = document.createElement('div');
    document.body.append(viewport);
    Object.defineProperty(viewport, 'clientTop', { value: 3 });
    viewport.scrollTop = 480;
    const scrollTo = vi.fn();
    viewport.scrollTo = scrollTo as unknown as typeof viewport.scrollTo;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const top = this.matches('[role="grid"] > :last-child') ? 3 + 64 + 45 - viewport.scrollTop : 0;
      return new DOMRect(0, 200 + top, 600, height(this));
    });
    render(<><div style={{ height: 64 }} /><DataTable viewport={viewport} rows={make(69)} columns={columns} /></>, { container: viewport });
    await act(settle);
    fireEvent.pointerDown(cell('Row 10'), { button: 0 });
    expect(scrollTo).not.toHaveBeenCalled();
    fireEvent.pointerDown(cell('Row 8'), { button: 0 });
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 64 + 8 * 48 });
  });

  it.each([false, true])('tracks reordered siblings at a constant scroll height (nested: %s)', async (nested) => {
    const viewport = document.createElement('div');
    document.body.append(viewport);
    const wrapper = nested ? document.createElement('div') : viewport;
    if (nested) viewport.append(wrapper);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const leading = wrapper.firstElementChild?.tagName === 'ASIDE' ? 1200 : 0;
      const top = this.matches('[role="grid"] > :last-child') ? leading + 45 - viewport.scrollTop : 0;
      return new DOMRect(0, top, 600, height(this));
    });
    render(<DataTable viewport={viewport} rows={make(69)} columns={columns} />, { container: wrapper });
    const aside = document.createElement('aside');
    wrapper.append(aside);
    await act(settle);
    viewport.scrollTop = 1200;
    fireEvent.scroll(viewport);
    await act(settle);
    expect(screen.queryByText('Row 0')).toBeNull();
    await act(async () => {
      wrapper.prepend(aside);
      await settle();
    });
    expect(cell('Row 0')).toBeInTheDocument();
    expect(screen.queryByText('Row 30')).toBeNull();
    viewport.remove();
  });

  it('scrolls only for a row that is out of view', async () => {
    const viewport = document.createElement('div');
    document.body.append(viewport);
    const scrollTo = vi.fn();
    viewport.scrollTo = scrollTo as unknown as typeof viewport.scrollTo;
    await show({ rows: make(100), viewport });
    fireEvent.pointerDown(cell('Row 3'), { button: 0 });
    expect(scrollTo).not.toHaveBeenCalled();
    viewport.scrollTop = 200;
    fireEvent.pointerDown(cell('Row 2'), { button: 0 });
    // Row 2 starts at 96, and the sticky header covers 45 above it.
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 51 });
    viewport.remove();
  });

  it('uses the rendered sticky header height to reveal a row above the window', async () => {
    const viewport = document.createElement('div');
    document.body.append(viewport);
    const scrollTo = vi.fn();
    viewport.scrollTo = scrollTo as unknown as typeof viewport.scrollTo;
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return height(this, 56);
    });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const top = this.matches('[role="grid"] > :last-child') ? 56 - viewport.scrollTop : 0;
      return new DOMRect(0, top, 600, height(this, 56));
    });
    render(<DataTable viewport={viewport} rows={make(100)} columns={columns} />, { container: viewport });
    await act(settle);
    viewport.scrollTop = 200;
    fireEvent.pointerDown(cell('Row 2'), { button: 0 });
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 2 * 48 });
  });

  it('applies minimum widths to initial and stored widths and ignores duplicate order entries', async () => {
    await show({
      columns: [{ ...plain[0], width: 100, minWidth: 140 }, { ...plain[1], minWidth: 120 }],
      columnWidths: { id: 90 },
      columnOrder: ['id', 'id', 'name'],
    });
    expect(screen.getAllByRole('columnheader').map(header => header.textContent)).toEqual(['ID', 'Name']);
    expect(cell('Row 0').closest('[role=row]')).toHaveStyle({ gridTemplateColumns: '120px 140px' });
  });

  it('keeps prototype keys and internal names available for data', async () => {
    const ids = ['constructor', 'toString', '__select'];
    await show({
      rows: [{ id: 'header', name: 'News' }],
      columns: ids.map(id => ({ id, header: id, cell: row => row.name + ' ' + id, width: 130 })),
      selectedIds: ['header'], onSelectionChange: vi.fn(),
    });
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
    expect(screen.getAllByRole('columnheader').slice(1).map(header => header.textContent)).toEqual(ids);
    const row = cell('News __select').closest('[role=row]');
    expect(row).toHaveAttribute('aria-selected', 'true');
    expect(row).toHaveStyle({ gridTemplateColumns: '40px 130px 130px 130px' });
  });

  it('resizes a column with Shift and the arrows', async () => {
    const onColumnWidthsChange = vi.fn();
    await show({ onColumnWidthsChange });
    act(() => screen.getByRole('columnheader', { name: 'Name' }).focus());
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
    expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ name: 176 });
    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveFocus();
  });

  it('drops a cancelled resize', async () => {
    const onColumnWidthsChange = vi.fn();
    HTMLElement.prototype.setPointerCapture = vi.fn();
    await show({ onColumnWidthsChange });
    const handle = document.querySelector('.cursor-col-resize');
    if (!handle) throw new Error('no handle');
    fireEvent.pointerDown(handle, { pointerId: 1, clientX: 0 });
    fireEvent.pointerCancel(handle, { pointerId: 1 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 50 });
    expect(onColumnWidthsChange).not.toHaveBeenCalled();
  });

  it('announces a column move with the host’s words', async () => {
    render(
      <UiLabelsProvider labels={{ sortableGrabbed: (label, position, total) => `${label} alındı ${position}/${total}`, dataTable: { table: 'Tablo', selectAll: 'Tümünü seç' } }}>
        <DataTable rows={make(2)} columns={columns} selectedIds={[]} onSelectionChange={() => undefined} />
      </UiLabelsProvider>,
    );
    await act(settle);
    expect(screen.getByRole('grid', { name: 'Tablo' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Tümünü seç' })).toBeInTheDocument();
    act(() => screen.getByRole('columnheader', { name: 'Name' }).focus());
    await userEvent.keyboard(' ');
    await act(settle);
    expect(await screen.findByText('Name alındı 1/2')).toHaveAttribute('aria-live');
  });

  it('keeps move announcements within the data columns and respects pinned positions', async () => {
    const announce = vi.fn((label: string, position: number, total: number) => `${label} ${position}/${total}`);
    render(
      <UiLabelsProvider labels={{ sortableMoved: announce, sortableDropped: announce }}>
        <DataTable rows={make(2)} columns={[...columns, plain[1]]} selectedIds={[]} onSelectionChange={vi.fn()} />
      </UiLabelsProvider>,
    );
    await act(settle);
    act(() => screen.getByRole('columnheader', { name: 'ID' }).focus());
    await userEvent.keyboard(' {Home} ');
    await act(settle);
    expect(screen.getAllByRole('columnheader').slice(1).map(header => header.textContent)).toEqual(['Name', 'ID', 'Action']);
    expect(announce).toHaveBeenCalledWith('ID', 2, 3);
    for (const call of announce.mock.calls) expect(call).toEqual(['ID', 2, 3]);
  });

  it('scrolls both ways by itself, under an opaque pinned column', async () => {
    const { container } = await show();
    expect(container.querySelector('.overflow-x-hidden\\!')).toBeNull();
    expect(cell('Row 0')).toHaveClass('bg-card');
  });
});
