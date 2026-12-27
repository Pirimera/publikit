import { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Circle,
  Hand,
  Italic,
  MousePointer2,
  Pencil,
  Redo2,
  Square,
  Triangle,
  Type,
  Underline,
  Undo2,
} from 'lucide-react';
import { FloatingToolbar, type FloatingToolbarItem, type FloatingToolbarOrientation } from '@publikit/ui';
import { defineDemo } from '../../kit';

const noop = () => undefined;

function useFormatItems(): FloatingToolbarItem[] {
  const [marks, setMarks] = useState<string[]>(['bold']);
  const [align, setAlign] = useState('left');
  const toggle = (mark: string) =>
    setMarks((current) => (current.includes(mark) ? current.filter((item) => item !== mark) : [...current, mark]));
  return [
    { id: 'undo', label: 'Undo', icon: Undo2, onClick: noop },
    { id: 'redo', label: 'Redo', icon: Redo2, onClick: noop, disabled: true },
    { type: 'separator' },
    { id: 'bold', label: 'Bold', icon: Bold, active: marks.includes('bold'), onClick: () => toggle('bold') },
    { id: 'italic', label: 'Italic', icon: Italic, active: marks.includes('italic'), onClick: () => toggle('italic') },
    { id: 'underline', label: 'Underline', icon: Underline, active: marks.includes('underline'), onClick: () => toggle('underline') },
    { type: 'separator', id: 'before-align' },
    { id: 'left', label: 'Align left', icon: AlignLeft, active: align === 'left', onClick: () => setAlign('left') },
    { id: 'center', label: 'Align centre', icon: AlignCenter, active: align === 'center', onClick: () => setAlign('center') },
    { id: 'right', label: 'Align right', icon: AlignRight, active: align === 'right', onClick: () => setAlign('right') },
  ];
}

function useToolItems(): FloatingToolbarItem[] {
  const [tool, setTool] = useState('select');
  const pick = (id: string) => () => setTool(id);
  return [
    { id: 'select', label: 'Select', icon: MousePointer2, active: tool === 'select', onClick: pick('select') },
    { id: 'pan', label: 'Pan', icon: Hand, active: tool === 'pan', onClick: pick('pan') },
    { type: 'separator' },
    {
      type: 'group',
      id: 'shapes',
      label: 'Shapes',
      defaultId: 'rectangle',
      items: [
        { id: 'rectangle', label: 'Rectangle', icon: Square, active: tool === 'rectangle', onClick: pick('rectangle') },
        { id: 'ellipse', label: 'Ellipse', icon: Circle, active: tool === 'ellipse', onClick: pick('ellipse') },
        { id: 'triangle', label: 'Triangle', icon: Triangle, active: tool === 'triangle', onClick: pick('triangle') },
        { id: 'polygon', label: 'Polygon (unavailable)', icon: Triangle, disabled: true },
      ],
    },
    { id: 'text', label: 'Text', icon: Type, active: tool === 'text', onClick: pick('text') },
    { id: 'draw', label: 'Draw', icon: Pencil, active: tool === 'draw', onClick: pick('draw') },
  ];
}

function Horizontal() {
  const items = useFormatItems();
  return <FloatingToolbar items={items} labels={{ toolbar: 'Formatting' }} />;
}

function Vertical() {
  const items = useFormatItems();
  return <FloatingToolbar items={items} orientation="vertical" labels={{ toolbar: 'Formatting (vertical)' }} />;
}

function Groups() {
  const items = useToolItems();
  return (
    <div className="flex items-start gap-10 pt-24">
      <FloatingToolbar items={items} labels={{ toolbar: 'Tools' }} />
      <FloatingToolbar items={items} orientation="vertical" labels={{ toolbar: 'Tools (vertical)' }} />
    </div>
  );
}

function CustomItems() {
  const [zoom, setZoom] = useState(100);
  return (
    <FloatingToolbar
      labels={{ toolbar: 'Canvas' }}
      items={[
        { id: 'undo', label: 'Undo', icon: Undo2, onClick: noop },
        { id: 'redo', label: 'Redo', icon: Redo2, onClick: noop },
        { type: 'separator' },
        {
          type: 'custom',
          id: 'zoom',
          content: (
            <label className="flex items-center gap-2 px-2 text-xs text-muted-foreground">
              Zoom
              <select
                value={zoom}
                onChange={(event) => setZoom(Number(event.target.value))}
                className="h-7 rounded-md border border-input bg-background px-1 text-foreground"
              >
                {[50, 75, 100, 150, 200].map((value) => (
                  <option key={value} value={value}>
                    {value}%
                  </option>
                ))}
              </select>
            </label>
          ),
        },
      ]}
    />
  );
}

function Floating() {
  const items = useToolItems();
  return (
    <div className="relative h-64 rounded-lg border border-dashed border-border bg-surface-1">
      <p className="p-4 text-sm text-muted-foreground">Canvas. A floating toolbar centres itself along the bottom edge.</p>
      <FloatingToolbar items={items} floating labels={{ toolbar: 'Floating tools' }} />
    </div>
  );
}

function Draggable() {
  const items = useToolItems();
  const dockRef = useRef<HTMLDivElement>(null);
  const [orientation, setOrientation] = useState<FloatingToolbarOrientation>('horizontal');
  const [dragging, setDragging] = useState(false);

  return (
    <div className="relative h-80 overflow-hidden rounded-lg border border-dashed border-border bg-surface-1">
      <p className="p-4 ps-20 text-sm text-muted-foreground">
        Drag the grip to move the toolbar; the position is stored under `storageKey`. Release it over the
        dock strip to flip its orientation ({orientation}{dragging ? ', dragging' : ''}).
      </p>
      <div
        ref={dockRef}
        className="absolute inset-y-0 start-0 flex w-14 items-center justify-center border-e border-dashed border-border bg-muted/40 text-[10px] text-muted-foreground"
      >
        Dock
      </div>
      <FloatingToolbar
        items={items}
        floating
        draggable
        storageKey="publikit:example:toolbar:draggable"
        labels={{ toolbar: 'Draggable tools', move: 'Move toolbar' }}
        dragInsets={{ top: 8, right: 8, bottom: 8, left: 8 }}
        onDraggingChange={setDragging}
        onOrientationChange={setOrientation}
        orientationDropZones={[
          {
            orientation: 'toggle',
            intersectsElement: (element) => {
              const dock = dockRef.current?.getBoundingClientRect();
              const rect = element.getBoundingClientRect();
              return Boolean(dock && rect.left < dock.right && rect.right > dock.left);
            },
          },
        ]}
      />
    </div>
  );
}

function CustomClassNames() {
  const items = useToolItems();
  return (
    <FloatingToolbar
      items={items}
      labels={{ toolbar: 'Custom tools' }}
      classNames={{
        root: 'w-fit gap-2 rounded-full bg-muted p-1.5',
        item: 'rounded-full',
        icon: 'h-5 w-5',
        separator: 'bg-primary/40',
        group: 'rounded-full',
        menuItem: 'text-primary',
      }}
    />
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'FloatingToolbar',
  description:
    'A data-driven toolbar: actions, separators, flyout groups and custom content. It can float over a canvas and be dragged.',
  covers: ['FloatingToolbar'],
  stories: [
    { name: 'Horizontal', description: 'Actions with active and disabled states, and separators.', render: Horizontal },
    { name: 'Vertical', render: Vertical },
    {
      name: 'Flyout groups',
      description: 'The face button runs the last picked tool; the marked corner opens the menu of all tools in the group.',
      render: Groups,
    },
    { name: 'Custom items', render: CustomItems },
    { name: 'Floating', render: Floating },
    { name: 'Draggable with an orientation drop zone', render: Draggable },
    { name: 'Custom classNames', render: CustomClassNames },
  ],
});
