import { useState } from 'react';
import { BlockEditor } from '@publikit/block-editor';
import { defineDemo } from '../../kit';
import { EMPTY_DOC, HANDBOOK_DOC, SHORT_DOC } from './documents';
import {
  DemoActivityPanel,
  DemoCollectionsPanel,
  DemoHeaderStatus,
  DemoMediaPicker,
  DemoSidebarProperties,
  EditorHost,
} from './host';
import { PLAIN_FLAGS, createMemoryAdapter, demoPage, fakeAi, memoryAssets } from './services';
import { previewI18n } from './i18n';

const FULL_HEIGHT = 'h-full';
const COMPONENTS = { MediaPicker: DemoMediaPicker, ActivityPanel: DemoActivityPanel, HeaderStatus: DemoHeaderStatus, SidebarProperties: DemoSidebarProperties };
const AI_SERVICES = { i18n: previewI18n, assets: memoryAssets, ai: fakeAi };
const AI_FLAGS = { ...PLAIN_FLAGS, enableAI: true, enableHeadlineGeneration: true };
const SPLIT_FLAGS = { ...PLAIN_FLAGS, enableCollections: true, enableSplitView: true };

function Page() {
  const [adapter] = useState(() => createMemoryAdapter([demoPage('handbook', 'Weekly planning', HANDBOOK_DOC)]));
  return (
    <div className={FULL_HEIGHT}>
      <EditorHost adapter={adapter} entityId="handbook" components={COMPONENTS}>
        <BlockEditor />
      </EditorHost>
    </div>
  );
}

function EmptyPage() {
  const [adapter] = useState(() => createMemoryAdapter([demoPage('blank', '', EMPTY_DOC)]));
  return (
    <div className={FULL_HEIGHT}>
      <EditorHost adapter={adapter} entityId="blank">
        <BlockEditor />
      </EditorHost>
    </div>
  );
}

function WithAi() {
  const [adapter] = useState(() => createMemoryAdapter([demoPage('handbook', 'Weekly planning', HANDBOOK_DOC)]));
  return (
    <div className={FULL_HEIGHT}>
      <EditorHost adapter={adapter} entityId="handbook" flags={AI_FLAGS} services={AI_SERVICES} components={COMPONENTS}>
        <BlockEditor />
      </EditorHost>
    </div>
  );
}

function CollectionsAndSplit() {
  const [adapter] = useState(() => createMemoryAdapter([demoPage('notes', 'Stand-up notes', SHORT_DOC)]));
  return (
    <div className={FULL_HEIGHT}>
      <EditorHost adapter={adapter} entityId="notes" flags={SPLIT_FLAGS} components={{ CollectionsPanel: DemoCollectionsPanel }}>
        <BlockEditor />
      </EditorHost>
    </div>
  );
}

function LockedByOther() {
  const [adapter] = useState(() =>
    createMemoryAdapter([demoPage('handbook', 'Weekly planning', HANDBOOK_DOC, { lockedBy: 'user-2', lockedByName: 'Omar Haddad' })], {
      lockDenied: true,
    }),
  );
  return (
    <div className={FULL_HEIGHT}>
      <EditorHost adapter={adapter} entityId="handbook">
        <BlockEditor />
      </EditorHost>
    </div>
  );
}

function NoEntityId() {
  const [adapter] = useState(() => createMemoryAdapter([]));
  return (
    <div className={FULL_HEIGHT}>
      <EditorHost adapter={adapter} entityId={undefined}>
        <BlockEditor />
      </EditorHost>
    </div>
  );
}

function WithoutServices() {
  const [adapter] = useState(() => createMemoryAdapter([demoPage('notes', 'Stand-up notes', SHORT_DOC)]));
  return (
    <div className={FULL_HEIGHT}>
      <EditorHost adapter={adapter} entityId="notes" services={{}}>
        <BlockEditor />
      </EditorHost>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/block-editor',
  title: 'Block Editor',
  description:
    'The full-page editor preset: header, title, body, footer and a properties sidebar around one entity. `BlockEditorRoot` carries what the host injects: an entity adapter (here an in-memory store), navigation, user, workspace, slot components and services. The host also mounts a React Query client.',
  covers: ['BlockEditor', 'BlockEditorRoot'],
  stories: [
    {
      name: 'Page',
      description:
        'Type “/” for the block menu, select text for the formatting toolbar. Edits autosave to the in-memory store. Media picker, activity panel, header status and a property card are host slots.',
      height: 720,
      render: Page,
    },
    { name: 'Empty page', description: 'No slots: placeholders for title and body, a sidebar with the timeline only.', height: 420, render: EmptyPage },
    {
      name: 'With AI',
      description: '`enableAI` plus an `ai` service (a local stand-in here): the AI menu in the header and the title generator beside the title.',
      height: 560,
      render: WithAi,
    },
    {
      name: 'Collections and split view',
      description: 'The collections toggle at the start of the header opens the host panel; the plus button opens a second page beside the first.',
      height: 520,
      render: CollectionsAndSplit,
    },
    { name: 'Locked by someone else', description: 'The lock is refused: the page is read-only and says who is editing.', height: 520, render: LockedByOther },
    { name: 'Route without an entity id', height: 260, render: NoEntityId },
    {
      name: 'Without services',
      description: 'No `i18n` service: the editor shows its translation keys.',
      height: 420,
      render: WithoutServices,
    },
  ],
});
