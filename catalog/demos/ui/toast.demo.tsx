import { Button } from '@publikit/ui';
import { Toaster, toast, type ToastCustomData } from '@publikit/ui/toast';
import { defineDemo, placeholderImage } from '../../kit';

function Types() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => toast('Draft saved')}>
        Default
      </Button>
      <Button variant="outline" onClick={() => toast.success('Article published')}>
        Success
      </Button>
      <Button variant="outline" onClick={() => toast.info('A new version is available')}>
        Info
      </Button>
      <Button variant="outline" onClick={() => toast.warning('Storage is almost full')}>
        Warning
      </Button>
      <Button variant="outline" onClick={() => toast.error('Could not save changes')}>
        Error
      </Button>
      <Button variant="outline" onClick={() => toast.loading('Uploading 3 files…', { id: 'demo-upload' })}>
        Loading
      </Button>
      <Button variant="ghost" onClick={() => toast.dismiss('demo-upload')}>
        Dismiss loading
      </Button>
      <Button variant="ghost" onClick={() => toast.dismiss()}>
        Dismiss all
      </Button>
      <Toaster />
    </div>
  );
}

function Content() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        onClick={() => toast.success('Invitation sent', { description: 'Elena Park will get an email with a link to join.' })}
      >
        With description
      </Button>
      <Button
        variant="outline"
        onClick={() => toast({ title: 'Options object', description: 'The first argument can be the options.', type: 'info' })}
      >
        Options object
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.warning('The scheduled publication of “Quarterly results and outlook for the coming year” was moved', {
            description:
              'Another article is already scheduled for 09:00 on the front page, so this one was moved to 09:30. You can change the order from the schedule.',
          })
        }
      >
        Long text
      </Button>
      <Button
        variant="outline"
        onClick={() => {
          toast('First notification');
          toast.info('Second notification');
          toast.success('Third notification', { description: 'Hover the stack to expand it.' });
        }}
      >
        Stack of three
      </Button>
      <Toaster />
    </div>
  );
}

function Actions() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        onClick={() =>
          toast('Task moved to trash', {
            action: { label: 'Undo', onAction: () => toast.success('Task restored') },
          })
        }
      >
        Action
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.error('Connection lost', {
            description: 'Reconnecting takes a moment.',
            action: {
              label: 'Reconnect',
              onAction: () => new Promise((resolve) => setTimeout(resolve, 1500)),
            },
          })
        }
      >
        Async action
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.info('Export is ready', {
            action: { label: 'Download', href: '#export', dismiss: false },
          })
        }
      >
        Link action, stays open
      </Button>
      <Toaster />
    </div>
  );
}

function Options() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => toast('Closes after one second', { duration: 1000 })}>
        Short duration
      </Button>
      <Button
        variant="outline"
        onClick={() => toast.warning('Stays until dismissed', { id: 'demo-sticky', duration: Number.POSITIVE_INFINITY })}
      >
        Infinite duration
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.info('Maintenance at 22:00', {
            id: 'demo-locked',
            description: 'No close button; it leaves on its own.',
            dismissible: false,
            duration: 4000,
          })
        }
      >
        Not dismissible
      </Button>
      <Button variant="outline" onClick={() => toast.error('Payment failed', { priority: 'assertive' })}>
        Assertive priority
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast('Close me', {
            duration: Number.POSITIVE_INFINITY,
            onDismiss: ({ reason }) => {
              toast.info(`Dismissed: ${reason}`);
            },
          })
        }
      >
        onDismiss
      </Button>
      <Button
        variant="outline"
        onClick={() => toast.success('Same id: updated in place', { id: 'demo-same-id', description: new Date().toLocaleTimeString('en') })}
      >
        Same id
      </Button>
      <Toaster />
    </div>
  );
}

function fakeRequest(succeed: boolean): Promise<{ count: number }> {
  return new Promise((resolve, reject) => {
    setTimeout(() => (succeed ? resolve({ count: 24 }) : reject(new Error('Server unavailable'))), 1800);
  });
}

function PromiseAndUpdate() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        onClick={() =>
          toast.promise(fakeRequest(true), {
            loading: 'Importing contacts…',
            success: (result) => ({ title: 'Import finished', description: `${result.count} contacts added.` }),
            error: 'Import failed',
          })
        }
      >
        Promise, resolves
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.promise(() => fakeRequest(false), {
            loading: 'Importing contacts…',
            success: 'Import finished',
            error: (reason) => ({
              title: 'Import failed',
              description: reason instanceof Error ? reason.message : 'Unknown error',
            }),
          })
        }
      >
        Promise, rejects
      </Button>
      <Button
        variant="outline"
        onClick={() => {
          const id = toast.loading('Rendering video…', { description: '0%' });
          setTimeout(() => toast.update(id, { description: '60%' }), 900);
          setTimeout(() => toast.update(id, { type: 'success', title: 'Video rendered', description: '100%', duration: 3000 }), 1800);
        }}
      >
        Loading, then update
      </Button>
      <Toaster />
    </div>
  );
}

function showMessageToast() {
  const id = 'demo-message';
  const data: ToastCustomData = {
    content: (
      <div className="flex items-center gap-3 rounded-xl border bg-popover p-3 text-sm text-popover-foreground shadow-lg">
        <img src={placeholderImage(40, 40, 'EP')} alt="" className="size-10 rounded-full" />
        <div className="min-w-0 flex-1">
          <p className="font-medium">Elena Park</p>
          <p className="truncate text-muted-foreground">Can you review the front page before noon?</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => toast.dismiss(id)}>
          Reply
        </Button>
      </div>
    ),
  };
  toast({ id, title: 'New message from Elena Park', duration: 8000, data });
}

function CustomContent() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={showMessageToast}>
        Custom content
      </Button>
      <Button variant="outline" onClick={() => toast('Default toast next to it')}>
        Default toast
      </Button>
      <Toaster />
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui/toast',
  title: 'Toast',
  description:
    'Brief messages stacked at the bottom end of the viewport. Mount one `Toaster`; call `toast` from anywhere. When several are mounted, the first one shows the messages.',
  covers: ['Toaster', 'toast'],
  stories: [
    { name: 'Types', description: 'One button per type. Loading stays until dismissed or updated.', render: Types },
    { name: 'Content', description: 'Description, the options-object form, long text, and a stack.', render: Content },
    {
      name: 'Actions',
      description: 'An action button; one returning a promise (pending until it resolves); a link that keeps the toast open.',
      render: Actions,
    },
    {
      name: 'Options',
      description: '`duration`, `dismissible`, `priority`, `onDismiss`, and a fixed `id` that updates in place.',
      render: Options,
    },
    { name: 'Promise and update', description: '`toast.promise` and `toast.update`.', render: PromiseAndUpdate },
    {
      name: 'Custom content',
      description: '`data: { content }` replaces the title, description, action and close button.',
      render: CustomContent,
    },
  ],
});
