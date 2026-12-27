import { afterEach, describe, expect, it, vi } from 'bun:test';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import {
  ActivityComment,
  ActivityCommentAction,
  ActivityCommentActions,
  ActivityCommentAuthor,
  ActivityCommentAvatar,
  ActivityCommentBody,
  ActivityCommentContent,
  ActivityCommentHeader,
  ActivityCommentThread,
  ActivityCommentTime,
  ActivityEventItem,
  ActivityEventRun,
  ActivityLabelsProvider,
  ActivityTimelineDay,
  ActivityTimelineLoadMore,
  ActivityTimeline,
  ActivityTimelineBody,
  ActivityTimelineEmpty,
  ActivityTimelineEntry,
  ActivityTimelineError,
  ActivityTimelineFilters,
  ActivityTimelineHeader,
  ActivityTimelineList,
  ActivityTimelineLoading,
  ActivityTimelineTitle,
  type ActivityLabels,
} from '../src';

const LABELS: Partial<ActivityLabels> = {
  title: 'Etkinlik',
  filterAll: 'Tümü',
  filterComments: 'Yorumlar',
  filterActivity: 'Olaylar',
  emptyComments: 'Yorum yok',
  loadError: 'Yüklenemedi',
  retry: 'Tekrar dene',
};

afterEach(() => {
  cleanup();
});

function renderTimeline(onFilterChange = vi.fn()) {
  render(
    <ActivityLabelsProvider labels={LABELS}>
      <ActivityTimeline layout="inline">
        <ActivityTimelineHeader>
          <ActivityTimelineTitle count={2} />
          <ActivityTimelineFilters value="all" onValueChange={onFilterChange} />
        </ActivityTimelineHeader>
        <ActivityTimelineBody>
          <ActivityTimelineList>
            <ActivityTimelineEntry>
              <ActivityComment>
                <ActivityCommentAvatar actor={{ name: 'Ada Yılmaz' }} />
                <ActivityCommentContent>
                  <ActivityCommentHeader>
                    <ActivityCommentAuthor>Ada Yılmaz</ActivityCommentAuthor>
                    <ActivityCommentTime dateTime="2026-12-03T10:00:00Z">5 dk önce</ActivityCommentTime>
                  </ActivityCommentHeader>
                  <ActivityCommentBody>Başlığa konum ekleyelim.</ActivityCommentBody>
                  <ActivityCommentActions>
                    <ActivityCommentAction icon={null} label="Yanıtla" />
                  </ActivityCommentActions>
                  <ActivityCommentThread>
                    <ActivityComment>
                      <ActivityCommentContent>
                        <ActivityCommentHeader>
                          <ActivityCommentAuthor>Grace</ActivityCommentAuthor>
                        </ActivityCommentHeader>
                      </ActivityCommentContent>
                    </ActivityComment>
                  </ActivityCommentThread>
                </ActivityCommentContent>
              </ActivityComment>
            </ActivityTimelineEntry>
            <ActivityTimelineEntry>
              <ActivityEventItem action="Yayınlandı" time="2 dk önce" />
            </ActivityTimelineEntry>
          </ActivityTimelineList>
        </ActivityTimelineBody>
      </ActivityTimeline>
    </ActivityLabelsProvider>,
  );
}

describe('ActivityTimeline', () => {
  it('names each event by its row title and describes it by its time', () => {
    renderTimeline();

    const list = screen.getByRole('list', { name: 'Etkinlik' });
    const [comment, event] = screen.getAllByRole('listitem');

    expect(list).toContainElement(comment);
    expect(comment).toHaveAccessibleName('Ada Yılmaz');
    expect(comment).toHaveAccessibleDescription('5 dk önce');
    expect(event).toHaveAccessibleName('Yayınlandı');
    expect(screen.getByText('5 dk önce')).toHaveAttribute('datetime', '2026-12-03T10:00:00Z');
  });

  it('gives the events one tab stop and moves between them with arrow keys', () => {
    renderTimeline();
    const [comment, event] = screen.getAllByRole('listitem');

    expect(comment).toHaveAttribute('tabindex', '0');
    expect(event).toHaveAttribute('tabindex', '-1');

    act(() => comment.focus());
    fireEvent.keyDown(comment, { key: 'ArrowDown' });
    expect(event).toHaveFocus();

    const reply = screen.getByRole('button', { name: 'Yanıtla' });
    act(() => reply.focus());
    fireEvent.keyDown(reply, { key: 'ArrowDown' });
    expect(reply).toHaveFocus();
  });

  it('shows the title with its count', () => {
    renderTimeline();
    expect(screen.getByText('Etkinlik')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('filters are a single-choice group that reports the picked filter', () => {
    const onFilterChange = vi.fn();
    renderTimeline(onFilterChange);

    expect(screen.getByRole('button', { name: 'Tümü' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Yorumlar' }));
    expect(onFilterChange).toHaveBeenCalledWith('comments');

    fireEvent.click(screen.getByRole('button', { name: 'Tümü' }));
    expect(onFilterChange).not.toHaveBeenCalledWith('');
  });

  it('writes each filter count into its name', () => {
    render(
      <ActivityLabelsProvider labels={LABELS}>
        <ActivityTimelineFilters value="all" onValueChange={() => undefined} counts={{ all: 5, comments: 2 }} />
      </ActivityLabelsProvider>,
    );
    expect(screen.getByRole('button', { name: 'Tümü 5' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Yorumlar 2' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Olaylar' })).toBeInTheDocument();
  });
});

describe('ActivityEventItem', () => {
  it('reads as one line and marks its tone, with an icon override', () => {
    render(
      <ActivityTimelineList>
        <ActivityTimelineEntry>
          <ActivityEventItem
            action="Atandı"
            actorName="Ayşe"
            time="10:00"
            tone="status"
            icon={<svg data-testid="custom-icon" />}
          />
        </ActivityTimelineEntry>
      </ActivityTimelineList>,
    );
    const entry = screen.getByRole('listitem', { name: 'Atandı by Ayşe' });
    expect(entry.querySelector('[data-tone="status"]')).not.toBeNull();
    expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
  });

  it('reads a field change as "from … to …"', () => {
    render(<ActivityEventItem action="Status changed" time="10:00" from="Draft" to="Review" />);
    expect(screen.getByText('Draft').previousSibling).toHaveTextContent('from');
    expect(screen.getByText('Review').previousSibling).toHaveTextContent('to');
  });
});

describe('ActivityEventRun and ActivityTimelineDay', () => {
  it('names the entry by the folded count, opens on Show, and keeps the day out of the name', () => {
    const onExpand = vi.fn();
    render(
      <ActivityLabelsProvider labels={{ hiddenEvents: (count) => `${count} olay daha`, showEvents: 'Göster' }}>
        <ActivityTimelineList>
          <ActivityTimelineEntry>
            <ActivityTimelineDay>Bugün</ActivityTimelineDay>
            <ActivityEventRun count={4} onExpand={onExpand} />
          </ActivityTimelineEntry>
        </ActivityTimelineList>
      </ActivityLabelsProvider>,
    );
    expect(screen.getByRole('listitem', { name: '4 olay daha' })).toHaveTextContent('Bugün');
    fireEvent.click(screen.getByRole('button', { name: 'Göster' }));
    expect(onExpand).toHaveBeenCalledOnce();
  });
});

describe('ActivityTimelineLoadMore', () => {
  it('loads on click and stays focusable but inert while loading', () => {
    const onLoad = vi.fn();
    const { rerender } = render(<ActivityTimelineLoadMore onLoad={onLoad} />);
    fireEvent.click(screen.getByRole('button', { name: 'Load older' }));
    expect(onLoad).toHaveBeenCalledOnce();

    rerender(<ActivityTimelineLoadMore onLoad={onLoad} loading />);
    const button = screen.getByRole('button', { name: 'Load older' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(button);
    expect(onLoad).toHaveBeenCalledOnce();
  });
});

describe('timeline states', () => {
  it('empty follows the filter, and children win', () => {
    render(
      <ActivityLabelsProvider labels={LABELS}>
        <ActivityTimelineEmpty filter="comments" />
        <ActivityTimelineEmpty>Önce kaydedin</ActivityTimelineEmpty>
      </ActivityLabelsProvider>,
    );
    expect(screen.getByText('Yorum yok')).toBeInTheDocument();
    expect(screen.getByText('Önce kaydedin')).toBeInTheDocument();
  });

  it('loading announces itself', () => {
    render(<ActivityTimelineLoading />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
  });

  it('error is an alert with a retry button', () => {
    const onRetry = vi.fn();
    render(
      <ActivityLabelsProvider labels={LABELS}>
        <ActivityTimelineError onRetry={onRetry} />
      </ActivityLabelsProvider>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Yüklenemedi');
    fireEvent.click(screen.getByRole('button', { name: 'Tekrar dene' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('ActivityLabelsProvider', () => {
  it('a nested provider overrides only its own keys', () => {
    render(
      <ActivityLabelsProvider labels={LABELS}>
        <ActivityLabelsProvider labels={{ emptyComments: 'Henüz yanıt yok' }}>
          <ActivityTimelineEmpty filter="comments" />
          <ActivityTimelineError />
        </ActivityLabelsProvider>
      </ActivityLabelsProvider>,
    );
    expect(screen.getByText('Henüz yanıt yok')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Yüklenemedi');
  });
});
