import { Node, mergeAttributes } from '@tiptap/core';

export const CALLOUT_TYPES = ['info', 'note', 'success', 'warning', 'error'] as const;
export type CalloutType = (typeof CALLOUT_TYPES)[number];

export function isCalloutType(value: unknown): value is CalloutType {
  return typeof value === 'string' && (CALLOUT_TYPES as readonly string[]).includes(value);
}

/** GitHub alert kinds the Markdown export maps callout types to. */
const MARKDOWN_ALERT: Record<CalloutType, string> = {
  info: 'NOTE',
  note: 'NOTE',
  success: 'TIP',
  warning: 'WARNING',
  error: 'CAUTION',
};

export interface CalloutOptions {
  HTMLAttributes: Record<string, unknown>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    callout: {
      setCallout: (attributes?: { type?: CalloutType }) => ReturnType;
      toggleCallout: (attributes?: { type?: CalloutType }) => ReturnType;
      setCalloutType: (type: CalloutType) => ReturnType;
    };
  }
}

export const Callout = Node.create<CalloutOptions>({
  name: 'callout',

  addOptions() {
    return {
      HTMLAttributes: {},
    };
  },

  content: 'block+',

  group: 'block',

  defining: true,

  addAttributes() {
    return {
      type: {
        default: 'info' satisfies CalloutType,
        parseHTML: (element) => {
          const type = element.getAttribute('data-type');
          return isCalloutType(type) ? type : 'info';
        },
        renderHTML: (attributes) => ({
          'data-type': isCalloutType(attributes.type) ? attributes.type : 'info',
        }),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-callout]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, { 'data-callout': '' }), 0];
  },

  /** A GitHub alert: `> [!WARNING]` followed by the quoted body. */
  renderMarkdown: (node, helpers) => {
    const type = isCalloutType(node.attrs?.type) ? node.attrs.type : 'info';
    const body = helpers.renderChildren(node.content ?? [], '\n\n');
    const quoted = body.split('\n').map((line) => (line.trim() ? `> ${line}` : '>'));
    return [`> [!${MARKDOWN_ALERT[type]}]`, ...quoted].join('\n');
  },

  addCommands() {
    return {
      setCallout:
        (attributes) =>
        ({ commands }) => {
          return commands.wrapIn(this.name, attributes);
        },
      toggleCallout:
        (attributes) =>
        ({ commands }) => {
          return commands.toggleWrap(this.name, attributes);
        },
      setCalloutType:
        (type) =>
        ({ commands }) => {
          return commands.updateAttributes(this.name, { type });
        },
    };
  },
});
