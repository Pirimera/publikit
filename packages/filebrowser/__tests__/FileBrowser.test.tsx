import { afterEach, describe, expect, it, vi } from 'bun:test';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import axe from 'axe-core';
import {
  FileBrowser,
  FileBrowserBreadcrumb,
  FileBrowserConfirm,
  FileBrowserList,
  type FileBrowserCrumb,
  type FileBrowserItem,
  type FileBrowserProps,
} from '../src';

/** Lets UI SDK parts bind their roving focus and controlled values. */
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

afterEach(() => {
  cleanup();
});

const ITEMS: FileBrowserItem[] = [
  { id: 'reports', parentId: 'root', kind: 'folder', name: 'Reports' },
  { id: 'archive', parentId: 'root', kind: 'folder', name: 'Archive' },
  {
    id: 'handbook',
    parentId: 'root',
    kind: 'file',
    name: 'Handbook.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 2048,
    updatedAt: '2026-12-03T10:00:00Z',
  },
  { id: 'budget', parentId: 'root', kind: 'file', name: 'Budget.xlsx', badge: 'Linked' },
];

const ROOT: FileBrowserCrumb[] = [{ id: 'root', name: 'My files' }];

type Props = Partial<Omit<FileBrowserProps, 'children'>> & { confirmDisabled?: boolean; maxItems?: number };

function renderBrowser({ confirmDisabled, maxItems, ...props }: Props = {}) {
  const handlers = { onNavigate: vi.fn(), onSelect: vi.fn(), onConfirm: vi.fn() };
  const view = render(
    <FileBrowser mode="pick-file" items={ITEMS} breadcrumbs={ROOT} selectedId={null} confirmDisabled={confirmDisabled} {...handlers} {...props}>
      <FileBrowserBreadcrumb maxItems={maxItems} />
      <FileBrowserList />
      <FileBrowserConfirm />
    </FileBrowser>,
  );
  return { ...view, ...handlers };
}

async function expectNoSeriousViolations(container: HTMLElement) {
  const results = await axe.run(container, { rules: { region: { enabled: false } } });
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious).toEqual([]);
}

describe('FileBrowser', () => {
  it('lists the folder as one listbox with a breadcrumb and a confirm button', async () => {
    renderBrowser();
    await act(settle);

    expect(screen.getByRole('navigation', { name: 'Folder path' })).toBeInTheDocument();
    const list = screen.getByRole('listbox', { name: 'Folder contents' });
    expect(within(list).getAllByRole('option')).toHaveLength(4);
    expect(screen.getByRole('option', { name: /Handbook\.pdf/ })).toHaveTextContent('2 KB');
    expect(screen.getByRole('option', { name: /Budget\.xlsx/ })).toHaveTextContent('Linked');
    expect(screen.getByRole('button', { name: 'Select' })).toBeDisabled();
  });

  it('formats size and date in the given locale', async () => {
    renderBrowser({ locale: 'tr' });
    await act(settle);
    const date = new Intl.DateTimeFormat('tr', { dateStyle: 'medium' }).format(new Date('2026-12-03T10:00:00Z'));
    expect(screen.getByRole('option', { name: /Handbook\.pdf/ })).toHaveTextContent(date);
  });

  it('lists only folders in pick-folder mode', async () => {
    renderBrowser({ mode: 'pick-folder' });
    await act(settle);
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Reports', 'Archive']);
  });

  it('opens a folder once on press or Enter, and selects files', async () => {
    const { onNavigate, onSelect } = renderBrowser();
    await act(settle);

    fireEvent.click(screen.getByRole('option', { name: 'Reports' }));
    await act(settle);
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(onNavigate).toHaveBeenCalledWith('reports');
    expect(onSelect).not.toHaveBeenCalled();

    const archive = screen.getByRole('option', { name: 'Archive' });
    act(() => archive.focus());
    fireEvent.keyDown(archive, { key: 'Enter' });
    await act(settle);
    expect(onNavigate).toHaveBeenCalledTimes(2);
    expect(onNavigate).toHaveBeenLastCalledWith('archive');

    fireEvent.click(screen.getByRole('option', { name: /Handbook\.pdf/ }));
    await act(settle);
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'handbook' }));
  });

  it('opens and selects a folder in pick-folder mode', async () => {
    const { onNavigate, onSelect } = renderBrowser({ mode: 'pick-folder', selectedId: 'root' });
    await act(settle);
    fireEvent.click(screen.getByRole('option', { name: 'Reports' }));
    await act(settle);
    expect(onNavigate).toHaveBeenCalledWith('reports');
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'reports' }));
    expect(screen.getByRole('button', { name: 'Select' })).toBeEnabled();
  });

  it('only moves focus on arrow keys', async () => {
    const { onNavigate, onSelect } = renderBrowser();
    await act(settle);
    const first = screen.getByRole('option', { name: 'Reports' });
    act(() => first.focus());
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    await act(settle);
    expect(screen.getByRole('option', { name: 'Archive' })).toHaveFocus();
    expect(onNavigate).not.toHaveBeenCalled();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('confirms the selected file on Enter, a double click or the confirm button', async () => {
    const { onConfirm } = renderBrowser({ selectedId: 'handbook' });
    await act(settle);

    const file = screen.getByRole('option', { name: /Handbook\.pdf/ });
    expect(file).toHaveAttribute('aria-selected', 'true');
    act(() => file.focus());
    fireEvent.keyDown(file, { key: 'Enter' });
    expect(onConfirm).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'handbook' }));

    fireEvent.doubleClick(screen.getByRole('option', { name: /Budget\.xlsx/ }));
    expect(onConfirm).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'budget' }));

    const confirm = screen.getByRole('button', { name: 'Select' });
    expect(confirm).toBeEnabled();
    fireEvent.click(confirm);
    expect(onConfirm).toHaveBeenLastCalledWith();
  });

  it('does not confirm a file Enter has only just selected', async () => {
    const { onConfirm, onSelect } = renderBrowser();
    await act(settle);
    const file = screen.getByRole('option', { name: /Handbook\.pdf/ });
    act(() => file.focus());
    fireEvent.keyDown(file, { key: 'Enter' });
    await act(settle);
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'handbook' }));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('keeps the list visible but read-only while busy', async () => {
    const { onNavigate, onSelect, onConfirm } = renderBrowser({
      selectedId: 'handbook',
      busy: true,
      labels: { busy: 'Importing…' },
    });
    await act(settle);

    const list = screen.getByRole('listbox');
    expect(list).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(screen.getByRole('option', { name: 'Reports' }));
    fireEvent.click(screen.getByRole('option', { name: /Budget\.xlsx/ }));
    fireEvent.doubleClick(screen.getByRole('option', { name: /Handbook\.pdf/ }));
    await act(settle);
    expect(onNavigate).not.toHaveBeenCalled();
    expect(onSelect).not.toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Importing…' })).toBeDisabled();
  });

  it('shows placeholders while loading and a message when the folder is empty', async () => {
    renderBrowser({ loading: true, items: [] });
    await act(settle);
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Select' })).toBeDisabled();
    cleanup();

    renderBrowser({ items: [] });
    await act(settle);
    expect(screen.getByText('This folder is empty')).toBeInTheDocument();
  });

  it('lets the host disable confirm', async () => {
    renderBrowser({ selectedId: 'handbook', confirmDisabled: true });
    await act(settle);
    expect(screen.getByRole('button', { name: 'Select' })).toBeDisabled();
  });

  it('navigates from a crumb and marks the open folder', async () => {
    const { onNavigate } = renderBrowser({ breadcrumbs: [...ROOT, { id: 'reports', name: 'Reports' }] });
    await act(settle);
    const nav = screen.getByRole('navigation', { name: 'Folder path' });
    expect(within(nav).getByText('Reports')).toHaveAttribute('aria-current', 'location');
    fireEvent.click(within(nav).getByRole('button', { name: 'My files' }));
    expect(onNavigate).toHaveBeenCalledWith('root');
  });

  it('collapses a long path behind a button that reveals it and keeps focus', async () => {
    const path: FileBrowserCrumb[] = [
      ...ROOT,
      { id: 'a', name: 'Reports' },
      { id: 'b', name: '2026' },
      { id: 'c', name: 'Regional' },
      { id: 'd', name: 'Approved' },
    ];
    renderBrowser({ breadcrumbs: path, maxItems: 3 });
    await act(settle);
    const nav = screen.getByRole('navigation', { name: 'Folder path' });
    expect(within(nav).queryByText('Reports')).not.toBeInTheDocument();
    expect(within(nav).queryByText('2026')).not.toBeInTheDocument();
    expect(within(nav).getByText('Regional')).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole('button', { name: 'Show full path' }));
    await act(settle);
    const revealed = within(nav).getByRole('button', { name: 'Reports' });
    expect(revealed).toHaveFocus();
    expect(within(nav).getByText('2026')).toBeInTheDocument();
  });

  it.each(['missing', 'handbook', 'root'])('rejects stale, file or ancestor folder id %s', async (id) => {
    renderBrowser({
      mode: 'pick-folder',
      breadcrumbs: [...ROOT, { id: 'elsewhere', name: 'Elsewhere' }],
      selectedId: id,
    });
    await act(settle);
    expect(screen.getByRole('button', { name: 'Select' })).toBeDisabled();
  });

  it('allows a listed folder or the open folder as a destination', async () => {
    renderBrowser({ mode: 'pick-folder', selectedId: 'reports' });
    await act(settle);
    expect(screen.getByRole('button', { name: 'Select' })).toBeEnabled();
    cleanup();
    renderBrowser({ mode: 'pick-folder', selectedId: 'root', items: [] });
    await act(settle);
    expect(screen.getByRole('button', { name: 'Select' })).toBeEnabled();
  });

  it('applies the host confirmation condition to Enter and double click too', async () => {
    const { onConfirm } = renderBrowser({ selectedId: 'handbook', confirmDisabled: true });
    await act(settle);
    const file = screen.getByRole('option', { name: /Handbook/ });
    act(() => file.focus());
    fireEvent.keyDown(file, { key: 'Enter' });
    fireEvent.doubleClick(screen.getByRole('option', { name: /Budget/ }));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('never confirms or navigates again from key repeat', async () => {
    const { onConfirm, onNavigate } = renderBrowser({ selectedId: 'handbook' });
    await act(settle);
    for (const name of [/Handbook/, /Reports/]) {
      const row = screen.getByRole('option', { name });
      act(() => row.focus());
      fireEvent.keyDown(row, { key: 'Enter', repeat: true });
    }
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('moves focus through loading to a new folder without stealing it from another control', async () => {
    const view = renderBrowser();
    await act(settle);
    const reports = screen.getByRole('option', { name: 'Reports' });
    act(() => reports.focus());
    fireEvent.keyDown(reports, { key: 'Enter' });
    const next = (loading: boolean) => (
      <FileBrowser mode="pick-file" items={[{ ...ITEMS[2], parentId: 'reports' }]}
        breadcrumbs={[...ROOT, { id: 'reports', name: 'Reports' }]} selectedId={null} loading={loading}
        onNavigate={view.onNavigate} onConfirm={view.onConfirm} onSelect={view.onSelect}>
        <FileBrowserBreadcrumb />
        <FileBrowserList />
        <FileBrowserConfirm />
      </FileBrowser>
    );
    view.rerender(next(true));
    expect(screen.getByRole('status')).toHaveFocus();
    view.rerender(next(false));
    await act(settle);
    expect(screen.getByRole('option', { name: /Handbook/ })).toHaveFocus();
    const back = screen.getByRole('button', { name: 'My files' });
    act(() => back.focus());
    view.rerender(next(false));
    expect(back).toHaveFocus();
  });

  it('does not expand a busy path or collide with a real ellipsis id', async () => {
    const path = [...ROOT, { id: 'a', name: 'A' }, { id: 'ellipsis', name: 'B' }, { id: 'c', name: 'C' }];
    renderBrowser({ busy: true, breadcrumbs: path, maxItems: 3 });
    await act(settle);
    expect(screen.getByRole('button', { name: 'Show full path' })).toBeDisabled();
  });

  it('throws when a part is used outside the root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<FileBrowserList />)).toThrow('<FileBrowserList> must be used inside <FileBrowser>.');
    vi.restoreAllMocks();
  });

  it('has no serious axe violations', async () => {
    const { container } = renderBrowser({ selectedId: 'handbook', breadcrumbs: [...ROOT, { id: 'reports', name: 'Reports' }] });
    await act(settle);
    await expectNoSeriousViolations(container);
  });
});
