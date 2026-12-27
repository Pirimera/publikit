import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogBody,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

function Basic() {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="outline" />}>Discard draft</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Discard this draft?</AlertDialogTitle>
          <AlertDialogDescription>Your unsaved changes will be lost. This cannot be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep editing</AlertDialogCancel>
          <AlertDialogAction variant="default">Discard</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Destructive() {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="destructive" />}>
        <Trash2 />
        Delete office
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “Istanbul Newsroom”?</AlertDialogTitle>
          <AlertDialogDescription>
            All 14 members lose access immediately. Stories, files and the archive are removed after 30 days.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive">Delete office</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Controlled() {
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState('No answer yet');
  return (
    <div className="flex items-center gap-3">
      <Button variant="outline" onClick={() => setOpen(true)}>
        Sign out everywhere
      </Button>
      <span className="text-sm text-muted-foreground">{answer}</span>
      <AlertDialog
        open={open}
        onOpenChange={(next, details) => {
          setOpen(next);
          if (!next) {
            setAnswer(details.returnValue === 'confirm' ? 'Confirmed' : 'Cancelled');
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sign out of all devices?</AlertDialogTitle>
            <AlertDialogDescription>You will need to sign in again on each of them.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction>Sign out</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function PendingAction() {
  return (
    <AlertDialog pendingAnnouncement="Archiving…">
      <AlertDialogTrigger render={<Button variant="outline" />}>Archive project</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Archive “Election 2027”?</AlertDialogTitle>
          <AlertDialogDescription>The project becomes read-only. You can restore it later.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction action={() => wait(1500)}>Archive</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function LongContent() {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="outline" />}>Transfer ownership</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Transfer ownership of “Mediterranean Regional Publishing Cooperative” to another member?
          </AlertDialogTitle>
          <AlertDialogDescription>
            The new owner can change the plan, remove members and delete the office. You stay a member with the admin
            role and keep access to every app the office uses, but you can no longer manage billing, and only the new
            owner can transfer ownership back to you.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction>Transfer ownership</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function CustomOverlay() {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="outline" />}>Open with a custom overlay</AlertDialogTrigger>
      <AlertDialogOverlay className="bg-primary/30" />
      <AlertDialogContent showOverlay={false}>
        <AlertDialogHeader>
          <AlertDialogTitle>Restore the previous version?</AlertDialogTitle>
          <AlertDialogDescription>The current text is kept in the version history.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction>Restore</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const CHANGES = Array.from({ length: 24 }, (_, index) => `Story ${index + 1} moves to the archive section`);

function ScrollingBody() {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="outline" />}>Archive 24 stories</AlertDialogTrigger>
      <AlertDialogContent className="max-h-[70dvh]">
        <AlertDialogHeader>
          <AlertDialogTitle>Archive 24 stories?</AlertDialogTitle>
          <AlertDialogDescription>They leave the live site but stay searchable in the archive.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogBody>
          <ul className="space-y-1 text-sm">
            {CHANGES.map((change) => (
              <li key={change}>{change}</li>
            ))}
          </ul>
        </AlertDialogBody>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction>Archive</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Alert Dialog',
  description:
    'A modal question that waits for an answer. It does not close on an outside press; Escape counts as cancel.',
  covers: [
    'AlertDialog',
    'AlertDialogOverlay',
    'AlertDialogTrigger',
    'AlertDialogContent',
    'AlertDialogHeader',
    'AlertDialogBody',
    'AlertDialogFooter',
    'AlertDialogTitle',
    'AlertDialogDescription',
    'AlertDialogAction',
    'AlertDialogCancel',
  ],
  stories: [
    { name: 'Basic', render: Basic },
    {
      name: 'Destructive action',
      description: '`variant="destructive"` is the confirm that deletes. `variant="default"` is the ordinary confirm.',
      render: Destructive,
    },
    {
      name: 'Controlled',
      description: '`onOpenChange` reports which button closed it in `details.returnValue`.',
      render: Controlled,
    },
    {
      name: 'Pending action',
      description: 'An `action` that returns a promise keeps the dialog open until it settles.',
      render: PendingAction,
    },
    { name: 'Long content', render: LongContent },
    {
      name: 'Custom overlay',
      description: '`showOverlay={false}` turns the built-in overlay off and an `AlertDialogOverlay` with its own classes takes its place.',
      render: CustomOverlay,
    },
    {
      name: 'Scrolling body',
      description: 'Long details in an `AlertDialogBody` scroll while the question and the buttons stay in view.',
      render: ScrollingBody,
    },
  ],
});
