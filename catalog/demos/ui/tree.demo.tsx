import { useState } from 'react';
import { Check, ChevronRight, File, Folder, FolderOpen, LoaderCircle, Minus, RotateCw } from 'lucide-react';
import {
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemCheckbox,
  TreeItemIndicator,
  TreeItemLabel,
  treeFromPaths,
  type TreeItemData,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

interface Node {
  value: string;
  label: string;
  disabled?: boolean;
  children?: readonly Node[];
}

const FILES: readonly Node[] = [
  {
    value: 'src',
    label: 'src',
    children: [
      {
        value: 'src/components',
        label: 'components',
        children: [
          { value: 'src/components/button.tsx', label: 'button.tsx' },
          { value: 'src/components/dialog.tsx', label: 'dialog.tsx' },
          { value: 'src/components/a-component-with-a-very-long-file-name.stories.tsx', label: 'a-component-with-a-very-long-file-name.stories.tsx' },
        ],
      },
      { value: 'src/index.ts', label: 'index.ts' },
      { value: 'src/styles.css', label: 'styles.css' },
    ],
  },
  {
    value: 'public',
    label: 'public',
    children: [
      { value: 'public/favicon.svg', label: 'favicon.svg' },
      { value: 'public/robots.txt', label: 'robots.txt' },
    ],
  },
  { value: 'package.json', label: 'package.json' },
  { value: 'README.md', label: 'README.md' },
];

const SECTIONS: readonly Node[] = [
  {
    value: 'news',
    label: 'News',
    children: [
      { value: 'politics', label: 'Politics' },
      { value: 'economy', label: 'Economy' },
      { value: 'world', label: 'World' },
    ],
  },
  {
    value: 'life',
    label: 'Life',
    children: [
      { value: 'culture', label: 'Culture' },
      {
        value: 'sports',
        label: 'Sports',
        children: [
          { value: 'football', label: 'Football' },
          { value: 'basketball', label: 'Basketball' },
        ],
      },
    ],
  },
  { value: 'opinion', label: 'Opinion' },
];

const PLANS: readonly Node[] = [
  {
    value: 'plans',
    label: 'Plans',
    children: [
      { value: 'free', label: 'Free' },
      { value: 'team', label: 'Team' },
      { value: 'enterprise', label: 'Enterprise (contact sales)', disabled: true },
    ],
  },
  {
    value: 'addons',
    label: 'Add-ons',
    disabled: true,
    children: [{ value: 'sso', label: 'Single sign-on' }],
  },
];

// `@publikit/ui` exports the Tree parts unstyled, so the rows are styled here.
const TREE_CLASS = 'w-72 rounded-lg border p-1 text-sm outline-none';
const ITEM_CLASS = 'group/item outline-none';
const LABEL_CLASS =
  'group/label flex h-8 cursor-default items-center gap-2 rounded-md pe-2 ps-[calc((var(--tree-level)-1)*1rem+0.5rem)] select-none hover:bg-muted data-[selected]:bg-accent data-[selected]:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [[data-slot=tree-item]:focus-visible>&]:ring-2 [[data-slot=tree-item]:focus-visible>&]:ring-ring';
const INDICATOR_CLASS = 'flex size-4 shrink-0 items-center justify-center opacity-60';
const CHEVRON_CLASS = 'size-4 transition-transform group-data-[expanded]/label:rotate-90 rtl:rotate-180 rtl:group-data-[expanded]/label:rotate-90';
const CHECKBOX_CLASS =
  'group/check flex size-4 shrink-0 items-center justify-center rounded-sm border border-primary data-[checked]:bg-primary data-[checked]:text-primary-foreground data-[indeterminate]:bg-primary data-[indeterminate]:text-primary-foreground';

function Chevron() {
  return (
    <TreeItemIndicator className={INDICATOR_CLASS}>
      <ChevronRight className={CHEVRON_CLASS} aria-hidden="true" />
    </TreeItemIndicator>
  );
}

function Rows({ nodes, icons = false, checkbox = false }: { nodes: readonly Node[]; icons?: boolean; checkbox?: boolean }) {
  return nodes.map((node) => (
    <TreeItem key={node.value} value={node.value} disabled={node.disabled} className={ITEM_CLASS}>
      <TreeItemLabel className={LABEL_CLASS}>
        {node.children ? <Chevron /> : <span className="size-4 shrink-0" aria-hidden="true" />}
        {checkbox ? (
          <TreeItemCheckbox className={CHECKBOX_CLASS}>
            <Check className="hidden size-3.5 group-data-[checked]/check:block" aria-hidden="true" />
            <Minus className="hidden size-3.5 group-data-[indeterminate]/check:block" aria-hidden="true" />
          </TreeItemCheckbox>
        ) : null}
        {icons && node.children ? (
          <>
            <Folder className="size-4 shrink-0 opacity-60 group-data-[expanded]/label:hidden" aria-hidden="true" />
            <FolderOpen className="hidden size-4 shrink-0 opacity-60 group-data-[expanded]/label:block" aria-hidden="true" />
          </>
        ) : null}
        {icons && !node.children ? <File className="size-4 shrink-0 opacity-60" aria-hidden="true" /> : null}
        <span className="truncate">{node.label}</span>
      </TreeItemLabel>
      {node.children ? (
        <TreeGroup>
          <Rows nodes={node.children} icons={icons} checkbox={checkbox} />
        </TreeGroup>
      ) : null}
    </TreeItem>
  ));
}

function FileTree() {
  return (
    <Tree aria-label="Project files" defaultExpanded={['src', 'src/components']} defaultValue="src/index.ts" className={TREE_CLASS}>
      <Rows nodes={FILES} icons />
    </Tree>
  );
}

function Controlled() {
  const [value, setValue] = useState<string | null>('politics');
  const [expanded, setExpanded] = useState<string[]>(['news']);
  return (
    <div className="space-y-3">
      <Tree
        aria-label="Sections"
        value={value}
        onValueChange={setValue}
        expanded={expanded}
        onExpandedChange={setExpanded}
        className={TREE_CLASS}
      >
        <Rows nodes={SECTIONS} />
      </Tree>
      <p className="text-sm text-muted-foreground">Selected: {value ?? 'nothing'}</p>
      <p className="text-sm text-muted-foreground">Expanded: {expanded.length > 0 ? expanded.join(', ') : 'nothing'}</p>
    </div>
  );
}

function MultipleSelection() {
  const [value, setValue] = useState<string[]>(['politics', 'economy']);
  return (
    <div className="space-y-3">
      <Tree<'multiple'>
        aria-label="Sections (multiple)"
        mode="multiple"
        expandOnPress={false}
        value={value}
        onValueChange={setValue}
        defaultExpanded={['news', 'life']}
        className={TREE_CLASS}
      >
        <Rows nodes={SECTIONS} />
      </Tree>
      <p className="text-sm text-muted-foreground">Selected: {value.length > 0 ? value.join(', ') : 'nothing'}</p>
    </div>
  );
}

function Checkboxes() {
  const [checked, setChecked] = useState<string[]>(['politics', 'football']);
  return (
    <div className="space-y-3">
      <Tree<'none'>
        aria-label="Sections to follow"
        mode="none"
        checkable
        checkStrategy="trunk"
        checked={checked}
        onCheckedChange={setChecked}
        defaultExpanded={['news', 'life', 'sports']}
        className={TREE_CLASS}
      >
        <Rows nodes={SECTIONS} checkbox />
      </Tree>
      <p className="text-sm text-muted-foreground">Checked: {checked.length > 0 ? checked.join(', ') : 'nothing'}</p>
    </div>
  );
}

function Disabled() {
  return (
    <div className="flex flex-wrap items-start gap-6">
      <Tree aria-label="Plans" defaultExpanded={['plans']} defaultValue="team" className={TREE_CLASS}>
        <Rows nodes={PLANS} />
      </Tree>
      <Tree aria-label="Sections (disabled)" disabled defaultExpanded={['news']} defaultValue="economy" className={TREE_CLASS}>
        <Rows nodes={SECTIONS} />
      </Tree>
    </div>
  );
}

const DATABASES: readonly Node[] = [
  { value: 'users', label: 'users' },
  { value: 'orders', label: 'orders' },
  { value: 'archive', label: 'archive (fails once)' },
];

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new Error('Aborted'));
    });
  });
}

function LazyChildren() {
  const [loaded, setLoaded] = useState<Record<string, readonly Node[]>>({});
  const [archiveFailed, setArchiveFailed] = useState(false);
  return (
    <Tree<'none'>
      aria-label="Database tables"
      mode="none"
      className={TREE_CLASS}
      loadChildren={async (value, { signal }) => {
        await wait(900, signal);
        if (value === 'archive' && !archiveFailed) {
          setArchiveFailed(true);
          throw new Error('Network error');
        }
        setLoaded((current) => ({
          ...current,
          [value]: [1, 2, 3].map((part) => ({ value: `${value}/${part}`, label: `${value}_part_${part}.json` })),
        }));
      }}
    >
      {DATABASES.map((node) => (
        <TreeItem key={node.value} value={node.value} branch className={ITEM_CLASS}>
          <TreeItemLabel className={LABEL_CLASS}>
            <TreeItemIndicator className={INDICATOR_CLASS}>
              {(state) =>
                state.loading ? (
                  <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                ) : state.failed ? (
                  <RotateCw className="size-4 text-destructive" aria-hidden="true" />
                ) : (
                  <ChevronRight className={CHEVRON_CLASS} aria-hidden="true" />
                )
              }
            </TreeItemIndicator>
            <span className="truncate">{node.label}</span>
          </TreeItemLabel>
          {loaded[node.value] ? (
            <TreeGroup>
              <Rows nodes={loaded[node.value]} />
            </TreeGroup>
          ) : null}
        </TreeItem>
      ))}
    </Tree>
  );
}

function ItemsAsData() {
  return (
    <Tree
      aria-label="Groceries"
      defaultExpanded={['fruit']}
      items={[
        {
          value: 'fruit',
          label: 'Fruit',
          children: [
            { value: 'apple', label: 'Apple' },
            { value: 'banana', label: 'Banana' },
          ],
        },
        { value: 'bread', label: 'Bread' },
      ]}
    />
  );
}

function Actions() {
  const [opened, setOpened] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <Tree<'none'>
        aria-label="Files to open"
        mode="none"
        defaultExpanded={['src']}
        className={TREE_CLASS}
        onAction={(value) => {
          if (!value.includes('.')) {
            return undefined;
          }
          return new Promise<void>((resolve) => {
            setTimeout(() => {
              setOpened(value);
              resolve();
            }, 700);
          });
        }}
      >
        {FILES.map((node) => (
          <ActionRow key={node.value} node={node} />
        ))}
      </Tree>
      <p className="text-sm text-muted-foreground">Opened: {opened ?? 'nothing yet'}</p>
    </div>
  );
}

function ActionRow({ node }: { node: Node }) {
  return (
    <TreeItem value={node.value} className={ITEM_CLASS}>
      <TreeItemLabel className={LABEL_CLASS}>
        {(state) => (
          <>
            {node.children ? <Chevron /> : <span className="size-4 shrink-0" aria-hidden="true" />}
            <span className="truncate">{node.label}</span>
            {state.pending ? (
              <LoaderCircle className="ms-auto size-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : null}
          </>
        )}
      </TreeItemLabel>
      {node.children ? (
        <TreeGroup>
          {node.children.map((child) => (
            <ActionRow key={child.value} node={child} />
          ))}
        </TreeGroup>
      ) : null}
    </TreeItem>
  );
}

const PATHS = ['src/index.ts', 'src/lib/format.ts', 'src/lib/parse.ts', 'tests/', 'package.json'];

function DefaultRows({ items }: { items: readonly TreeItemData[] }) {
  return items.map((item) => (
    <TreeItem key={item.value} value={item.value}>
      <TreeItemLabel>
        {item.children ? <TreeItemIndicator /> : <span className="size-4" aria-hidden="true" />}
        {item.label}
      </TreeItemLabel>
      {item.children ? (
        <TreeGroup>
          <DefaultRows items={item.children} />
        </TreeGroup>
      ) : null}
    </TreeItem>
  ));
}

function DefaultLook() {
  return (
    <Tree aria-label="Project" paths={PATHS} defaultExpanded={['src']} className="max-w-xs">
      <DefaultRows items={treeFromPaths(PATHS)} />
    </Tree>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Tree',
  description:
    'A hierarchy with expandable branches, selection and optional checkboxes. The parts ship without styles; these stories style the rows through `TreeItemLabel`.',
  covers: ['Tree', 'TreeGroup', 'TreeItem', 'TreeItemCheckbox', 'TreeItemIndicator', 'TreeItemLabel'],
  stories: [
    { name: 'Default look', description: 'The parts with no classes of their own, rows built with `treeFromPaths`.', render: DefaultLook },
    { name: 'File tree', description: 'Single selection, with one long file name.', render: FileTree },
    { name: 'Controlled', description: 'Selection and expanded branches are controlled separately.', render: Controlled },
    { name: 'Multiple selection', description: 'Ctrl or ⌘ toggles, Shift extends; pressing a branch does not collapse it.', render: MultipleSelection },
    { name: 'Checkboxes', description: '`checkable` with the `trunk` strategy: a fully checked branch is reported once.', render: Checkboxes },
    { name: 'Disabled', description: 'Disabled items and a disabled tree.', render: Disabled },
    { name: 'Lazy children', description: '`loadChildren` runs when a `branch` item first expands; the third fails once.', render: LazyChildren },
    { name: 'Actions', description: '`onAction` returns a promise, so the row is pending while a file opens.', render: Actions },
    { name: 'Items as data', description: 'With `items` and no children the tree renders bare, unstyled parts.', render: ItemsAsData },
  ],
});
