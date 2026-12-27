import { ArrowUpRight, Users } from 'lucide-react';
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@publikit/ui';
import { defineDemo, placeholderImage } from '../../kit';

function Basic() {
  return (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>Weekly digest</CardTitle>
        <CardDescription>A summary of what your office published, every Monday.</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm">Sent to 14 members. The next digest goes out on 7 December.</p>
      </CardContent>
      <CardFooter className="gap-2">
        <Button>Edit schedule</Button>
        <Button variant="ghost">Pause</Button>
      </CardFooter>
    </Card>
  );
}

function Parts() {
  return (
    <div className="grid max-w-3xl gap-4 sm:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle>Header only</CardTitle>
          <CardDescription>Title and description.</CardDescription>
        </CardHeader>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <p className="text-sm">Content only. The content has no top padding of its own.</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>No content</CardTitle>
        </CardHeader>
        <CardFooter>
          <Button variant="outline" size="sm">
            Open
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

const STATS = [
  { label: 'Published this week', value: '128', change: '+12%' },
  { label: 'Awaiting approval', value: '9', change: '-3' },
  { label: 'Active members', value: '41', change: '+2' },
] as const;

function StatCards() {
  return (
    <div className="grid max-w-3xl gap-4 sm:grid-cols-3">
      {STATS.map((stat) => (
        <Card key={stat.label}>
          <CardHeader className="pb-2">
            <CardDescription>{stat.label}</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{stat.value}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">{stat.change} since last week</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function WithMedia() {
  return (
    <Card className="max-w-sm overflow-hidden">
      <img src={placeholderImage(640, 280, 'Cover')} alt="" className="aspect-[16/7] w-full object-cover" />
      <CardHeader>
        <CardTitle>City desk</CardTitle>
        <CardDescription className="flex items-center gap-1.5">
          <Users className="size-3.5" aria-hidden />8 members
        </CardDescription>
      </CardHeader>
      <CardFooter className="justify-between">
        <span className="text-xs text-muted-foreground">Updated 2 hours ago</span>
        <Button variant="outline" size="sm" render={<a href="#city-desk" />}>
          Open
          <ArrowUpRight />
        </Button>
      </CardFooter>
    </Card>
  );
}

function LongContent() {
  return (
    <Card className="max-w-xs">
      <CardHeader>
        <CardTitle>Mediterranean Regional Publishing Cooperative quarterly editorial review</CardTitle>
        <CardDescription>
          A long description that runs over several lines to show how the header behaves when neither the title nor the
          description fits on one line.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm">
          Supercalifragilisticexpialidocious_unbroken_identifier_that_is_wider_than_the_card_itself
        </p>
      </CardContent>
      <CardFooter className="flex-wrap gap-2">
        <Button size="sm">Approve</Button>
        <Button size="sm" variant="outline">
          Request changes
        </Button>
        <Button size="sm" variant="ghost">
          Dismiss
        </Button>
      </CardFooter>
    </Card>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Card',
  description: 'A bordered surface with optional header, content and footer.',
  covers: ['Card', 'CardHeader', 'CardFooter', 'CardTitle', 'CardDescription', 'CardContent'],
  stories: [
    { name: 'Basic', render: Basic },
    { name: 'Parts', description: 'Header only, content only, and header with footer.', render: Parts },
    { name: 'Stat cards', render: StatCards },
    { name: 'With media', render: WithMedia },
    { name: 'Long content', description: 'Wrapping title, an unbreakable string and a wrapping footer.', render: LongContent },
  ],
});
