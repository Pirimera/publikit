import { useMemo, useState } from 'react';
import { Button } from '@publikit/ui';
import { BlockEditorPreview, renderBlockEditorHtml } from '@publikit/block-editor';
import { defineDemo } from '../../kit';
import { EMPTY_DOC, HANDBOOK_DOC, LEGACY_HTML, SHORT_DOC, UNSAVED_DOC } from './documents';
import { resolveDemoAttachment } from './services';

function RichDocument() {
  return (
    <div className="max-w-2xl">
      <BlockEditorPreview content={HANDBOOK_DOC} resolveAttachmentUrl={resolveDemoAttachment} />
    </div>
  );
}

function WithoutResolver() {
  return (
    <div className="max-w-2xl">
      <BlockEditorPreview content={HANDBOOK_DOC} />
    </div>
  );
}

function HtmlString() {
  return (
    <div className="max-w-2xl">
      <BlockEditorPreview content={LEGACY_HTML} />
    </div>
  );
}

function JsonString() {
  return (
    <div className="max-w-2xl">
      <BlockEditorPreview content={JSON.stringify(SHORT_DOC)} />
    </div>
  );
}

function Empty() {
  return (
    <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
      <div className="rounded-md border border-border p-3">
        <p className="mb-2 text-xs text-muted-foreground">Empty document</p>
        <BlockEditorPreview content={EMPTY_DOC} />
      </div>
      <div className="rounded-md border border-border p-3">
        <p className="mb-2 text-xs text-muted-foreground">`content` undefined</p>
        <BlockEditorPreview content={undefined} />
      </div>
    </div>
  );
}

function ContentChanges() {
  const [edited, setEdited] = useState(false);
  return (
    <div className="max-w-2xl space-y-3">
      <Button size="sm" variant="outline" aria-pressed={edited} onClick={() => setEdited((value) => !value)}>
        {edited ? 'Show the stored version' : 'Show the edited version'}
      </Button>
      <BlockEditorPreview content={edited ? UNSAVED_DOC : SHORT_DOC} className="rounded-md border border-border p-3" />
    </div>
  );
}

function RenderedHtml() {
  const html = useMemo(() => renderBlockEditorHtml({ content: SHORT_DOC }), []);
  return (
    <div className="max-w-2xl space-y-2">
      <p className="text-xs text-muted-foreground">`renderBlockEditorHtml` returns a string from the same schema, for export and print:</p>
      <pre className="whitespace-pre-wrap wrap-anywhere rounded-md border border-border bg-muted/40 p-3 text-xs">
        <code>{html}</code>
      </pre>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/block-editor',
  title: 'Block Editor Preview',
  description:
    'A read-only rendering of a stored document for detail panes. It needs no `BlockEditorRoot`: it takes TipTap JSON or a string and, for stored images, a resolver from attachment id to URL.',
  covers: ['BlockEditorPreview'],
  stories: [
    { name: 'Rich document', description: 'Every core block, with the image resolved by the host.', render: RichDocument },
    { name: 'Without an attachment resolver', description: 'The same document; the stored image has an id but nothing turns it into a URL.', render: WithoutResolver },
    { name: 'HTML string', description: 'Content stored as HTML.', render: HtmlString },
    { name: 'JSON string', description: 'Content stored as serialized JSON.', render: JsonString },
    { name: 'Empty', render: Empty },
    { name: 'Content changes', description: 'The preview follows its `content` prop.', render: ContentChanges },
    { name: 'Rendered to an HTML string', render: RenderedHtml },
  ],
});
