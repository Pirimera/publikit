import { useId, useState } from 'react';
import {
  Button,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  DrawerSwipeHandle,
  DrawerTitle,
  DrawerTrigger,
  Input,
  Label,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

const SIDES = ['end', 'start', 'bottom', 'top'] as const;

function Body() {
  return (
    <div className="space-y-2 p-4 text-sm text-muted-foreground">
      <p>Assigned to Ada Yilmaz. Due on Friday.</p>
      <p>The layout is ready; the photo desk still owes two pictures.</p>
    </div>
  );
}

function Sides() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {SIDES.map((side) => (
        <Drawer key={side} side={side}>
          <DrawerTrigger render={<Button variant="outline" />}>{side}</DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Task details</DrawerTitle>
              <DrawerDescription>Opens from the {side} edge (start and end swap in right-to-left).</DrawerDescription>
            </DrawerHeader>
            <Body />
            <DrawerFooter>
              <DrawerClose render={<Button variant="outline" />}>Close</DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      ))}
      <Drawer>
        <DrawerTrigger render={<Button variant="outline" />}>No side (responsive)</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Task details</DrawerTitle>
            <DrawerDescription>Bottom on a narrow viewport, the inline end on a wide one.</DrawerDescription>
          </DrawerHeader>
          <Body />
        </DrawerContent>
      </Drawer>
    </div>
  );
}

function Modality() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Drawer side="end">
        <DrawerTrigger render={<Button variant="outline" />}>Non-modal (default)</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Beside the page</DrawerTitle>
            <DrawerDescription>No overlay. The page stays usable; an outside press closes it.</DrawerDescription>
          </DrawerHeader>
          <Body />
        </DrawerContent>
      </Drawer>
      <Drawer side="end" closeOnOutsidePress={false}>
        <DrawerTrigger render={<Button variant="outline" />}>Stays open on outside press</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Pinned</DrawerTitle>
            <DrawerDescription>`closeOnOutsidePress={'{false}'}`: only the close button or Escape closes it.</DrawerDescription>
          </DrawerHeader>
          <Body />
        </DrawerContent>
      </Drawer>
      <Drawer side="end" modal>
        <DrawerTrigger render={<Button variant="outline" />}>Modal</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Modal drawer</DrawerTitle>
            <DrawerDescription>`modal` adds the overlay, traps focus and makes the page inert.</DrawerDescription>
          </DrawerHeader>
          <Body />
        </DrawerContent>
      </Drawer>
      <Drawer side="end" modal="trap-focus">
        <DrawerTrigger render={<Button variant="outline" />}>Trap focus + own overlay</DrawerTrigger>
        <DrawerOverlay className="bg-primary/20" />
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Custom overlay</DrawerTitle>
            <DrawerDescription>
              `modal="trap-focus"` renders no overlay of its own, so a `DrawerOverlay` is placed by hand.
            </DrawerDescription>
          </DrawerHeader>
          <Body />
        </DrawerContent>
      </Drawer>
    </div>
  );
}

function SwipeHandle() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Drawer side="bottom" modal>
        <DrawerTrigger render={<Button variant="outline" />}>Bottom (handle by default)</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Swipe down to close</DrawerTitle>
            <DrawerDescription>A bottom drawer shows the swipe handle unless told otherwise.</DrawerDescription>
          </DrawerHeader>
          <Body />
        </DrawerContent>
      </Drawer>
      <Drawer side="bottom" modal showSwipeHandle={false}>
        <DrawerTrigger render={<Button variant="outline" />}>Bottom without handle</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>No handle</DrawerTitle>
            <DrawerDescription>`showSwipeHandle={'{false}'}`.</DrawerDescription>
          </DrawerHeader>
          <Body />
        </DrawerContent>
      </Drawer>
      <Drawer side="top" modal showSwipeHandle>
        <DrawerTrigger render={<Button variant="outline" />}>Top with handle</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Handle at the bottom edge</DrawerTitle>
            <DrawerDescription>`showSwipeHandle` on a top drawer.</DrawerDescription>
          </DrawerHeader>
          <Body />
        </DrawerContent>
      </Drawer>
      <Drawer side="bottom" modal showSwipeHandle={false}>
        <DrawerTrigger render={<Button variant="outline" />}>Handle placed by hand</DrawerTrigger>
        <DrawerContent showCloseButton={false}>
          <DrawerSwipeHandle className="mt-2 after:bg-primary" />
          <DrawerHeader>
            <DrawerTitle>Own handle</DrawerTitle>
            <DrawerDescription>
              `DrawerSwipeHandle` rendered inside the content with its own classes, and no close button.
            </DrawerDescription>
          </DrawerHeader>
          <Body />
        </DrawerContent>
      </Drawer>
    </div>
  );
}

function WithForm() {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('Review homepage copy');
  return (
    <div className="flex items-center gap-3">
      <Drawer side="end" open={open} onOpenChange={setOpen}>
        <DrawerTrigger render={<Button />}>Edit task</DrawerTrigger>
        <DrawerContent>
          <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={(event) => {
              event.preventDefault();
              const value = new FormData(event.currentTarget).get('title');
              if (typeof value === 'string' && value.trim()) {
                setTitle(value.trim());
                setOpen(false);
              }
            }}
          >
            <DrawerHeader>
              <DrawerTitle>Edit task</DrawerTitle>
              <DrawerDescription>Changes are saved when you press Save.</DrawerDescription>
            </DrawerHeader>
            <div className="grid gap-4 p-4">
              <div className="grid gap-2">
                <Label htmlFor={`${id}-title`}>Title</Label>
                <Input id={`${id}-title`} name="title" defaultValue={title} required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor={`${id}-assignee`}>Assignee</Label>
                <Input id={`${id}-assignee`} name="assignee" defaultValue="Ada Yilmaz" />
              </div>
            </div>
            <DrawerFooter>
              <Button type="submit">Save</Button>
              <DrawerClose render={<Button type="button" variant="outline" />}>Cancel</DrawerClose>
            </DrawerFooter>
          </form>
        </DrawerContent>
      </Drawer>
      <span className="text-sm text-muted-foreground">Task: {title}</span>
    </div>
  );
}

const ROWS = Array.from({ length: 40 }, (_, index) => index + 1);

function LongContent() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {(['end', 'bottom'] as const).map((side) => (
        <Drawer key={side} side={side} modal>
          <DrawerTrigger render={<Button variant="outline" />}>Long content ({side})</DrawerTrigger>
          <DrawerContent contentClassName="bg-card">
            <DrawerHeader>
              <DrawerTitle>
                Activity for “Mediterranean Regional Publishing Cooperative quarterly editorial review”
              </DrawerTitle>
              <DrawerDescription>
                The body scrolls; `contentClassName` gives it a card background.
              </DrawerDescription>
            </DrawerHeader>
            <ul className="space-y-2 p-4 text-sm">
              {ROWS.map((row) => (
                <li key={row}>Revision {row} saved by Marco Bianchi</li>
              ))}
            </ul>
            <DrawerFooter>
              <DrawerClose render={<Button variant="outline" />}>Close</DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      ))}
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Drawer',
  description:
    'A panel that slides in from an edge and can be swiped away. Non-modal by default: it sits beside the page.',
  covers: [
    'Drawer',
    'DrawerOverlay',
    'DrawerSwipeHandle',
    'DrawerTrigger',
    'DrawerClose',
    'DrawerContent',
    'DrawerHeader',
    'DrawerFooter',
    'DrawerTitle',
    'DrawerDescription',
  ],
  stories: [
    { name: 'Sides', description: 'Each edge, then no `side`: bottom on mobile, the inline end on desktop. Switch to RTL: start and end swap.', render: Sides },
    { name: 'Modality', render: Modality },
    { name: 'Swipe handle', render: SwipeHandle },
    { name: 'With a form', description: 'Controlled, with the footer inside the form.', render: WithForm },
    { name: 'Long content', render: LongContent },
  ],
});
