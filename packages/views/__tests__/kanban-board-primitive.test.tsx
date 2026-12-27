import { afterEach, describe, expect, it, vi } from 'bun:test';
import { act, cleanup, render, screen } from '@testing-library/react';
import { settle } from '@ui-sdk/core/testing';
import { createParts } from '@ui-sdk/react/primitive';
import { createKanbanBoardController, kanbanBoard } from '../src/components/views/kanban-board-primitive';

const parts = createParts(kanbanBoard, { root: 'div', column: 'div', item: 'div' });

afterEach(() => {
  cleanup();
});

function Board(props: Partial<React.ComponentProps<typeof parts.Root>>) {
  return (
    <parts.Root defaultValue={{ todo: ['a', 'b'], done: ['c'] }} order={['todo', 'done']} {...props}>
      {({ columns }) =>
        ['todo', 'done'].map((column) => (
          <parts.Column key={column} value={column} data-testid={column}>
            {(columns[column] ?? []).map((key) => (
              <parts.Item key={key} value={key}>
                {key}
              </parts.Item>
            ))}
          </parts.Column>
        ))
      }
    </parts.Root>
  );
}

const cards = (column: string) => [...screen.getByTestId(column).children].map((card) => card.textContent);

describe('kanbanBoard primitive', () => {
  it('reports what moved, from where to where, and shows the new columns', async () => {
    const controller = createKanbanBoardController();
    const onItemMove = vi.fn();
    const onValueChange = vi.fn();
    render(<Board controller={controller} onItemMove={onItemMove} onValueChange={onValueChange} />);
    await act(settle);

    let moved: boolean | undefined;
    act(() => {
      moved = controller.move('a', 'done', 1);
    });
    await act(settle);

    expect(moved).toBe(true);
    expect(onItemMove).toHaveBeenCalledExactlyOnceWith({ key: 'a', from: 'todo', to: 'done', index: 1 });
    expect(onValueChange.mock.lastCall?.[0]).toEqual({ todo: ['b'], done: ['c', 'a'] });
    expect(cards('todo')).toEqual(['b']);
    expect(cards('done')).toEqual(['c', 'a']);
  });

  it('keeps the columns its owner passes when the owner ignores a move', async () => {
    const controller = createKanbanBoardController();
    render(<Board controller={controller} value={{ todo: ['a', 'b'], done: ['c'] }} defaultValue={undefined} />);
    await act(settle);

    act(() => {
      controller.move('a', 'done', 0);
    });
    await act(settle);
    expect(cards('todo')).toEqual(['a', 'b']);
    expect(cards('done')).toEqual(['c']);
  });

  it('rejects a move to or from a column outside the active order', async () => {
    const controller = createKanbanBoardController();
    const onItemMove = vi.fn();
    render(<Board controller={controller} order={['todo']} onItemMove={onItemMove} />);
    await act(settle);
    act(() => {
      expect(controller.move('a', 'done', 0)).toBe(false);
      expect(controller.move('c', 'todo', 0)).toBe(false);
    });
    expect(onItemMove).not.toHaveBeenCalled();
  });

  it('moves nothing while disabled', async () => {
    const controller = createKanbanBoardController();
    const onItemMove = vi.fn();
    render(<Board controller={controller} disabled onItemMove={onItemMove} />);
    await act(settle);

    let moved: boolean | undefined;
    act(() => {
      moved = controller.move('a', 'done', 0);
    });
    await act(settle);
    expect({ moved, called: onItemMove.mock.calls.length, todo: cards('todo') }).toEqual({
      moved: false,
      called: 0,
      todo: ['a', 'b'],
    });
  });
});
