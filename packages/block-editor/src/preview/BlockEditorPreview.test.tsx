import { expect, it } from 'bun:test';
import { render, screen } from '@testing-library/react';
import { BlockEditorPreview } from './BlockEditorPreview';

it('renders serialized documents and follows replacements without a host or QueryClient', async () => {
  const body = (text: string) => JSON.stringify({
    type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
  });
  const view = render(<BlockEditorPreview content={body('First')} label="Preview" />);
  const preview = await screen.findByRole('textbox', { name: 'Preview' });
  expect(preview).toHaveAttribute('aria-readonly', 'true');
  expect(preview).toHaveAttribute('contenteditable', 'false');
  expect(preview).toHaveTextContent(/^First$/);
  view.rerender(<BlockEditorPreview content={body('Second')} label="Preview" />);
  expect(await screen.findByText('Second')).toBeInTheDocument();
});
