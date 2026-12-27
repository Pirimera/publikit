import { useState } from 'react';
import {
  BlockEditorComposer,
  BlockEditorContent,
  BlockEditorFooter,
  BlockEditorSession,
  BlockEditorTitle,
} from '@publikit/block-editor';
import { defineDemo } from '../../kit';
import { EditorHost } from '../block-editor/host';
import { SHORT_DOC } from '../block-editor/documents';
import { createMemoryAdapter, demoPage } from '../block-editor/services';

function WiredPage() {
  const [adapter] = useState(() => createMemoryAdapter([demoPage('notes', 'Stand-up notes', SHORT_DOC)]));
  return (
    <div className="h-full">
      <EditorHost adapter={adapter} entityId="notes">
        <BlockEditorSession entityId="notes" isRouteSession fallback={<p role="status">Loading the page</p>}>
          <BlockEditorComposer enablePublishingActions={false}>
            <div className="flex h-full flex-col">
              <BlockEditorTitle />
              <BlockEditorContent />
              <BlockEditorFooter />
            </div>
          </BlockEditorComposer>
        </BlockEditorSession>
      </EditorHost>
    </div>
  );
}

export default defineDemo({
  kind: 'recipe',
  entry: '@publikit/block-editor',
  title: 'Editor host',
  description:
    'The smallest page a host arranges: session, composer, title, content, footer. `EditorHost` (query client, root, services, in-memory adapter) stands in for the product shell; a host writes its own around the same parts.',
  covers: ['BlockEditorSession', 'BlockEditorComposer', 'BlockEditorTitle', 'BlockEditorContent', 'BlockEditorFooter'],
  stories: [
    {
      name: 'Stand-up notes',
      description: 'One saved page. The host owns the adapter; the parts only read the session.',
      render: WiredPage,
      height: 640,
    },
  ],
});
