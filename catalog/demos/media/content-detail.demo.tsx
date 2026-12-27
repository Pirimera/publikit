import { useState, type ReactNode } from 'react';
import { ListTodo } from 'lucide-react';
import { ContentDetail } from '@publikit/media';
import { defineDemo } from '../../kit';
import { ARTICLES, useDateFormatters } from '../views/sample-data';

const BODY = [
  'Coalition partners asked for six more weeks to settle the spending caps, pushing the final budget vote into the spring session.',
  'The finance committee had planned to close the file before the winter recess. Two junior partners objected to the cap on regional transfers and asked for a new round of talks.',
  'A spokesperson said the delay would not affect payments already scheduled for the first quarter.',
].join('\n\n');

function Panel({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-2xl">{children}</div>;
}

function Article() {
  const formatters = useDateFormatters();
  const [last, setLast] = useState('nothing yet');
  const log = (name: string) => () => setLast(name);
  return (
    <Panel>
      <ContentDetail
        item={ARTICLES[0]}
        summary={ARTICLES[0].summary}
        body={BODY}
        externalUrl="#source"
        onCreate={log('create')}
        onEdit={log('edit')}
        onMarkUsed={log('mark used')}
        onFlag={log('flag')}
        onBookmark={log('save')}
        extraActions={[{ id: 'task', icon: ListTodo, label: 'Task', onClick: log('task') }]}
        onDelete={log('delete')}
        customMetadata={[
          { label: 'Slug', value: 'budget-vote-delayed' },
          { label: 'Revision', value: 14 },
          { label: 'Word count', value: ARTICLES[0].words },
        ]}
        {...formatters}
      />
      <p className="mt-4 text-xs text-muted-foreground" aria-live="polite">Last action: {last}</p>
    </Panel>
  );
}

function Video() {
  const formatters = useDateFormatters();
  return (
    <Panel>
      <ContentDetail
        item={ARTICLES[2]}
        summary={ARTICLES[2].summary}
        onBookmark={() => undefined}
        videoLabels={{ settings: 'Playback settings' }}
        {...formatters}
      />
    </Panel>
  );
}

function LocalizedText() {
  const formatters = useDateFormatters();
  return (
    <Panel>
      <ContentDetail
        item={ARTICLES[5]}
        summary={{ en: 'The decision was unanimous.', tr: 'Karar oybirliğiyle alındı.' }}
        body={{ en: 'Markets had priced in a hold. The bank signalled a first cut in March.', tr: 'Piyasalar faizin sabit kalmasını bekliyordu.' }}
        labels={{
          summary: 'In short',
          content: 'Full text',
          contentType: (type) => `${type.toUpperCase()} item`,
        }}
        contentTypeChrome={{ text: { outline: 'bg-fuchsia-500/15 text-fuchsia-900 dark:text-fuchsia-200 border-fuchsia-500/40' } }}
        {...formatters}
      />
    </Panel>
  );
}

interface RichNode {
  type: string;
  text?: string;
  content?: RichNode[];
}

/** A stand-in for the host's rich-text renderer: paragraphs of a TipTap-shaped document. */
function renderRichBody(body: Record<string, unknown>) {
  const content = Array.isArray(body.content) ? (body.content as RichNode[]) : [];
  return (
    <div className="space-y-3 border-s-2 ps-4 text-sm">
      {content.map((node, index) => (
        <p key={index}>{(node.content ?? []).map((child) => child.text).join('')}</p>
      ))}
    </div>
  );
}

const RICH_BODY = {
  type: 'doc',
  content: [
    { type: 'paragraph', content: [{ type: 'text', text: 'A harmless dye, a research team and a very alarmed neighbourhood.' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'The tracer was released upstream to map how fast the river mixes.' }] },
  ],
};

function RichBody() {
  const formatters = useDateFormatters();
  return (
    <Panel>
      <ContentDetail item={ARTICLES[7]} body={RICH_BODY} contentFormat="tiptap" renderRichBody={renderRichBody} {...formatters} />
    </Panel>
  );
}

function NoContent() {
  const formatters = useDateFormatters();
  return (
    <Panel>
      <ContentDetail item={ARTICLES[8]} {...formatters} />
    </Panel>
  );
}

function LongTitle() {
  const formatters = useDateFormatters();
  return (
    <Panel>
      <ContentDetail item={ARTICLES[11]} summary={ARTICLES[11].summary} onEdit={() => undefined} onDelete={() => undefined} {...formatters} />
    </Panel>
  );
}

function Composed() {
  const formatters = useDateFormatters();
  return (
    <Panel>
      <ContentDetail.Root item={ARTICLES[9]} summary={ARTICLES[9].summary} onBookmark={() => undefined} onFlag={() => undefined} {...formatters}>
        <ContentDetail.Media />
        <div className="flex items-start justify-between gap-4">
          <ContentDetail.Header />
          <ContentDetail.Actions />
        </div>
        <ContentDetail.Body />
        <ContentDetail.Tags />
        <ContentDetail.Meta />
      </ContentDetail.Root>
    </Panel>
  );
}

export default defineDemo({
  entry: '@publikit/media',
  title: 'Content Detail',
  description:
    'The reading panel for one content item: actions, title and type, meta line, tags, media, summary and body, and host metadata. `ContentDetail` is the default recipe; the parts are on `ContentDetail.Root`, `.Header`, `.Media`, …',
  covers: ['ContentDetail'],
  stories: [
    { name: 'Article', description: 'Three pictures, summary, body, every action (one from the host through `extraActions`) and custom metadata.', render: Article },
    { name: 'Video item', description: 'One video (no file, so the player stays on its poster) and a summary only.', render: Video },
    { name: 'Localized text and labels', description: '`summary` and `body` as `{ lang: text }` records, custom section labels and type chrome; a text item without media.', render: LocalizedText },
    { name: 'Rich body', description: '`contentFormat="tiptap"` hands the body to the host’s `renderRichBody`.', render: RichBody },
    { name: 'No content', description: 'Neither summary nor body.', render: NoContent },
    { name: 'Long title and many tags', render: LongTitle },
    { name: 'Composed from parts', description: 'Media first, actions beside the header, meta last.', render: Composed },
  ],
});
