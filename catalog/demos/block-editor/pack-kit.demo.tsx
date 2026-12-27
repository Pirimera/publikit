import { useState } from 'react';
import { BlockEditorAiLoadingIcon, NodeViewControls, StructuredRowsEditor } from '@publikit/block-editor/pack-kit';
import { defineDemo } from '../../kit';
import { EditorHost } from './host';
import { createMemoryAdapter } from './services';

function PackRows() {
  const [adapter] = useState(() => createMemoryAdapter([]));
  const [rows, setRows] = useState([{ name: 'First section', minutes: 5 }]);
  return (
    <EditorHost adapter={adapter} entityId="outline">
      <StructuredRowsEditor
        rows={rows}
        fields={[
          { key: 'name', label: 'Section' },
          { key: 'minutes', label: 'Minutes', type: 'number' },
        ]}
        createEmpty={() => ({ name: '', minutes: 0 })}
        onChange={setRows}
      />
    </EditorHost>
  );
}

function WaitingForEditor() {
  return (
    <div className="flex items-center gap-2">
      <BlockEditorAiLoadingIcon label="Preparing outline" />
      <NodeViewControls editor={null}>
        <label>
          Section <input value="First section" readOnly />
        </label>
      </NodeViewControls>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/block-editor/pack-kit',
  title: 'Editor pack controls',
  description:
    'Edit structured rows in an editor extension. Keep node controls disabled while waiting for an editable session.',
  covers: ['StructuredRowsEditor', 'NodeViewControls', 'BlockEditorAiLoadingIcon'],
  stories: [
    { name: 'Section durations', render: PackRows },
    { name: 'Waiting for a session', render: WaitingForEditor },
  ],
});
