import { useState } from 'react';
import { PhoneOff, RefreshCw, X } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  PersistentLayer,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

function CallWindow() {
  const [inCall, setInCall] = useState(false);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Start the call, then open the dialog: the call window stays above it and its button still works.
      </p>
      <div className="flex gap-2">
        <Dialog>
          <DialogTrigger render={<Button variant="outline" />}>Open dialog</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>A modal dialog</DialogTitle>
              <DialogDescription>Everything behind it is inert, except the persistent layer.</DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
        {!inCall && (
          <Button variant="outline" onClick={() => setInCall(true)}>
            Start call
          </Button>
        )}
      </div>
      {inCall && (
        <PersistentLayer
          role="region"
          aria-label="Ongoing call"
          className="fixed bottom-4 end-4 flex items-center gap-3 rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-xl"
        >
          <div>
            <p className="text-sm font-medium">Maya Keller</p>
            <p className="text-xs text-muted-foreground">Call in progress</p>
          </div>
          <Button variant="destructive" size="icon" aria-label="End call" onClick={() => setInCall(false)}>
            <PhoneOff />
          </Button>
        </PersistentLayer>
      )}
    </div>
  );
}

function UpdatePrompt() {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <Button variant="outline" onClick={() => setVisible(true)} disabled={visible}>
        Show update prompt
      </Button>
      {visible && (
        <PersistentLayer
          role="status"
          className="fixed inset-x-0 top-4 mx-auto flex w-fit items-center gap-3 rounded-full border border-border bg-popover py-1.5 pe-1.5 ps-4 text-sm text-popover-foreground shadow-lg"
        >
          A new version is available.
          <Button size="sm">
            <RefreshCw />
            Reload
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Dismiss" onClick={() => setVisible(false)}>
            <X />
          </Button>
        </PersistentLayer>
      )}
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Persistent Layer',
  description:
    'A fixed surface that stays above, and usable over, every popup and modal. It has no look of its own: position and style it with classes.',
  covers: ['PersistentLayer'],
  stories: [
    { name: 'Call window over a dialog', render: CallWindow },
    { name: 'Update prompt', render: UpdatePrompt },
  ],
});
