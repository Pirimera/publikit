import { Separator } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Horizontal() {
  return (
    <div className="max-w-sm">
      <div className="space-y-1">
        <h4 className="text-sm font-medium leading-none">Weekly report</h4>
        <p className="text-sm text-muted-foreground">Sent every Monday at 09:00.</p>
      </div>
      <Separator className="my-4" />
      <p className="text-sm text-muted-foreground">Last sent 3 days ago to 12 recipients.</p>
    </div>
  );
}

function Vertical() {
  return (
    <div className="flex h-5 items-center gap-4 text-sm">
      <span>Drafts</span>
      <Separator orientation="vertical" />
      <span>Scheduled</span>
      <Separator orientation="vertical" />
      <span>Published</span>
    </div>
  );
}

function WithLabel() {
  return (
    <div className="flex max-w-sm items-center gap-3">
      <Separator className="flex-1" />
      <span className="text-xs uppercase text-muted-foreground">or</span>
      <Separator className="flex-1" />
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Separator',
  description: 'A one-pixel rule between groups of content.',
  covers: ['Separator'],
  stories: [
    { name: 'Horizontal', render: Horizontal },
    { name: 'Vertical', description: 'Fills the height of its container.', render: Vertical },
    { name: 'With a label', render: WithLabel },
  ],
});
