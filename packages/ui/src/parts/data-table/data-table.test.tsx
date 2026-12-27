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
const columns: DataTableProps<Row>['columns'] = [
  { id: 'name', header: 'Name', cell: (row) => row.name, sortable: true, pin: 'start' },
  { id: 'action', header: 'Action', cell: (row) => <button type="button">Delete {row.id}</button> },
];

/** jsdom has no layout: a row is 48px high, and what scrolls shows 400px. */
const height = (element: HTMLElement) => (element.matches('[role=row], [data-index]') ? 48 : 400);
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

  it('sorts from the keyboard instead of picking the column up', async () => {
    const onSortChange = vi.fn();
    await show({ onSortChange });
    screen.getByRole('button', { name: 'Name' }).focus();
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

  it('states the full row count while it renders a window', async () => {
    await show({ rows: make(1000) });
    expect(screen.getByRole('grid')).toHaveAttribute('aria-rowcount', '1001');
    expect(screen.getAllByRole('row').length).toBeLessThan(100);
    expect(cell('Row 0').closest('[role=row]')).toHaveAttribute('aria-rowindex', '2');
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

  it('resizes a column with Shift and the arrows', async () => {
    const onColumnWidthsChange = vi.fn();
    await show({ onColumnWidthsChange });
    screen.getByRole('columnheader', { name: 'Name' }).focus();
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
    screen.getByRole('columnheader', { name: 'Name' }).focus();
    await userEvent.keyboard(' ');
    await act(settle);
    expect(await screen.findByText('Name alındı 1/2')).toHaveAttribute('aria-live');
  });

  it('scrolls both ways by itself, under an opaque pinned column', async () => {
    const { container } = await show();
    expect(container.querySelector('.overflow-x-hidden\\!')).toBeNull();
    expect(cell('Row 0')).toHaveClass('bg-card');
  });
});
