import type { ReactNode } from 'react';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@publikit/ui';

export interface CollectionsLayoutProps {
  collectionsPanel: ReactNode;
  children: ReactNode;
}

/** Inline-start collections rail + editor area when the host opens Collections. */
export function CollectionsLayout({ collectionsPanel, children }: CollectionsLayoutProps) {
  return (
    <ResizablePanelGroup className="h-full">
      <ResizablePanel defaultSize={20} minSize={15} className="border-e border-border">
        {collectionsPanel}
      </ResizablePanel>
      <ResizableHandle />
      <ResizablePanel defaultSize={80} minSize={30}>
        {children}
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
