import { Download, FileSpreadsheet, FileText, Film, Paperclip, RotateCw, Upload, X } from 'lucide-react';
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from '@publikit/ui';
import { defineDemo, placeholderImage } from '../../kit';

const SIZES = ['default', 'sm', 'xs'] as const;
const STATES = [
  { state: 'idle', description: 'Drop a file or browse' },
  { state: 'uploading', description: 'Uploading… 42%' },
  { state: 'processing', description: 'Scanning for viruses…' },
  { state: 'error', description: 'Upload failed. File is too large.' },
  { state: 'done', description: 'PDF · 2.4 MB' },
] as const;

function Sizes() {
  return (
    <div className="flex flex-wrap items-start gap-4">
      {SIZES.map((size) => (
        <Attachment key={size} size={size}>
          <AttachmentMedia>
            <FileText />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>budget-2027.pdf ({size})</AttachmentTitle>
            <AttachmentDescription>PDF · 2.4 MB</AttachmentDescription>
          </AttachmentContent>
          <AttachmentActions>
            <AttachmentAction aria-label="Remove budget-2027.pdf">
              <X />
            </AttachmentAction>
          </AttachmentActions>
        </Attachment>
      ))}
    </div>
  );
}

function States() {
  return (
    <div className="flex flex-wrap items-start gap-4">
      {STATES.map(({ state, description }) => (
        <Attachment key={state} state={state}>
          <AttachmentMedia>{state === 'idle' ? <Upload /> : <FileText />}</AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>{state === 'idle' ? 'Add a file' : `report.pdf (${state})`}</AttachmentTitle>
            <AttachmentDescription>{description}</AttachmentDescription>
          </AttachmentContent>
          {state === 'error' ? (
            <AttachmentActions>
              <AttachmentAction aria-label="Retry upload">
                <RotateCw />
              </AttachmentAction>
            </AttachmentActions>
          ) : null}
        </Attachment>
      ))}
    </div>
  );
}

function Vertical() {
  return (
    <div className="flex flex-wrap items-start gap-4">
      {SIZES.map((size, index) => (
        <Attachment key={size} orientation="vertical" size={size}>
          <AttachmentMedia variant="image">
            <img src={placeholderImage(240, 240, size, 200 + index * 40)} alt="" />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>council-{index + 1}.jpg</AttachmentTitle>
            <AttachmentDescription>JPG · 1.1 MB</AttachmentDescription>
          </AttachmentContent>
          <AttachmentActions>
            <AttachmentAction variant="secondary" aria-label={`Remove council-${index + 1}.jpg`}>
              <X />
            </AttachmentAction>
          </AttachmentActions>
        </Attachment>
      ))}
      <Attachment orientation="vertical">
        <AttachmentMedia>
          <Film />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>interview.mp4</AttachmentTitle>
          <AttachmentDescription>MP4 · 84 MB</AttachmentDescription>
        </AttachmentContent>
      </Attachment>
      <Attachment orientation="vertical" state="uploading">
        <AttachmentMedia variant="image">
          <img src={placeholderImage(240, 240, 'uploading', 20)} alt="" />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>skyline.jpg</AttachmentTitle>
          <AttachmentDescription>Uploading…</AttachmentDescription>
        </AttachmentContent>
      </Attachment>
    </div>
  );
}

function MediaVariants() {
  return (
    <div className="flex flex-wrap items-start gap-4">
      <Attachment>
        <AttachmentMedia variant="icon">
          <FileSpreadsheet />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>circulation.xlsx</AttachmentTitle>
          <AttachmentDescription>Icon media</AttachmentDescription>
        </AttachmentContent>
      </Attachment>
      <Attachment>
        <AttachmentMedia variant="image">
          <img src={placeholderImage(80, 80, 'IMG', 320)} alt="" />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>cover.png</AttachmentTitle>
          <AttachmentDescription>Image media</AttachmentDescription>
        </AttachmentContent>
      </Attachment>
      <Attachment>
        <AttachmentMedia variant="image">
          <img src={placeholderImage(80, 80, 'IMG', 100)} alt="Cover thumbnail" />
        </AttachmentMedia>
      </Attachment>
      <Attachment>
        <AttachmentContent>
          <AttachmentTitle>notes.txt</AttachmentTitle>
          <AttachmentDescription>No media</AttachmentDescription>
        </AttachmentContent>
      </Attachment>
    </div>
  );
}

function Clickable() {
  return (
    <div className="flex flex-wrap items-start gap-4">
      <Attachment>
        <AttachmentMedia>
          <FileText />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>Open as a button</AttachmentTitle>
          <AttachmentDescription>The trigger covers the whole card</AttachmentDescription>
        </AttachmentContent>
        <AttachmentTrigger aria-label="Preview contract.pdf" />
        <AttachmentActions>
          <AttachmentAction aria-label="Download contract.pdf">
            <Download />
          </AttachmentAction>
          <AttachmentAction aria-label="Remove contract.pdf">
            <X />
          </AttachmentAction>
        </AttachmentActions>
      </Attachment>
      <Attachment>
        <AttachmentMedia>
          <Paperclip />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>Open as a link</AttachmentTitle>
          <AttachmentDescription>`render` swaps the button for an anchor</AttachmentDescription>
        </AttachmentContent>
        <AttachmentTrigger render={<a href="#press-release" aria-label="Open press-release.docx" />} />
      </Attachment>
    </div>
  );
}

function LongNames() {
  return (
    <div className="grid w-64 gap-3">
      <Attachment>
        <AttachmentMedia>
          <FileText />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>2026-11-municipal-budget-committee-minutes-final-v3-signed.pdf</AttachmentTitle>
          <AttachmentDescription>
            Shared by the city desk on 12 November 2026 · PDF · 18.2 MB
          </AttachmentDescription>
        </AttachmentContent>
        <AttachmentActions>
          <AttachmentAction aria-label="Remove file">
            <X />
          </AttachmentAction>
        </AttachmentActions>
      </Attachment>
    </div>
  );
}

const FILES = ['brief.pdf', 'quotes.docx', 'map.png', 'timeline.xlsx', 'audio.mp3', 'contacts.csv', 'draft-2.docx'];

function Group() {
  return (
    <div className="max-w-xl space-y-6">
      <AttachmentGroup aria-label="Attached files">
        {FILES.map((file) => (
          <Attachment key={file} size="sm">
            <AttachmentMedia>
              <FileText />
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>{file}</AttachmentTitle>
              <AttachmentDescription>340 KB</AttachmentDescription>
            </AttachmentContent>
            <AttachmentActions>
              <AttachmentAction aria-label={`Remove ${file}`}>
                <X />
              </AttachmentAction>
            </AttachmentActions>
          </Attachment>
        ))}
      </AttachmentGroup>
      <AttachmentGroup role="group" tabIndex={0} aria-label="Attached photos">
        {FILES.map((file, index) => (
          <Attachment key={file} orientation="vertical">
            <AttachmentMedia variant="image">
              <img src={placeholderImage(160, 160, `${index + 1}`, index * 45)} alt={`Photo ${index + 1}`} />
            </AttachmentMedia>
          </Attachment>
        ))}
      </AttachmentGroup>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Attachment',
  description: 'A file chip for composers and messages: media, name, upload state and actions.',
  covers: [
    'Attachment',
    'AttachmentGroup',
    'AttachmentMedia',
    'AttachmentContent',
    'AttachmentTitle',
    'AttachmentDescription',
    'AttachmentActions',
    'AttachmentAction',
    'AttachmentTrigger',
  ],
  stories: [
    { name: 'Sizes', render: Sizes },
    { name: 'States', description: 'idle, uploading, processing, error and done.', render: States },
    {
      name: 'Vertical',
      description: 'The three sizes with image media, then icon media and an upload in progress.',
      render: Vertical,
    },
    { name: 'Media variants', description: 'Icon, image, media only and content only.', render: MediaVariants },
    {
      name: 'Clickable',
      description: '`AttachmentTrigger` makes the card one target; the actions stay above it.',
      render: Clickable,
    },
    { name: 'Long names', description: 'Title and description truncate in a 16rem column.', render: LongNames },
    { name: 'Group', description: 'A horizontally scrolling row of attachments.', render: Group },
  ],
});
