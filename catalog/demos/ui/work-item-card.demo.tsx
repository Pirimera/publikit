import { useState, type ReactNode } from 'react';
import { Bug, Calendar, CheckSquare, Lightbulb, MessageSquare, MoreHorizontal, Paperclip } from 'lucide-react';
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  Badge,
  Button,
  Checkbox,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  WorkItemCard,
  WorkItemCardStat,
  type WorkItemCardProps,
} from '@publikit/ui';
import { KanbanBoardView, type KanbanColumn } from '@publikit/views';
import { defineDemo } from '../../kit';
import { Stage } from '../views/controls';

type Priority = 'urgent' | 'high' | 'medium' | 'low';

interface Task {
  id: string;
  key: string;
  title: string;
  kind: 'bug' | 'feature';
  status: string;
  priority: Priority;
  points?: number;
  due?: string;
  overdue?: boolean;
  comments?: number;
  attachments?: number;
  subtasks?: string;
  tags?: string[];
  people: string[];
}

const PRIORITY: Record<Priority, { label: string; dot: string }> = {
  urgent: { label: 'Urgent', dot: 'bg-red-500' },
  high: { label: 'High', dot: 'bg-orange-500' },
  medium: { label: 'Medium', dot: 'bg-amber-400' },
  low: { label: 'Low', dot: 'bg-slate-400' },
};

const TASKS: Task[] = [
  { id: 't1', key: 'TASK-12', title: 'Login fails after the password reset link expires', kind: 'bug', status: 'todo', priority: 'urgent', points: 3, due: 'Yesterday', overdue: true, comments: 4, attachments: 2, subtasks: '1/3', tags: ['auth', 'web'], people: ['Ada Yilmaz', 'Tom Okafor'] },
  { id: 't2', key: 'TASK-14', title: 'Weekly digest email for followed topics', kind: 'feature', status: 'todo', priority: 'medium', points: 5, due: 'In 4 days', comments: 1, people: ['Leila Haddad'] },
  { id: 't3', key: 'TASK-9', title: 'Dark mode for the print preview', kind: 'feature', status: 'doing', priority: 'low', subtasks: '2/2', tags: ['print'], people: ['Marco Bianchi', 'Sara Lind', 'Yusuf Demir', 'Ada Yilmaz', 'Tom Okafor'] },
  { id: 't4', key: 'TASK-21', title: 'Slow board with three hundred cards', kind: 'bug', status: 'doing', priority: 'high', points: 8, comments: 12, people: [] },
  { id: 't5', key: 'TASK-3', title: 'Move the help links into the footer', kind: 'feature', status: 'done', priority: 'low', people: ['Sara Lind'] },
];

const COLUMNS: KanbanColumn[] = [
  { id: 'todo', label: 'To do', color: 'bg-slate-500/20 text-slate-700 dark:text-slate-300' },
  { id: 'doing', label: 'In progress', color: 'bg-sky-500/20 text-sky-800 dark:text-sky-300' },
  { id: 'done', label: 'Done', color: 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300' },
];

function initials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('');
}

function People({ names, compact = false }: { names: string[]; compact?: boolean }) {
  if (names.length === 0) {
    return (
      <span
        role="img"
        aria-label="Unassigned"
        className="flex size-6 items-center justify-center rounded-full border border-dashed border-muted-foreground/40"
      />
    );
  }
  return (
    <AvatarGroup ringClassName={compact ? 'ring-background' : 'ring-card'} overflowClassName="size-6">
      {names.map((name) => (
        <Avatar key={name} className="size-6 text-[10px]">
          <AvatarFallback aria-label={name}>{initials(name)}</AvatarFallback>
        </Avatar>
      ))}
    </AvatarGroup>
  );
}

function QuickActions({ task }: { task: Task }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-7" aria-label={`Actions for ${task.key}`} />}>
        <MoreHorizontal className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem value="edit">Edit</DropdownMenuItem>
        <DropdownMenuItem value="move">Move to…</DropdownMenuItem>
        <DropdownMenuItem value="delete">Delete</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface TaskCardOptions {
  selected?: boolean;
  onSelect?: () => void;
  controlProps?: WorkItemCardProps['controlProps'];
  density?: 'default' | 'compact';
  withActions?: boolean;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

/** What a host builds from its own item: the card is generic, the slots are the host's. */
function TaskCard({ task, ...options }: { task: Task } & TaskCardOptions) {
  const KindIcon = task.kind === 'bug' ? Bug : Lightbulb;
  const priority = PRIORITY[task.priority];
  const compact = options.density === 'compact';
  return (
    <WorkItemCard
      title={task.title}
      titleLabel={`${task.key}: ${task.title}`}
      selected={options.selected}
      onSelect={options.onSelect}
      controlProps={options.controlProps}
      density={options.density}
      select={
        options.onCheckedChange ? (
          <Checkbox
            aria-label={`Select ${task.key}`}
            checked={options.checked}
            onCheckedChange={(checked) => options.onCheckedChange?.(checked === true)}
          />
        ) : undefined
      }
      meta={
        <>
          <KindIcon className={`h-3.5 w-3.5 ${task.kind === 'bug' ? 'text-red-500' : 'text-amber-500'}`} aria-hidden />
          <span>{task.key}</span>
        </>
      }
      indicator={
        <span className="flex items-center gap-1.5">
          {task.points && !compact ? (
            <Badge variant="outline" className="h-5 px-1.5 text-[10px]">
              {task.points} pt
            </Badge>
          ) : null}
          <span role="img" aria-label={`Priority: ${priority.label}`} className={`size-2 rounded-full ${priority.dot}`} />
        </span>
      }
      actions={options.withActions ? <QuickActions task={task} /> : undefined}
      stats={
        task.due || task.comments || task.attachments || task.subtasks ? (
          <>
            {task.due ? (
              <WorkItemCardStat icon={Calendar} label="Due" className={task.overdue ? 'text-destructive' : undefined}>
                {task.due}
              </WorkItemCardStat>
            ) : null}
            {task.subtasks ? (
              <WorkItemCardStat icon={CheckSquare} label="Subtasks">
                {task.subtasks}
              </WorkItemCardStat>
            ) : null}
            {task.attachments ? (
              <WorkItemCardStat icon={Paperclip} label="Attachments">
                {task.attachments}
              </WorkItemCardStat>
            ) : null}
            {task.comments ? (
              <WorkItemCardStat icon={MessageSquare} label="Comments">
                {task.comments}
              </WorkItemCardStat>
            ) : null}
          </>
        ) : undefined
      }
      people={<People names={task.people} compact={compact} />}
    >
      {task.tags?.length ? (
        <div className="flex flex-wrap gap-1">
          {task.tags.map((tag) => (
            <Badge key={tag} variant="status" className="h-5 px-1.5 text-[10px]">
              {tag}
            </Badge>
          ))}
        </div>
      ) : null}
    </WorkItemCard>
  );
}

function Column({ children }: { children: ReactNode }) {
  return <div className="flex w-72 flex-col gap-2 rounded-xl bg-muted/40 p-2">{children}</div>;
}

function Full() {
  const [selected, setSelected] = useState<string | undefined>('t2');
  return (
    <Column>
      {TASKS.slice(0, 4).map((task) => (
        <TaskCard key={task.id} task={task} selected={selected === task.id} onSelect={() => setSelected(task.id)} />
      ))}
    </Column>
  );
}

function Actions() {
  const [selected, setSelected] = useState<string | undefined>();
  return (
    <Column>
      {TASKS.slice(0, 3).map((task) => (
        <TaskCard key={task.id} task={task} withActions selected={selected === task.id} onSelect={() => setSelected(task.id)} />
      ))}
    </Column>
  );
}

function BulkSelect() {
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set(['t1']));
  const toggle = (id: string, on: boolean) =>
    setChecked((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {checked.size} selected
      </p>
      <Column>
        {TASKS.slice(0, 4).map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onSelect={() => undefined}
            checked={checked.has(task.id)}
            onCheckedChange={(on) => toggle(task.id, on)}
          />
        ))}
      </Column>
    </div>
  );
}

function Compact() {
  const [selected, setSelected] = useState<string | undefined>('t3');
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  return (
    <div className="w-[34rem] divide-y rounded-lg border">
      {TASKS.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          density="compact"
          selected={selected === task.id}
          onSelect={() => setSelected(task.id)}
          checked={checked.has(task.id)}
          onCheckedChange={(on) =>
            setChecked((current) => {
              const next = new Set(current);
              if (on) next.add(task.id);
              else next.delete(task.id);
              return next;
            })
          }
        />
      ))}
    </div>
  );
}

function Minimal() {
  return (
    <Column>
      <WorkItemCard title="Only a title, read-only" />
      <WorkItemCard title="A title and a body" onSelect={() => undefined}>
        <p className="text-xs text-muted-foreground">Slots left out take no room: no header, no footer.</p>
      </WorkItemCard>
      <WorkItemCard title="Stats only" stats={<WorkItemCardStat icon={MessageSquare} label="Comments">3</WorkItemCardStat>} />
    </Column>
  );
}

function OnABoard() {
  const [items, setItems] = useState(TASKS);
  const [selected, setSelected] = useState<string | undefined>();
  return (
    <Stage>
      <KanbanBoardView<Task>
        items={items}
        columns={COLUMNS}
        getItemColumnId={(task) => task.status}
        selectedItemId={selected}
        onItemSelect={(task) => setSelected(task.id)}
        onItemMove={(id, toColumnId) =>
          setItems((current) => current.map((task) => (task.id === id ? { ...task, status: toColumnId } : task)))
        }
        renderItem={(task, state) => <TaskCard task={task} {...state} withActions />}
      />
    </Stage>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Work Item Card',
  description:
    'A work-item card for a board column or a card grid, or a row when compact. The host fills the slots (`select`, `meta`, `indicator`, `actions`, body, `stats`, `people`); the card lays them out, draws the selected look and turns the title into its select button. `renderItem` state spreads straight in.',
  covers: ['WorkItemCard', 'WorkItemCardStat'],
  stories: [
    {
      name: 'Full card',
      description: 'Type icon and key, points and priority, tags, `WorkItemCardStat`s (an overdue date in red), assignees in an `AvatarGroup`, an unassigned placeholder. Click a title to select.',
      render: Full,
    },
    {
      name: 'Quick actions',
      description: 'Hover a card, or Tab past its title: the `actions` menu takes the place of the indicator and stays while it is open.',
      render: Actions,
    },
    {
      name: 'Bulk select',
      description: 'A checkbox in `select` sits in the header before the type icon, above the select button: checking it does not select the card.',
      render: BulkSelect,
    },
    {
      name: 'Compact',
      description: '`density="compact"`: one row of select, meta, title, indicator and people, for lists. Body and stats are left out.',
      render: Compact,
    },
    { name: 'Minimal', description: 'Read-only (no `onSelect`), and cards with most slots left out.', render: Minimal },
    {
      name: 'On a board',
      description: '`renderItem={(task, state) => <TaskCard {...state} … />}`: drag, or focus a title and press Shift + an arrow key.',
      height: 560,
      render: OnABoard,
    },
  ],
});
