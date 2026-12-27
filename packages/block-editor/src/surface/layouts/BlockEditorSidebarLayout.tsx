import type { ReactNode } from 'react';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@publikit/ui';

export interface BlockEditorSidebarLayoutProps {
  children: ReactNode;
  sidebar: ReactNode;
  /** Main column default size (percent). */
  mainDefaultSize?: number;
  sidebarDefaultSize?: number;
}

/** Optional resizable main + sidebar shell. Host may compose without this. */
export function BlockEditorSidebarLayout({
  children,
  sidebar,
  mainDefaultSize = 70,
  sidebarDefaultSize = 30,
}: BlockEditorSidebarLayoutProps) {
  return (
    <ResizablePanelGroup className="h-full min-h-0 w-full flex-1 overflow-hidden">
      <ResizablePanel defaultSize={mainDefaultSize} minSize={50} className="min-w-0">
        <div className="flex h-full min-h-0 w-full min-w-0 flex-col">{children}</div>
      </ResizablePanel>
      <ResizableHandle />
      <ResizablePanel defaultSize={sidebarDefaultSize} minSize={20} className="min-w-0">
        {sidebar}
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
