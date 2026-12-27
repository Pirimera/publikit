import { Extension, InputRule } from '@tiptap/core';

/**
 * Markdown task-list shortcuts StarterKit does not provide.
 * `[] ` / `[x] ` / `[X] ` → task list (checked when x/X).
 */
export const TaskListInputRules = Extension.create({
  name: 'taskListInputRules',

  addInputRules() {
    return [
      new InputRule({
        find: /^\s*\[\]\s$/,
        handler: ({ range, chain }) => {
          chain().deleteRange(range).toggleTaskList().run();
        },
      }),
      new InputRule({
        find: /^\s*\[[xX]\]\s$/,
        handler: ({ range, chain }) => {
          chain()
            .deleteRange(range)
            .toggleTaskList()
            .updateAttributes('taskItem', { checked: true })
            .run();
        },
      }),
    ];
  },
});
