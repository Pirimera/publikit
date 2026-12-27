import { useState } from 'react';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup, ScrollArea } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Pane({ children }: { children: string }) {
  return <div className="flex h-full items-center justify-center p-4 text-sm text-muted-foreground">{children}</div>;
}

function Horizontal() {
  return (
    <div className="h-48 max-w-2xl rounded-lg border">
      <ResizablePanelGroup>
        <ResizablePanel defaultSize={35} minSize={20}>
          <Pane>List</Pane>
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel defaultSize={65} minSize={30}>
          <Pane>Detail</Pane>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}

function WithHandle() {
  return (
    <div className="h-48 max-w-2xl rounded-lg border">
      <ResizablePanelGroup>
        <ResizablePanel defaultSize={50}>
          <Pane>Editor</Pane>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={50}>
          <Pane>Preview</Pane>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}

function Vertical() {
  return (
    <div className="h-72 max-w-md rounded-lg border">
      <ResizablePanelGroup orientation="vertical">
        <ResizablePanel defaultSize={60} minSize={20}>
          <Pane>Canvas</Pane>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={40} minSize={20}>
          <Pane>Timeline</Pane>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}

function Nested() {
  return (
    <div className="h-72 max-w-2xl rounded-lg border">
      <ResizablePanelGroup>
        <ResizablePanel defaultSize={25} minSize={15}>
          <Pane>Folders</Pane>
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel defaultSize={75}>
          <ResizablePanelGroup orientation="vertical">
            <ResizablePanel defaultSize={65} minSize={20}>
              <Pane>Messages</Pane>
            </ResizablePanel>
            <ResizableHandle />
            <ResizablePanel defaultSize={35} minSize={20}>
              <Pane>Reply</Pane>
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}

function Collapsible() {
  return (
    <div className="h-48 max-w-2xl rounded-lg border">
      <ResizablePanelGroup>
        <ResizablePanel defaultSize={30} minSize={20} maxSize={45} collapsible collapsedSize={0}>
          <Pane>Sidebar</Pane>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={70}>
          <Pane>Drag the handle far left, or double-click it, to collapse the sidebar</Pane>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}

function Controlled() {
  const [layout, setLayout] = useState<number[]>([30, 40, 30]);
  return (
    <div className="max-w-2xl space-y-3">
      <div className="h-40 rounded-lg border">
        <ResizablePanelGroup layout={layout} onLayoutChange={setLayout}>
          <ResizablePanel minSize={10}>
            <Pane>Backlog</Pane>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel minSize={10}>
            <Pane>In progress</Pane>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel minSize={10}>
            <Pane>Done</Pane>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
      <p className="text-sm text-muted-foreground tabular-nums">
        Layout: {layout.map((size) => `${Math.round(size)}%`).join(' · ')}
      </p>
    </div>
  );
}

function Disabled() {
  return (
    <div className="h-32 max-w-2xl rounded-lg border">
      <ResizablePanelGroup disabled>
        <ResizablePanel defaultSize={40}>
          <Pane>Locked</Pane>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={60}>
          <Pane>Locked</Pane>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}

const MESSAGES = Array.from({ length: 18 }, (_, index) => ({
  id: index,
  from: ['Elena Park', 'Jonas Weber', 'Maya Okafor'][index % 3],
  subject: ['Front page for Friday', 'Photo rights for the archive', 'Newsletter template'][index % 3],
}));

function MailLayout() {
  const [selected, setSelected] = useState(0);
  const message = MESSAGES[selected];
  return (
    <div className="h-80 max-w-3xl rounded-lg border">
      <ResizablePanelGroup autoSaveId="publikit-example-resizable-mail">
        <ResizablePanel id="mail-list" defaultSize={40} minSize={25}>
          <ScrollArea className="h-full">
            <ul className="p-2">
              {MESSAGES.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-current={item.id === selected}
                    onClick={() => setSelected(item.id)}
                    className="w-full rounded-md px-3 py-2 text-start text-sm hover:bg-muted aria-[current=true]:bg-muted"
                  >
                    <span className="block font-medium">{item.from}</span>
                    <span className="block truncate text-muted-foreground">{item.subject}</span>
                  </button>
                </li>
              ))}
            </ul>
          </ScrollArea>
        </ResizablePanel>
        <ResizableHandle aria-label="Resize message list" />
        <ResizablePanel id="mail-detail" defaultSize={60} minSize={30}>
          <div className="space-y-2 p-4">
            <h4 className="text-sm font-medium">{message.subject}</h4>
            <p className="text-sm text-muted-foreground">From {message.from}</p>
            <p className="text-sm">Can you take a look before the afternoon meeting? The draft is in the shared folder.</p>
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Resizable',
  description: 'Panels separated by draggable handles. Sizes are percentages; arrow keys move a focused handle.',
  covers: ['ResizablePanelGroup', 'ResizablePanel', 'ResizableHandle'],
  stories: [
    { name: 'Horizontal', render: Horizontal },
    { name: 'With handle', description: '`withHandle` shows a grip on the divider.', render: WithHandle },
    { name: 'Vertical', render: Vertical },
    { name: 'Nested', render: Nested },
    { name: 'Collapsible panel', render: Collapsible },
    { name: 'Controlled', description: 'Three panels with `layout` and `onLayoutChange`.', render: Controlled },
    { name: 'Disabled', render: Disabled },
    {
      name: 'Mail layout',
      description: 'The list scrolls through `ScrollArea`; `autoSaveId` restores the split on the next visit.',
      render: MailLayout,
    },
  ],
});
