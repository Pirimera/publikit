import { useState } from 'react';
import { FileIcon, Paperclip, Upload } from 'lucide-react';
import {
  Button,
  FileInput,
  FileInputDropzone,
  FileInputItem,
  FileInputItemRemove,
  FileInputList,
  FileInputTrigger,
  FilePicker,
  FileTrigger,
  createFileInputController,
  formatFileSize,
  type FileRejection,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

function Files() {
  return (
    <FileInputList aria-label="Files">
      <FileInputItem>
        {({ file }) => (
          <>
            <FileIcon aria-hidden="true" className="text-muted-foreground" />
            <span className="min-w-0 truncate">{file.name}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{formatFileSize(file.size)}</span>
            <FileInputItemRemove />
          </>
        )}
      </FileInputItem>
    </FileInputList>
  );
}

function Dropzone() {
  return (
    <FileInput multiple className="grid max-w-md gap-3">
      <FileInputDropzone>
        <Upload aria-hidden="true" className="size-5" />
        <p>Drag and drop files here, or paste them.</p>
        <FileInputTrigger>Browse files</FileInputTrigger>
      </FileInputDropzone>
      <Files />
    </FileInput>
  );
}

function Limits() {
  const [rejected, setRejected] = useState<FileRejection[]>([]);
  return (
    <div className="grid max-w-md gap-3">
      <FileInput multiple accept="image/*" maxFiles={3} maxSize={1024 * 1024} onReject={setRejected} className="grid gap-3">
        <FileInputDropzone>
          <p>Up to three images, 1 MB each.</p>
          <FileInputTrigger>Choose images</FileInputTrigger>
        </FileInputDropzone>
        <Files />
      </FileInput>
      {rejected.length > 0 ? (
        <ul className="text-sm text-destructive" role="alert">
          {rejected.map((entry) => (
            <li key={entry.file.name}>
              {entry.file.name}: {entry.reasons.join(', ')}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function UploadButton() {
  return (
    <FileInput name="resume" className="flex items-center gap-3">
      {(state) => (
        <>
          <FileInputTrigger>Upload resume</FileInputTrigger>
          <span className="text-sm text-muted-foreground">{state.value[0]?.name ?? 'No file chosen'}</span>
        </>
      )}
    </FileInput>
  );
}

function PickAndHandOver() {
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <div className="grid max-w-md gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <FileTrigger multiple onSelect={(files) => setPicked(files.map((file) => file.name))}>
          <Paperclip aria-hidden="true" />
          Attach
        </FileTrigger>
        <FileTrigger
          accept="image/*"
          onSelect={(files) => setPicked(files.map((file) => file.name))}
          render={<Button variant="ghost" size="icon" aria-label="Add an image" />}
        >
          <Upload aria-hidden="true" />
        </FileTrigger>
      </div>
      <p className="text-sm text-muted-foreground">Last pick: {picked.length ? picked.join(', ') : 'nothing yet'}</p>
    </div>
  );
}

function PickerFromAnywhere() {
  const [picker] = useState(createFileInputController);
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <div className="space-y-3">
      <FilePicker controller={picker} accept="image/*" multiple onSelect={(files) => setPicked(files.map((file) => file.name))} />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => picker.open()}>
          Toolbar button
        </Button>
        <Button variant="ghost" size="sm" onClick={() => picker.open()}>
          Another place
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">{picked.length ? picked.join(', ') : 'No images picked yet.'}</p>
    </div>
  );
}

function Controller() {
  const [controller] = useState(createFileInputController);
  return (
    <div className="grid max-w-md gap-3">
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => controller.open()}>
          Choose files
        </Button>
        <Button variant="ghost" size="sm" onClick={() => controller.clear()}>
          Clear
        </Button>
      </div>
      <FileInput multiple controller={controller}>
        <Files />
      </FileInput>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'FileInput',
  description:
    'Holds the files someone chooses, drops or pastes and checks them. `FileTrigger` is the button that only hands picked files over.',
  covers: [
    'FileInput',
    'FileInputTrigger',
    'FileInputDropzone',
    'FileInputList',
    'FileInputItem',
    'FileInputItemRemove',
    'FilePicker',
    'FileTrigger',
    'createFileInputController',
    'formatFileSize',
  ],
  stories: [
    { name: 'Drop zone and list', render: Dropzone },
    { name: 'Accepted types and limits', description: 'Rejected files come with their reasons.', render: Limits },
    { name: 'Upload button', description: 'One file, shown beside the trigger and submitted under `name`.', render: UploadButton },
    {
      name: 'FileTrigger',
      description: 'Keeps nothing: each pick goes to `onSelect`, so the same file can be picked twice.',
      render: PickAndHandOver,
    },
    {
      name: 'FilePicker',
      description: 'No button of its own: a controller opens it from a menu item or any other handler.',
      render: PickerFromAnywhere,
    },
    { name: 'Controller', description: 'Open the picker or clear the files from outside.', render: Controller },
  ],
});
