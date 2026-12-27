import { CircleAlert, Info, Terminal } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle, Button } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Variants() {
  return (
    <div className="grid max-w-xl gap-4">
      <Alert variant="default">
        <Info className="size-4" />
        <AlertTitle>Scheduled maintenance</AlertTitle>
        <AlertDescription>Publishing pauses on Sunday between 02:00 and 03:00.</AlertDescription>
      </Alert>
      <Alert variant="destructive">
        <CircleAlert className="size-4" />
        <AlertTitle>Publishing failed</AlertTitle>
        <AlertDescription>The story could not be sent to the website. Try again in a minute.</AlertDescription>
      </Alert>
    </div>
  );
}

function WithoutIcon() {
  return (
    <div className="grid max-w-xl gap-4">
      <Alert>
        <AlertTitle>Draft saved</AlertTitle>
        <AlertDescription>Your changes are stored on this device.</AlertDescription>
      </Alert>
      <Alert variant="destructive">
        <AlertTitle>Session expired</AlertTitle>
        <AlertDescription>Sign in again to keep editing.</AlertDescription>
      </Alert>
    </div>
  );
}

function PartsAlone() {
  return (
    <div className="grid max-w-xl gap-4">
      <Alert>
        <Terminal className="size-4" />
        <AlertTitle>Title only</AlertTitle>
      </Alert>
      <Alert>
        <Info className="size-4" />
        <AlertDescription>Description only, next to an icon.</AlertDescription>
      </Alert>
      <Alert>
        <AlertDescription>Description only.</AlertDescription>
      </Alert>
    </div>
  );
}

function LongContent() {
  return (
    <Alert className="max-w-md">
      <Info className="size-4" />
      <AlertTitle>The import finished with warnings and some rows need your attention before they go live</AlertTitle>
      <AlertDescription>
        <p>
          412 of 430 rows were imported. The remaining 18 have a missing category or a publish date in the past, so they
          were left as drafts.
        </p>
        <p>Open the import report to fix them one by one, or download the rows as a spreadsheet.</p>
        <div className="mt-3 flex gap-2">
          <Button size="sm">Open report</Button>
          <Button size="sm" variant="outline">
            Download rows
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Alert',
  description: 'A static message inside the page, announced to screen readers as an alert.',
  covers: ['Alert', 'AlertTitle', 'AlertDescription'],
  stories: [
    { name: 'Variants', description: 'Default and destructive, each with a leading icon.', render: Variants },
    { name: 'Without icon', render: WithoutIcon },
    { name: 'Parts alone', render: PartsAlone },
    { name: 'Long content', description: 'Wrapping title, paragraphs and actions.', render: LongContent },
  ],
});
