import { moveAction, type AgentItem, type AgentRequest, type AgentSurface } from '@publikit/ui/agent';
import type { LocaleCode } from 'publikit-catalog';
import { copy, type Scene } from './copy';

export function example(scene: Scene, locale: LocaleCode) {
  const t = copy[locale];
  const items = t.tasks.map((label, i) => ({ id: 't' + i, label }));
  const targets = [
    { id: 'todo', label: t.todo },
    { id: 'done', label: t.done },
  ];
  const initial = items.map((item, i) => ({ ...item, group: i < 2 ? 'todo' : 'done', position: i < 2 ? i : 0 }));
  const list = (value: string) => {
    const rows = items.filter((item) => item.label.toLocaleLowerCase(locale).includes(value.toLocaleLowerCase(locale)));
    return { value, items: rows, total: rows.length, page: 1, hasMore: false };
  };
  function move(rows: typeof initial, id: string, group: string, position: number) {
    const item = rows.find((row) => row.id === id);
    if (!item) return rows;
    return targets.flatMap((target) => {
      const column = rows.filter((row) => row.group === target.id && row.id !== id);
      if (group === target.id) column.splice(position, 0, { ...item, group });
      return column.map((row, index) => ({ ...row, position: index }));
    });
  }
  const requests: Record<Scene, AgentRequest> = {
    filter: { id: 'tasks', action: 'setValue', args: [t.word] },
    board: { id: 'board', action: 'move', args: [t.tasks[0], t.done, 0] },
    locked: { id: 'board', action: 'move', args: [t.tasks[0], t.done, 0] },
    link: { id: 'tasks.link', action: 'navigate' },
    draft: { id: 'profile', action: 'setValue', args: ['Deniz'] },
    denied: { id: 'profile', action: 'submit' },
  };
  function surface(
    element: () => HTMLElement | null,
    model: () => { value: string; rows: typeof initial; page: number },
  ): AgentSurface {
    if (scene === 'link')
      return {
        id: 'tasks.link',
        label: t.pages[1],
        kind: 'link',
        element,
        read: () => ({ value: t.pages[model().page] }),
        actions: {
          navigate: {
            prepare: (_, args) => {
              const link = element();
              if (args.length || !(link instanceof HTMLAnchorElement) || link.getAttribute('href') !== '#tasks')
                return null;
              return { expected: { value: t.pages[1] }, run: () => link.click() };
            },
          },
        },
      };
    if (scene === 'board' || scene === 'locked') {
      const read = (rows: AgentItem[]) => ({ items: rows, targets: scene === 'board' ? targets : [] });
      return {
        id: 'board',
        kind: 'board',
        label: t.board,
        element,
        sdk: 'kanban-board',
        read: () => read(model().rows),
        actions:
          scene === 'locked'
            ? {}
            : {
                move: moveAction(({ item, target, position }) => {
                  const { rows } = model();
                  if (position > rows.filter((row) => row.group === target.id && row.id !== item.id).length)
                    return null;
                  return { expected: read(move(rows, item.id, target.id, position)) };
                }),
              },
      };
    }
    const filter = scene === 'filter';
    const project = (value: string) => (filter ? list(value) : { value });
    return {
      id: filter ? 'tasks' : 'profile',
      label: filter ? t.search : t.name,
      kind: filter ? 'list' : 'textbox',
      sdk: 'input',
      element,
      read: () => project(model().value),
      actions: {
        setValue: {
          prepare: (_, args) => {
            const [value] = args;
            if (args.length !== 1 || typeof value !== 'string' || value.length > 80) return null;
            return { expected: project(value) };
          },
        },
      },
    };
  }
  return { request: requests[scene], surface, list, initial, targets, move };
}
