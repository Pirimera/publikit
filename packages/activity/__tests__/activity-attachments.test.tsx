import { createEvent, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'bun:test';
import {
  ActivityCommentAttachments,
  ActivityCommentFile,
  ActivityCommentImage,
  ActivityComposer,
  ActivityComposerAttach,
  ActivityComposerAttachment,
  ActivityComposerAttachments,
  ActivityComposerField,
  ActivityComposerSubmit,
  ActivityComposerToolbar,
} from '../src';

function Harness({ onSubmit, onFilesAdd }: { onSubmit: () => void; onFilesAdd: (files: File[]) => void }) {
  const [value, setValue] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  return (
    <ActivityComposer
      value={value}
      onValueChange={setValue}
      onSubmit={onSubmit}
      hasAttachments={files.length > 0}
      onFilesAdd={(added) => {
        onFilesAdd(added);
        setFiles((current) => [...current, ...added]);
      }}
    >
      <ActivityComposerField placeholder="Add a comment">
        {files.length > 0 ? (
          <ActivityComposerAttachments>
            {files.map((file) => (
              <ActivityComposerAttachment
                key={file.name}
                name={file.name}
                description="1 KB"
                onRemove={() => setFiles((current) => current.filter((f) => f !== file))}
              />
            ))}
          </ActivityComposerAttachments>
        ) : null}
        <ActivityComposerToolbar>
          <ActivityComposerAttach />
          <ActivityComposerSubmit />
        </ActivityComposerToolbar>
      </ActivityComposerField>
    </ActivityComposer>
  );
}

function fileList(files: File[]) {
  return { files, types: ['Files'], dropEffect: 'none' };
}

describe('ActivityComposer attachments', () => {
  it('attaches chosen files and sends a comment with no text', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onFilesAdd = vi.fn();
    const { container } = render(<Harness onSubmit={onSubmit} onFilesAdd={onFilesAdd} />);
    const send = screen.getByRole('button', { name: 'Comment' });
    expect(send).toBeDisabled();

    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('file input missing');
    await user.upload(input, new File(['x'], 'brief.pdf', { type: 'application/pdf' }));

    expect(onFilesAdd).toHaveBeenCalledWith([expect.objectContaining({ name: 'brief.pdf' })]);
    const list = screen.getByRole('list', { name: 'Attachments' });
    expect(within(list).getByText('brief.pdf')).toBeInTheDocument();
    expect(send).toBeEnabled();
    await user.click(send);
    expect(onSubmit).toHaveBeenCalledOnce();

    await user.click(screen.getByRole('button', { name: 'Remove brief.pdf' }));
    expect(screen.queryByRole('list', { name: 'Attachments' })).not.toBeInTheDocument();
    expect(send).toBeDisabled();
  });

  it('takes pasted files and shows a drop target while files are dragged over it', () => {
    const onFilesAdd = vi.fn();
    const { container } = render(<Harness onSubmit={vi.fn()} onFilesAdd={onFilesAdd} />);
    const field = screen.getByRole('textbox', { name: 'Add a comment' });

    const pasted = new File(['x'], 'shot.png', { type: 'image/png' });
    const paste = createEvent.paste(field, { clipboardData: { files: [pasted] } });
    fireEvent(field, paste);
    expect(paste.defaultPrevented).toBe(true);
    expect(onFilesAdd).toHaveBeenLastCalledWith([pasted]);

    const root = container.firstElementChild as HTMLElement;
    fireEvent.dragEnter(root, { dataTransfer: fileList([]) });
    expect(screen.getByText('Drop files to attach')).toBeInTheDocument();
    const dropped = new File(['y'], 'notes.txt', { type: 'text/plain' });
    fireEvent.drop(root, { dataTransfer: fileList([dropped]) });
    expect(onFilesAdd).toHaveBeenLastCalledWith([dropped]);
    expect(screen.queryByText('Drop files to attach')).not.toBeInTheDocument();
  });

  it('shows upload progress and failure on a waiting attachment', () => {
    render(
      <ActivityComposerAttachments>
        <ActivityComposerAttachment name="a.pdf" progress={40} />
        <ActivityComposerAttachment name="b.pdf" failed />
      </ActivityComposerAttachments>,
    );
    expect(screen.getByRole('progressbar', { name: 'Uploading… 40%' })).toBeInTheDocument();
    expect(screen.getByText("Couldn't upload")).toBeInTheDocument();
  });
});

describe('ActivityCommentAttachments', () => {
  it('links ready files and images, and names the ones that cannot open', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(
      <ActivityCommentAttachments>
        <ActivityCommentImage name="photo.png" src="https://cdn.test/photo.png" onOpen={onOpen} />
        <ActivityCommentImage name="gone.png" status="unavailable" />
        <ActivityCommentFile name="brief.pdf" href="https://cdn.test/brief.pdf" description="2 KB" />
        <ActivityCommentFile name="sending.pdf" status="uploading" />
      </ActivityCommentAttachments>,
    );

    await user.click(screen.getByRole('button', { name: 'Open photo.png' }));
    expect(onOpen).toHaveBeenCalledOnce();
    expect(screen.getByRole('link', { name: 'Open brief.pdf' })).toHaveAttribute('href', 'https://cdn.test/brief.pdf');
    expect(screen.getByText('2 KB')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'gone.png' })).toHaveTextContent("Can't open this file");
    expect(screen.queryByRole('link', { name: 'Open sending.pdf' })).not.toBeInTheDocument();
  });
});

it('reports a missing ready URL as unavailable, including the accessible image description', () => {
  render(
    <ActivityCommentAttachments>
      <ActivityCommentImage name="lost.jpg" />
      <ActivityCommentFile name="lost.pdf" href=" " />
    </ActivityCommentAttachments>,
  );
  expect(screen.getAllByText("Can't open this file")).toHaveLength(2);
  expect(screen.getByRole('img', { name: 'lost.jpg' })).toHaveAccessibleDescription("Can't open this file");
  expect(screen.queryByRole('link')).toBeNull();
});

it('never hands a locked composer a file drop and clears the drag state when locked', () => {
  const onFilesAdd = vi.fn();
  const view = (disabled: boolean) => (
    <ActivityComposer value="" onValueChange={vi.fn()} onSubmit={vi.fn()} onFilesAdd={onFilesAdd} disabled={disabled} />
  );
  const { container, rerender } = render(view(false));
  const root = container.firstElementChild as HTMLElement;
  fireEvent.dragEnter(root, { dataTransfer: fileList([]) });
  rerender(view(true));
  const event = createEvent.drop(root, { dataTransfer: fileList([new File(['x'], 'x.txt')]) });
  fireEvent(root, event);
  expect(event.defaultPrevented).toBe(true);
  expect(onFilesAdd).not.toHaveBeenCalled();
  rerender(view(false));
  expect(screen.queryByText('Drop files to attach')).toBeNull();
});
