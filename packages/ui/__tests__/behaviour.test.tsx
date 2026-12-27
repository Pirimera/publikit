import { afterEach, describe, expect, it, vi } from 'bun:test';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { StrictMode, useEffect, useState } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import {
  ActionToolbar,
  Badge,
  BlurImage,
  Button,
  Carousel,
  CarouselContent,
  CarouselItem,
  CatalogCard,
  DatePicker,
  ExpandableDrawer,
  FloatingToolbar,
  InfoTooltip,
  Kbd,
  KbdGroup,
  LiveTimestamp,
  LoadingState,
  ProgressRing,
  QuickActionsBar,
  Rating,
  ReactionChips,
  ReactionPicker,
  TrayBar,
  UiLabelsProvider,
  WorkItemCard,
  useUiLabels,
} from '../src';
import { DEFAULT_UI_LABELS } from '../src/labels/ui-labels-context';

const Icon = ({ className }: { className?: string }) => <svg className={className} />;

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
});

/** Renders on the server, hydrates the result, and returns what React complained about. */
async function hydrate(node: React.ReactNode, beforeHydration?: () => void) {
  const container = document.createElement('div');
  const doc = globalThis.document;
  vi.stubGlobal('document', undefined);
  let html: string;
  try {
    html = renderToString(node);
  } finally {
    vi.stubGlobal('document', doc);
  }
  container.innerHTML = html;
  document.body.append(container);
  beforeHydration?.();
  const errors: string[] = [];
  const log = vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => { errors.push(args.map(String).join(' ')); });
  const root = await act(() => hydrateRoot(container, node, { onRecoverableError: (error) => errors.push(String(error)) }));
  await act(settle);
  log.mockRestore();
  const result = { errors, html: container.innerHTML, server: html };
  act(() => root.unmount());
  container.remove();
  return result;
}

describe('BlurImage', () => {
  it('starts over with each source', () => {
    const { rerender } = render(<BlurImage src="/broken.png" alt="Photo" fallback="No photo" />);
    fireEvent.error(screen.getByAltText('Photo'));
    expect(screen.getByText('No photo')).toBeInTheDocument();
    rerender(<BlurImage src="/good.png" lqipSrc="/small.png" alt="Photo" fallback="No photo" />);
    fireEvent.load(screen.getByAltText('Photo'));
    expect(document.querySelector('[data-slot="blur-image"]')).toHaveAttribute('data-loaded', 'true');
    rerender(<BlurImage src="/next.png" lqipSrc="/small.png" alt="Photo" fallback="No photo" />);
    expect(document.querySelector('[data-slot="blur-image"]')).toHaveAttribute('data-loaded', 'false');
  });

  it('shows an image that finished before React attached', () => {
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
    vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(640);
    vi.spyOn(HTMLImageElement.prototype, 'currentSrc', 'get').mockReturnValue('/good.png');
    render(<BlurImage src="/good.png" lqipSrc="/small.png" alt="Photo" />);
    expect(screen.getByAltText('Photo')).toHaveClass('opacity-100');
    vi.restoreAllMocks();
  });
});

describe('server rendering', () => {
  it.each([
    ['en-US', 'Oct 11 - 17, 2026'],
    ['tr', 'Oct 12 - 18, 2026'],
  ])('hydrates a week before adopting the %s page calendar', async (lang, expected) => {
    const previous = document.documentElement.lang;
    try {
      const { errors, html } = await hydrate(
        <DatePicker granularity="week" value={new Date(2026, 9, 14)} onChange={() => undefined} />,
        () => { document.documentElement.lang = lang; },
      );
      expect(errors).toEqual([]);
      expect(html).toContain(expected);
    } finally {
      document.documentElement.lang = previous;
    }
  });

  it('hydrates a tooltip in running text', async () => {
    const { errors } = await hydrate(<p>Reach <InfoTooltip><p>People who saw it.</p></InfoTooltip></p>);
    expect(errors).toEqual([]);
  });

  it('hydrates a timestamp in running text', async () => {
    const { errors } = await hydrate(<p>Updated <LiveTimestamp date={new Date(Date.now() - 60_000)} /></p>);
    expect(errors).toEqual([]);
  });

  it('hydrates a toolbar whose orientation was saved', async () => {
    const node = <FloatingToolbar storageKey="tools" items={[{ id: 'a', label: 'A', icon: Icon }]} />;
    const { errors, html } = await hydrate(node, () => localStorage.setItem('tools', JSON.stringify({ x: 0, y: 0, orientation: 'vertical' })));
    expect(errors).toEqual([]);
    expect(html).toContain('aria-orientation="vertical"');
  });
});

describe('InfoTooltip', () => {
  it('opens on a tap', async () => {
    render(<InfoTooltip label="About reach">People who saw it.</InfoTooltip>);
    const trigger = screen.getByRole('button', { name: 'About reach' });
    const touch = { pointerType: 'touch', pointerId: 1, button: 0 };
    fireEvent.pointerDown(trigger, touch);
    fireEvent.pointerUp(trigger, touch);
    fireEvent.click(trigger, touch);
    await act(settle);
    expect(document.querySelector('[data-slot="tooltip-content"]')).toHaveAttribute('data-open');
  });
});

describe('labels', () => {
  function Show() {
    const labels = useUiLabels();
    return <p>{labels.close} / {labels.clear}</p>;
  }

  it('keeps the outer provider’s labels in a nested one', () => {
    render(<UiLabelsProvider labels={{ close: 'Kapat', clear: 'Temizle' }}><UiLabelsProvider labels={{ close: 'Bitir' }}><Show /></UiLabelsProvider></UiLabelsProvider>);
    expect(screen.getByText('Bitir / Temizle')).toBeInTheDocument();
  });

  it('does not change the case of a parent’s name', () => {
    expect(DEFAULT_UI_LABELS.sortableTreeMoved({ label: 'Ali', parent: 'İK', level: 2, position: 1, total: 3 })).toBe('Ali: level 2 in İK, position 1 of 3.');
  });

  it('announces a slow action with the host’s words', async () => {
    vi.useFakeTimers();
    render(<UiLabelsProvider labels={{ loading: 'Yükleniyor' }}><Button onClick={() => new Promise(() => undefined)}>Kaydet</Button></UiLabelsProvider>);
    fireEvent.click(screen.getByRole('button'));
    await act(async () => { await vi.advanceTimersByTimeAsync(3000); });
    expect(document.body.textContent).toContain('Yükleniyor');
    expect(document.body.textContent).not.toContain('Loading');
  });
});

describe('ReactionChips', () => {
  it('offers the first reaction', () => {
    render(<ReactionChips reactions={[]} trailing={<ReactionPicker onPick={() => undefined} />} />);
    expect(screen.getByRole('button', { name: 'Add reaction' })).toBeInTheDocument();
  });

  it('closes the picker after a pick', async () => {
    const onPick = vi.fn();
    render(<ReactionPicker onPick={onPick} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add reaction' }));
    await act(settle);
    await userEvent.click(screen.getByRole('button', { name: 'Heart' }));
    await act(settle);
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Add reaction' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('tells who reacted to the keyboard too', async () => {
    render(<ReactionChips reactions={[{ emoji: '👍', count: 2, users: ['Ada', 'Can'] }]} onToggle={() => undefined} />);
    await userEvent.tab();
    await act(settle);
    expect(document.querySelector('[data-slot="tooltip-content"]')).toHaveTextContent('Ada, Can');
  });

  it('tells it on a press where the reaction cannot be toggled', async () => {
    render(<ReactionChips reactions={[{ emoji: '👍', count: 2, users: ['Ada', 'Can'] }]} />);
    await userEvent.click(screen.getByRole('button'));
    await act(settle);
    expect(document.querySelector('[data-slot="tooltip-content"]')).toHaveTextContent('Ada, Can');
  });
});

describe('edge values', () => {
  it('draws no badge for a condition that is off', () => {
    const { container } = render(<><Badge>{false}</Badge><Badge>{''}</Badge><Badge value={Number.NaN} showZero /></>);
    expect(container).toBeEmptyDOMElement();
  });

  it('draws an empty ring for 0 / 0', () => {
    const { container } = render(<ProgressRing value={0 / 0} label="Uploads" />);
    expect(container.innerHTML).not.toContain('NaN');
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });

  it('fills a star by its share', () => {
    const { container } = render(<Rating value={3.1} onValueChange={() => undefined} slots={{ icon: ({ className }) => <i className={className} /> }} />);
    const partial = [...container.querySelectorAll<HTMLElement>('span[style*="width"]')];
    expect(container.querySelectorAll('i.fill-current')).toHaveLength(4);
    expect(partial).toHaveLength(1);
    expect(Number.parseFloat(partial[0]?.style.width ?? '')).toBeCloseTo(10);
  });
});

describe('LoadingState', () => {
  it.each(['grid', 'table', 'list', 'timeline', 'columns', 'spinner'] as const)('says what is loading as text (%s)', (variant) => {
    render(<LoadingState variant={variant} />);
    const status = screen.getByRole('status', { name: DEFAULT_UI_LABELS.loading });
    expect(status).toHaveTextContent(DEFAULT_UI_LABELS.loading);
    expect(status).not.toHaveAttribute('aria-busy');
  });
});

describe('Kbd', () => {
  it('reads left to right, in the tooltip’s own colours', () => {
    render(<div dir="rtl"><KbdGroup data-testid="keys"><Kbd>Ctrl</Kbd><Kbd>K</Kbd></KbdGroup></div>);
    expect(screen.getByTestId('keys')).toHaveAttribute('dir', 'ltr');
    expect(screen.getByText('K').className).not.toContain('tooltip-content');
  });
});

describe('cards with a stretched button', () => {
  it('keeps links in the body above the select button, and takes className', () => {
    const { container } = render(<WorkItemCard title="Fix" className="mine" onSelect={() => undefined}><a href="/x">Spec</a></WorkItemCard>);
    expect(container.firstElementChild).toHaveClass('mine');
    expect(screen.getByRole('link').parentElement?.className).toContain('[&_:is(a,button,input,[role=button])]:z-10');
  });

  it('lets a press on the hover arrow reach the card', () => {
    render(<CatalogCard logo="L" title="Slack" onClick={() => undefined} footerEnd={<b>End</b>} footerHover={<i>Go</i>} />);
    expect(screen.getByText('Go').parentElement).toHaveClass('pointer-events-none');
    expect(screen.getByText('Go').closest('.z-10')).toBeNull();
    expect(screen.getByText('End').parentElement).toHaveClass('z-10');
  });
});

describe('ExpandableDrawer', () => {
  it('keeps what was typed when it expands', async () => {
    const mounted = vi.fn();
    function Body() {
      useEffect(mounted, []);
      return <input aria-label="Title" />;
    }
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined }) as unknown as MediaQueryList);
    render(<ExpandableDrawer open onOpenChange={() => undefined} title="Task" storageKey="t" aside={<p>Activity</p>}><Body /></ExpandableDrawer>);
    await act(settle);
    await userEvent.type(screen.getByLabelText('Title'), 'draft');
    await userEvent.click(screen.getByRole('button', { name: 'Expand' }));
    await act(settle);
    expect(screen.getByRole('button', { name: 'Collapse' })).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('draft');
    expect(mounted).toHaveBeenCalledTimes(1);
  });
});

describe('Carousel', () => {
  it('keeps the slides that stay when one is removed', () => {
    const mounted = vi.fn<(id: string) => void>();
    function Slide({ id }: { id: string }) {
      useEffect(() => mounted(id), [id]);
      return <p>{id}</p>;
    }
    const slides = (ids: string[]) => <Carousel aria-label="Photos"><CarouselContent>{ids.map((id) => <CarouselItem key={id}><Slide id={id} /></CarouselItem>)}</CarouselContent></Carousel>;
    const { rerender } = render(slides(['a', 'b', 'c']));
    rerender(slides(['b', 'c']));
    expect(mounted.mock.calls.map(([id]) => id)).toEqual(['a', 'b', 'c']);
  });
});

describe('toolbars', () => {
  it('does not follow a disabled quick action from the keyboard', () => {
    const followed = vi.fn<(prevented: boolean) => void>();
    render(
      <div onClick={(event) => { followed(event.defaultPrevented); event.preventDefault(); }}>
        <QuickActionsBar
          actions={[{ label: 'New post', href: '/new', icon: Icon, disabled: true }]}
          renderLink={({ href, className, children, ariaLabel }) => <a href={href ?? '#'} className={className} aria-label={ariaLabel}>{children}</a>}
        />
      </div>,
    );
    const link = screen.getByLabelText('New post');
    expect(link).toHaveAttribute('href', '#');
    expect(link).toHaveAttribute('role', 'link');
    expect(link).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(link);
    expect(followed).toHaveBeenCalledWith(true);
  });

  it('names an action toolbar', () => {
    const { rerender } = render(<ActionToolbar items={[{ id: 'a', label: 'Share', icon: Icon }]} />);
    expect(screen.getByRole('toolbar', { name: 'Actions' })).toBeInTheDocument();
    rerender(<ActionToolbar aria-label="Post" items={[{ id: 'a', label: 'Share', icon: Icon }]} />);
    expect(screen.getByRole('toolbar', { name: 'Post' })).toBeInTheDocument();
  });

  it('says which floating tool is on', () => {
    render(<FloatingToolbar items={[{ id: 'a', label: 'Bold', icon: Icon, active: true }, { id: 'b', label: 'Undo', icon: Icon }]} />);
    expect(screen.getByRole('button', { name: 'Bold' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveAttribute('aria-pressed');
  });
});

describe('TrayBar', () => {
  it('names each item’s buttons and keeps the focus in the tray', async () => {
    function Host() {
      const [items, setItems] = useState([{ id: '1', title: 'One' }, { id: '2', title: 'Two' }]);
      return <TrayBar items={items} isOpen onToggleOpen={() => undefined} onRestore={() => undefined} onClear={() => undefined} onRemove={(id) => setItems((all) => all.filter((item) => item.id !== id))} />;
    }
    render(<StrictMode><Host /></StrictMode>);
    expect(screen.getByRole('button', { name: 'Open: One' })).toBeInTheDocument();
    screen.getByRole('button', { name: 'Remove from tray: One' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Remove from tray: Two' })).toHaveFocus();
  });
});