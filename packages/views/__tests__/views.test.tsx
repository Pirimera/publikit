import { describe, expect, it, vi } from 'bun:test';
import { createAgent } from '@ui-sdk/react/agent';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { StretchedButton, WorkItemCard } from '@publikit/ui';
import { usePullToRefresh } from '@publikit/hooks';
import {
  ActivityView,
  CalendarView,
  CardView,
  InboxList,
  InboxView,
  KanbanBoardView,
  ListView,
  TableView,
  dateGroupId,
} from '../src';

vi.mock('@publikit/hooks', () => ({
  useIntersectionLoadMore: () => ({ sentinelRef: () => undefined }),
  usePullToRefresh: vi.fn(() => ({
    pullDistance: 0,
    isRefreshing: false,
    isPulling: false,
    containerRef: () => undefined,
    pullProgress: 0,
  })),
  useLiveTimestamp: vi.fn(),
  useIsMobile: () => false,
  useMediaQuery: () => false,
}));

const items = [
  { id: 'a', title: 'Alpha', createdAt: new Date().toISOString() },
  { id: 'b', title: 'Beta', createdAt: new Date().toISOString() },
];

describe('CardView', () => {
  it('hands selection to the item and never wraps it in a control', () => {
    const onItemSelect = vi.fn();
    render(
      <CardView
        items={items}
        renderItem={(item, state) => (
          <div>
            <StretchedButton aria-pressed={state.selected} onClick={state.onSelect}>
              {item.title}
            </StretchedButton>
            <button type="button">menu {item.title}</button>
          </div>
        )}
        onItemSelect={onItemSelect}
        selectedItemId="b"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'menu Alpha' }));
    expect(onItemSelect).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Alpha' }));
    expect(onItemSelect).toHaveBeenCalledWith(items[0]);
    expect(screen.getByRole('button', { name: 'Beta' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByRole('button')).toHaveLength(4);
  });

  it('leaves activation to the item when there is no select handler', () => {
    render(<CardView items={items} renderItem={(item) => <div>{item.title}</div>} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows the configured empty message', () => {
    render(
      <CardView
        items={[]}
        renderItem={() => null}
        labels={{ noItems: 'Hiç yok' }}
      />,
    );
    expect(screen.getByText('Hiç yok')).toBeInTheDocument();
  });
});

describe('KanbanBoardView', () => {
  it('accepts public column ids from the agent and leaves the host in charge of the result', async () => {
    const agent = createAgent({ allow: ({ action }) => action === 'move' });
    const move = vi.fn();
    render(<KanbanBoardView items={items} columns={[{ id: 'todo', label: 'To do' }, { id: '3:abc', label: 'Done' }]}
      getItemColumnId={() => 'todo'} getItemLabel={item => item.title} onItemMove={move}
      renderItem={item => <span>{item.title}</span>} />);
    const entry = agent.snapshot().find(item => item.component === 'kanban-board');
    if (!entry) throw new Error('Missing board');
    await act(() => agent.act({ steps: [{ ref: entry.ref, action: 'move', args: ['a', '3:abc', 0] }] }));
    expect(move).toHaveBeenCalledExactlyOnceWith('a', '3:abc', 0);
    expect(agent.snapshot().find(item => item.ref === entry.ref)?.value).toEqual({ todo: ['a', 'b'], '3:abc': [] });
  });

  it('gives the card its select handler and the keyboard move', () => {
    const onItemSelect = vi.fn();
    const onItemMove = vi.fn();
    render(
      <KanbanBoardView
        items={items}
        columns={[
          { id: 'todo', label: 'To do' },
          { id: 'done', label: 'Done' },
        ]}
        getItemColumnId={() => 'todo'}
        renderItem={(item, state) => (
          <div>
            <StretchedButton aria-pressed={state.selected} onClick={state.onSelect} {...state.controlProps}>
              {item.title}
            </StretchedButton>
            <button type="button">menu {item.title}</button>
          </div>
        )}
        onItemSelect={onItemSelect}
        onItemMove={onItemMove}
        selectedItemId="b"
      />,
    );
    const alpha = screen.getByRole('button', { name: 'Alpha' });
    expect(screen.getByRole('button', { name: 'Beta' })).toHaveAttribute('aria-pressed', 'true');
    expect(alpha).toHaveAttribute('aria-pressed', 'false');
    expect(alpha).toHaveAttribute('aria-keyshortcuts');

    fireEvent.click(screen.getByRole('button', { name: 'menu Alpha' }));
    fireEvent.keyDown(screen.getByRole('button', { name: 'menu Alpha' }), { key: 'ArrowRight', shiftKey: true });
    expect(onItemSelect).not.toHaveBeenCalled();
    expect(onItemMove).not.toHaveBeenCalled();

    fireEvent.click(alpha);
    expect(onItemSelect).toHaveBeenCalledWith(items[0]);
    fireEvent.keyDown(alpha, { key: 'ArrowRight' });
    expect(onItemMove).not.toHaveBeenCalled();
    fireEvent.keyDown(alpha, { key: 'ArrowRight', shiftKey: true });
    expect(onItemMove).toHaveBeenCalledWith('a', 'done', 0);
  });

  it('moves focus between cards with bare arrows and Home / End, in reading direction', () => {
    const board = [
      { id: 'a', title: 'Alpha', column: 'todo' },
      { id: 'b', title: 'Beta', column: 'todo' },
      { id: 'c', title: 'Gamma', column: 'todo' },
      { id: 'd', title: 'Delta', column: 'done' },
    ];
    const onItemMove = vi.fn();
    const { rerender } = render(
      <KanbanBoardView
        items={board}
        columns={[
          { id: 'todo', label: 'To do' },
          { id: 'empty', label: 'Empty' },
          { id: 'done', label: 'Done' },
        ]}
        getItemColumnId={(item) => item.column}
        renderItem={(item, state) => (
          <StretchedButton aria-pressed={state.selected} onClick={state.onSelect} {...state.controlProps}>
            {item.title}
          </StretchedButton>
        )}
        onItemSelect={() => undefined}
        onItemMove={onItemMove}
      />,
    );
    const button = (name: string) => screen.getByRole('button', { name });
    button('Alpha').focus();
    fireEvent.keyDown(button('Alpha'), { key: 'ArrowDown' });
    expect(button('Beta')).toHaveFocus();
    fireEvent.keyDown(button('Beta'), { key: 'End' });
    expect(button('Gamma')).toHaveFocus();
    fireEvent.keyDown(button('Gamma'), { key: 'Home' });
    expect(button('Alpha')).toHaveFocus();
    // The empty column is skipped; the row is clamped to the shorter column.
    fireEvent.keyDown(button('Alpha'), { key: 'ArrowDown' });
    fireEvent.keyDown(button('Beta'), { key: 'ArrowRight' });
    expect(button('Delta')).toHaveFocus();
    fireEvent.keyDown(button('Delta'), { key: 'ArrowLeft' });
    expect(button('Alpha')).toHaveFocus();
    expect(onItemMove).not.toHaveBeenCalled();

    // Right-to-left: the board's columns run the other way, so ArrowLeft goes to the next column.
    rerender(
      <div dir="rtl">
        <KanbanBoardView
          items={board}
          columns={[
            { id: 'todo', label: 'To do' },
            { id: 'done', label: 'Done' },
          ]}
          getItemColumnId={(item) => item.column}
          renderItem={(item, state) => (
            <StretchedButton aria-pressed={state.selected} onClick={state.onSelect} {...state.controlProps}>
              {item.title}
            </StretchedButton>
          )}
          onItemSelect={() => undefined}
        />
      </div>,
    );
    button('Alpha').focus();
    fireEvent.keyDown(button('Alpha'), { key: 'ArrowLeft' });
    expect(button('Delta')).toHaveFocus();
  });

  it('mirrors Shift+Arrow column moves in RTL', () => {
    const onItemMove = vi.fn();
    render(
      <div dir="rtl">
        <KanbanBoardView
          items={items}
          columns={[
            { id: 'todo', label: 'To do' },
            { id: 'done', label: 'Done' },
          ]}
          getItemColumnId={() => 'todo'}
          renderItem={(item, state) => (
            <StretchedButton onClick={state.onSelect} {...state.controlProps}>
              {item.title}
            </StretchedButton>
          )}
          onItemMove={onItemMove}
        />
      </div>,
    );
    const alpha = screen.getByRole('button', { name: 'Alpha' });
    fireEvent.keyDown(alpha, { key: 'ArrowRight', shiftKey: true });
    expect(onItemMove).not.toHaveBeenCalled();
    fireEvent.keyDown(alpha, { key: 'ArrowLeft', shiftKey: true });
    expect(onItemMove).toHaveBeenCalledWith('a', 'done', 0);
  });

  it('activates the host title card', () => {
    const onItemSelect = vi.fn();
    render(
      <KanbanBoardView
        items={items}
        renderItem={(item, state) => <WorkItemCard {...state} title={item.title} />}
        selectedItemId="b"
        onItemSelect={onItemSelect}
        columns={[{ id: 'todo', label: 'To do' }]}
        getItemColumnId={() => 'todo'}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Alpha' }));
    expect(onItemSelect).toHaveBeenCalledWith(items[0]);
    expect(screen.getByRole('button', { name: 'Beta' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('paints the selection on the host title card', () => {
    render(
      <KanbanBoardView
        items={items}
        renderItem={(item, state) => <WorkItemCard {...state} title={item.title} />}
        selectedItemId="b"
        columns={[{ id: 'todo', label: 'To do' }]}
        getItemColumnId={() => 'todo'}
      />,
    );
    expect(screen.getByText('Beta').parentElement).toHaveClass('border-primary');
    expect(screen.getByText('Alpha').parentElement).not.toHaveClass('border-primary');
  });

  it('leaves out items whose column is not on the board', () => {
    render(
      <KanbanBoardView
        items={items}
        columns={[{ id: 'todo', label: 'To do' }]}
        getItemColumnId={(item) => (item.id === 'a' ? 'todo' : 'archived')}
        renderItem={(item) => <span>{item.title}</span>}
      />,
    );
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.queryByText('Beta')).not.toBeInTheDocument();
  });

  it("tints a column's cards with the host's surface class", () => {
    render(
      <KanbanBoardView
        items={items}
        columns={[{ id: 'todo', label: 'To do', color: 'bg-blue-500/20', surfaceClassName: 'bg-blue-500/5' }]}
        getItemColumnId={() => 'todo'}
        renderItem={(item) => <span>{item.title}</span>}
      />,
    );
    expect(screen.getByText('To do')).toHaveClass('bg-blue-500/20');
    expect(screen.getByText('Alpha').closest('.bg-blue-500\\/5')).not.toBeNull();
  });

  it('passes the target column and index on keyboard moves', () => {
    const onItemMove = vi.fn();
    render(
      <KanbanBoardView
        items={items}
        renderItem={(item, state) => <WorkItemCard {...state} title={item.title} />}
        onItemSelect={() => undefined}
        columns={[{ id: 'todo', label: 'To do' }]}
        getItemColumnId={() => 'todo'}
        onItemMove={onItemMove}
      />,
    );
    fireEvent.keyDown(screen.getByRole('button', { name: 'Alpha' }), { key: 'ArrowDown', shiftKey: true });
    expect(onItemMove).toHaveBeenCalledWith('a', 'todo', 1);
  });
});

describe('CalendarView', () => {
  it('lists days in calendar order', () => {
    render(
      <CalendarView
        items={[
          { id: 'late', title: 'Late', createdAt: '2026-03-20T10:00:00Z' },
          { id: 'early', title: 'Early', createdAt: '2026-03-02T10:00:00Z' },
        ]}
        getDate={(item) => new Date(item.createdAt)}
        renderItem={(item) => <span>{item.title}</span>}
      />,
    );
    const late = screen.getByText('Late');
    const early = screen.getByText('Early');
    expect(early.compareDocumentPosition(late) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe('ActivityView', () => {
  it('hands selection to the item and marks the selection', () => {
    const onItemSelect = vi.fn();
    render(
      <ActivityView
        items={items}
        showTimestamp={false}
        renderItem={(item, state) => (
          <StretchedButton aria-pressed={state.selected} onClick={state.onSelect}>
            {item.title}
          </StretchedButton>
        )}
        onItemSelect={onItemSelect}
        selectedItemId="b"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Alpha' }));
    expect(onItemSelect).toHaveBeenCalledWith(items[0]);
    expect(screen.getByRole('button', { name: 'Beta' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByRole('button')).toHaveLength(2);
    expect(document.querySelectorAll('[data-slot="activity-view-item"][data-selected]')).toHaveLength(1);
    expect(document.querySelectorAll('[data-slot="activity-dot"]')).toHaveLength(2);
  });

  it('leaves activation to the item when there is no select handler', () => {
    render(
      <ActivityView
        items={items}
        timeline={false}
        renderItem={(item) => <span>{item.title}</span>}
      />,
    );
    expect(screen.queryByRole('button')).toBeNull();
    expect(document.querySelector('[data-slot="activity-marker"]')).toBeNull();
  });

  it('renders a host marker instead of the timeline dot', () => {
    render(
      <ActivityView
        items={items}
        renderItem={(item) => <span>{item.title}</span>}
        renderMarker={() => <span>MK</span>}
      />,
    );
    expect(screen.getAllByText('MK')).toHaveLength(2);
    expect(document.querySelector('[data-slot="activity-dot"]')).toBeNull();
  });

  it('shows the configured empty message', () => {
    render(
      <ActivityView
        items={[]}
        renderItem={() => null}
        labels={{ noActivity: 'Hiç yok' }}
      />,
    );
    expect(screen.getByText('Hiç yok')).toBeInTheDocument();
  });

  it('wires pull-to-refresh from onRefresh', () => {
    const onRefresh = vi.fn();
    render(
      <ActivityView
        items={items}
        renderItem={(item) => <span>{item.title}</span>}
        onRefresh={onRefresh}
        showTimestamp={false}
      />,
    );
    expect(usePullToRefresh).toHaveBeenCalledWith(
      expect.objectContaining({ onRefresh, disabled: false }),
    );
  });
});

describe('InboxView', () => {
  it('labels groups through its labels prop', () => {
    render(
      <InboxView
        getItemLabel={(item) => item.title}
        items={items}
        renderItem={(item) => <span>{item.title}</span>}
        renderPreview={() => null}
        groupBy={(item) => dateGroupId(new Date(item.createdAt))}
        labels={{ group: (key) => `group:${key}` }}
      />,
    );
    expect(screen.getByText('group:today')).toBeInTheDocument();
  });

  it('renders only the host row and the host preview', () => {
    const onItemSelect = vi.fn();
    render(
      <InboxView
        getItemLabel={(item) => item.title}
        items={items}
        renderItem={(item) => <span>row {item.title}</span>}
        renderPreview={(item) => <span>preview {item.title}</span>}
        onItemSelect={onItemSelect}
        selectedItemId="b"
      />,
    );
    expect(screen.getByText('row Alpha')).toBeInTheDocument();
    expect(screen.getByText('row Beta')).toBeInTheDocument();
    expect(screen.getByText('preview Beta')).toBeInTheDocument();
    expect(screen.queryByText('preview Alpha')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Alpha' }));
    expect(onItemSelect).toHaveBeenCalledWith(items[0]);
  });
});

describe('InboxView slots', () => {
  it('keeps local preview state for updates to the same record and resets it on a different record', () => {
    const inbox = (id: string) => (
      <InboxView items={items} selectedItemId={id} getItemLabel={item => item.title}
        renderItem={item => item.title}
        renderPreview={item => <input aria-label="Note" defaultValue={item.title} />} />
    );
    const { rerender } = render(inbox('a'));
    fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'Draft for Alpha' } });
    rerender(inbox('a'));
    expect(screen.getByLabelText('Note')).toHaveValue('Draft for Alpha');
    rerender(inbox('b'));
    expect(screen.getByLabelText('Note')).toHaveValue('Beta');
  });

  it('renders the host row and preview independently', () => {
    render(
      <InboxView items={items} selectedItemId="a" getItemLabel={item => item.title}
        renderItem={item => <span>row {item.title}</span>}
        renderPreview={item => <span>preview {item.title}</span>} />,
    );
    expect(screen.getByText('row Alpha')).toBeInTheDocument();
    expect(screen.getByText('preview Alpha')).toBeInTheDocument();
  });
});

describe('InboxList', () => {
  const rows = [...items, { ...items[1], id: 'c', title: 'Gamma' }];
  const props = {
    items: rows,
    getItemLabel: (item: { title: string }) => item.title,
    renderItem: (item: { title: string }) => <span>{item.title}</span>,
  };
  it('keeps preview, bulk selection and actions independent', () => {
    const select = vi.fn();
    const open = vi.fn();
    const action = vi.fn();
    const { container } = render(<InboxList {...props} selectedItemId="b" onItemSelect={open}
      selection={{ selectedIds: ['a', 'c'], onSelectionChange: select }}
      renderActions={(item) => <button type="button" onClick={action}>Pin {item.title}</button>} />);
    const preview = screen.getByRole('button', { name: 'Beta' });
    expect(preview).toHaveAttribute('aria-current', 'true');
    expect(container.querySelector('button button')).toBeNull();
    const pin = screen.getByText('Pin Alpha');
    // ItemActions reveals its toolbar on hover of this row only.
    expect(pin.closest('.group')?.closest('[data-view-item]')).toHaveAttribute('data-view-item', 'a');
    fireEvent.click(pin);
    expect(action).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
    fireEvent.click(preview);
    expect(open).toHaveBeenCalledExactlyOnceWith(rows[1]);
    expect(select).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Alpha' }));
    expect(select).toHaveBeenCalledWith(['c']);
    expect(open).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(preview, { key: 'ArrowUp' });
    expect(screen.getByRole('button', { name: 'Alpha' })).toHaveFocus();
  });

  it('limits agent selection to listed ids and never opens a preview', async () => {
    const agent = createAgent({ allow: ({ action }) => action === 'toggle' });
    const select = vi.fn();
    const open = vi.fn();
    render(<InboxList {...props} onItemSelect={open} selection={{ selectedIds: [], onSelectionChange: select }} />);
    const entry = agent.snapshot().find(item => item.component === 'view-selection');
    if (!entry) throw new Error('Missing view selection');
    const toggle = (id: string) => act(() => agent.act({ steps: [{ ref: entry.ref, action: 'toggle', args: [id] }] }));
    await toggle('unknown');
    expect(select).not.toHaveBeenCalled();
    await toggle('b');
    expect(select).toHaveBeenCalledExactlyOnceWith(['b']);
    expect(open).not.toHaveBeenCalled();
  });

  it('uses the opened row as a Shift anchor and keeps Ctrl clicks out of the preview', () => {
    const open = vi.fn();
    const select = vi.fn();
    render(<InboxList {...props} onItemSelect={open} selection={{ selectedIds: [], onSelectionChange: select }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Beta' }));
    expect(select).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Gamma' }), { shiftKey: true });
    expect(select).toHaveBeenLastCalledWith(['b', 'c']);
    fireEvent.click(screen.getByRole('button', { name: 'Alpha' }), { ctrlKey: true });
    expect(select).toHaveBeenLastCalledWith(['a']);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('supports checkbox navigation without an open handler', () => {
    const select = vi.fn();
    render(<InboxList {...props} selection={{ selectedIds: [], onSelectionChange: select }} />);
    const first = screen.getByRole('checkbox', { name: 'Alpha' });
    fireEvent.click(first);
    expect(select).toHaveBeenCalledWith(['a']);
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(screen.getByRole('checkbox', { name: 'Beta' })).toHaveFocus();
  });

  it('renders static rows with application styling without activation controls', () => {
    const { container } = render(<InboxList {...props}
      getItemTone={() => ({ accent: 'border-red-600', background: 'bg-red-500/10' })} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(container.querySelector('.border-red-600')).toBeInTheDocument();
    expect(screen.getByText('Beta').closest('[class*="bg-red-500"]')).toBeInTheDocument();
  });

  it('allows selecting a host title card without opening a detail', () => {
    const select = vi.fn();
    render(<ListView items={items} renderItem={(item, state) => <WorkItemCard {...state} title={item.title} />}
      selection={{ selectedIds: ['a'], onSelectionChange: select }} />);
    const first = screen.getByRole('button', { name: 'Alpha' });
    expect(first).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(first);
    expect(select).toHaveBeenCalledWith([]);
  });
});

describe('ListView', () => {
  it('hands selection to the item', () => {
    const onItemSelect = vi.fn();
    render(
      <ListView
        items={items}
        onItemSelect={onItemSelect}
        renderItem={(item, state) => (
          <button type="button" onClick={state.onSelect}>{item.title}</button>
        )}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Alpha' }));
    expect(onItemSelect).toHaveBeenCalledWith(items[0]);
  });
});

describe('TableView', () => {
  const columns = [
    { key: 'title', label: 'Title', sortable: true },
    { key: 'id', label: 'Id' },
  ];

  it('marks the sorted column with aria-sort', () => {
    render(
      <TableView items={items} columns={columns} sort={[{ field: 'title', direction: 'desc' }]} onSortChange={() => undefined} />,
    );
    expect(screen.getByRole('columnheader', { name: /Title/ })).toHaveAttribute('aria-sort', 'descending');
    expect(screen.getByRole('columnheader', { name: 'Id' })).not.toHaveAttribute('aria-sort');
  });

  it('selects a row from the keyboard and marks the selected one', () => {
    const onItemSelect = vi.fn();
    render(<TableView items={items} columns={columns} selectedItemId="a" onItemSelect={onItemSelect} />);
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[0]).toHaveAttribute('aria-current', 'true');
    expect(rows[0]).toHaveAttribute('data-selected');
    const cells = screen.getAllByRole('gridcell');
    fireEvent.keyDown(cells[cells.length - 1], { key: 'Enter' });
    expect(onItemSelect).toHaveBeenCalledWith(items[1]);
  });

  it('keeps the grid focusable when nothing opens a row', () => {
    render(<TableView items={items} columns={columns} />);
    expect(screen.getAllByRole('row')[1]).not.toHaveAttribute('aria-current');
    expect(screen.getAllByRole('gridcell').length).toBeGreaterThan(0);
  });
});
