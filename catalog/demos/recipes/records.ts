export interface RecordItem {
  id: string;
  label: string;
  detail: string;
  stage: 'queued' | 'ready';
}

export const records: RecordItem[] = [
  { id: 'copy', label: 'Review copy', detail: 'Check names and captions.', stage: 'queued' },
  { id: 'art', label: 'Choose artwork', detail: 'Select the cover image.', stage: 'ready' },
  { id: 'links', label: 'Check links', detail: 'Verify each reference.', stage: 'queued' },
];
