import { useId, useState } from 'react';
import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogTitle,
  DialogTrigger,
  Input,
  Label,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

function Basic() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Share story</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share “Council passes the 2027 budget”</DialogTitle>
          <DialogDescription>Anyone in your office with the link can read the draft.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <DialogClose render={<Button />}>Copy link</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function WithForm() {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('City desk');
  return (
    <div className="flex items-center gap-3">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={<Button variant="outline" />}>Rename team</DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              const value = new FormData(event.currentTarget).get('name');
              if (typeof value === 'string' && value.trim()) {
                setName(value.trim());
                setOpen(false);
              }
            }}
          >
            <DialogHeader>
              <DialogTitle>Rename team</DialogTitle>
              <DialogDescription>Members see the new name right away.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor={`${id}-name`}>Team name</Label>
              <Input id={`${id}-name`} name="name" defaultValue={name} required />
            </div>
            <DialogFooter>
              <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <span className="text-sm text-muted-foreground">Team: {name}</span>
    </div>
  );
}

function CloseButton() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>Without close button</DialogTrigger>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Pick a plan to continue</DialogTitle>
            <DialogDescription>The corner button is off; the footer closes the dialog.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button />}>Done</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>Custom close label</DialogTrigger>
        <DialogContent closeButtonLabel="Close preview">
          <DialogHeader>
            <DialogTitle>Preview</DialogTitle>
            <DialogDescription>The corner button is named “Close preview” for screen readers.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CustomOverlay() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>Blurred overlay</DialogTrigger>
        <DialogOverlay className="bg-background/40 backdrop-blur-sm" />
        <DialogContent showOverlay={false}>
          <DialogHeader>
            <DialogTitle>Custom overlay</DialogTitle>
            <DialogDescription>
              `showOverlay={'{false}'}` turns the built-in overlay off and a `DialogOverlay` with its own classes takes
              its place.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
      <Dialog modal={false}>
        <DialogTrigger render={<Button variant="outline" />}>Non-modal, no overlay</DialogTrigger>
        <DialogContent showOverlay={false}>
          <DialogHeader>
            <DialogTitle>Beside the page</DialogTitle>
            <DialogDescription>The page stays usable and an outside press does not close it.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Dismissal() {
  const [reason, setReason] = useState('not closed yet');
  const [attempts, setAttempts] = useState(0);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Dialog onOpenChange={(open, details) => (open ? undefined : setReason(details.reason))}>
        <DialogTrigger render={<Button variant="outline" />}>Report the close reason</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Close me any way you like</DialogTitle>
            <DialogDescription>Escape, the overlay, the corner button or the footer.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose value="footer" render={<Button variant="outline" />}>
              Close
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <span className="text-xs text-muted-foreground">Last reason: {reason}</span>
      <Dialog dismissible={false} onDismissAttempt={() => setAttempts((count) => count + 1)}>
        <DialogTrigger render={<Button variant="outline" />}>Not dismissible</DialogTrigger>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Unsaved changes</DialogTitle>
            <DialogDescription>
              Escape and outside presses are refused ({attempts} so far). Use a button.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Discard</DialogClose>
            <DialogClose render={<Button />}>Save</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Sizes() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {(
        [
          ['Small', 'max-w-sm'],
          ['Default', undefined],
          ['Wide', 'max-w-3xl'],
        ] as const
      ).map(([label, className]) => (
        <Dialog key={label}>
          <DialogTrigger render={<Button variant="outline" />}>{label}</DialogTrigger>
          <DialogContent className={className}>
            <DialogHeader>
              <DialogTitle>{label} dialog</DialogTitle>
              <DialogDescription>Width comes from a `max-w-*` class on the content.</DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      ))}
    </div>
  );
}

const PARAGRAPHS = Array.from({ length: 14 }, (_, index) => index + 1);

function LongContent() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>Taller than the screen</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Terms of use for contributors, freelancers and partner newsrooms (November 2026)</DialogTitle>
            <DialogDescription>No body: the whole dialog scrolls, close button included.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            {PARAGRAPHS.map((paragraph) => (
              <p key={paragraph}>
                {paragraph}. Contributors keep the rights to their work and grant the office a licence to publish it in
                print and online, including in archives and collections.
              </p>
            ))}
          </div>
          <DialogFooter>
            <DialogClose render={<Button />}>Accept</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>Scrolling body</DialogTrigger>
        <DialogContent className="max-h-[80dvh]">
          <DialogHeader>
            <DialogTitle>Terms of use</DialogTitle>
            <DialogDescription>A `DialogBody` scrolls; the header, footer and close button stay in view.</DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3 text-sm">
            {PARAGRAPHS.map((paragraph) => (
              <p key={paragraph}>
                {paragraph}. Contributors keep the rights to their work and grant the office a licence to publish it in
                print and online, including in archives and collections.
              </p>
            ))}
          </DialogBody>
          <DialogFooter>
            <DialogClose render={<Button />}>Accept</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Nested() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Edit member</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit member</DialogTitle>
          <DialogDescription>Ada Yilmaz · Editor</DialogDescription>
        </DialogHeader>
        <DialogFooter className="sm:justify-between">
          <Dialog>
            <DialogTrigger render={<Button variant="destructive" />}>Remove from office</DialogTrigger>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle>Remove Ada Yilmaz?</DialogTitle>
                <DialogDescription>A dialog opened from inside another dialog.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
                <DialogClose render={<Button variant="destructive" />}>Remove</DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <DialogClose render={<Button />}>Done</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Dialog',
  description: 'A window above the page for a short task. Modal by default, with a close button in the corner.',
  covers: [
    'Dialog',
    'DialogOverlay',
    'DialogTrigger',
    'DialogClose',
    'DialogContent',
    'DialogHeader',
    'DialogBody',
    'DialogFooter',
    'DialogTitle',
    'DialogDescription',
  ],
  stories: [
    { name: 'Basic', description: 'Header, footer and `DialogClose` rendered as buttons.', render: Basic },
    { name: 'With a form', description: 'Controlled: it closes itself after a valid submit.', render: WithForm },
    { name: 'Close button', description: '`showCloseButton={false}` and `closeButtonLabel`.', render: CloseButton },
    { name: 'Overlay', description: 'A custom `DialogOverlay`, and a non-modal dialog with none.', render: CustomOverlay },
    { name: 'Dismissal', description: 'The reason a dialog closed, and a dialog that refuses to be dismissed.', render: Dismissal },
    { name: 'Sizes', render: Sizes },
    { name: 'Long content', description: 'Without and with a `DialogBody`.', render: LongContent },
    { name: 'Nested', render: Nested },
  ],
});
