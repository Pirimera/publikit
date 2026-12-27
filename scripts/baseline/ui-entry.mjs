// This fixture intentionally contains no Tailwind classes. A consumer must not fill in missing package CSS.
export const uiEntry = `
  import React from 'react';
  import { createRoot } from 'react-dom/client';
  import { Plus } from 'lucide-react';
  import { useLatestRef } from '@publikit/hooks';
  import { ScrollArea, Button, Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription } from '@publikit/ui';
  function CheckHook(){ return <span id="hook">{useLatestRef('ready').current}</span>; }
  const root = document.querySelector('#root');
  if (!root) throw Error('Missing root');
  createRoot(root).render(<>
    <Button size="compact" id="compact"><Plus/>Compact</Button>
    <CheckHook/>
    <ScrollArea style={{height:60}}><div style={{height:160}}>Content</div></ScrollArea>
    <Dialog>
      <DialogTrigger>Open</DialogTrigger>
      <DialogContent id="panel"><DialogTitle>Sample</DialogTitle><DialogDescription>Details</DialogDescription></DialogContent>
    </Dialog>
  </>);
`;
