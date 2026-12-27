import { describe, expect, it, vi } from 'bun:test';
import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { Bell, CloudUpload, Home, Phone } from 'lucide-react';
import type { LiveActivity, LiveActivityPeek } from '@publikit/live-activity';
import { DynamicBarCapsuleContent } from '../src/DynamicBarCapsuleContent';
import { applyDynamicBarPanelMorph } from '../src/panelMorph';
import { dynamicBarViewTone, resolveDynamicBarView, type DynamicBarView } from '../src/view';

async function expectNoSeriousViolations(container: HTMLElement) {
  const results = await axe.run(container, { rules: { region: { enabled: false } } });
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious).toEqual([]);
}

const section = { key: 'home', icon: Home, label: 'Home' };

function renderView(
  view: DynamicBarView,
  extras: {
    open?: boolean;
    activities?: LiveActivity[];
    onPausePeek?: () => void;
    onResumePeek?: () => void;
    onDismissPeek?: (id: string) => void;
  } = {},
) {
  const capsuleRef = createRef<HTMLDivElement>();
  const activities = extras.activities ?? [];
  return render(
    <div ref={capsuleRef}>
      <DynamicBarCapsuleContent
        view={view}
        tone={dynamicBarViewTone(view)}
        section={section}
        capsuleRef={capsuleRef}
        open={extras.open ?? false}
        onOpenChange={() => undefined}
        locale="en"
        activities={activities}
        countdown={null}
        recentPages={[]}
        currentPath="/home"
        onNavigate={() => undefined}
        onDismissPeek={extras.onDismissPeek ?? (() => undefined)}
        onPausePeek={extras.onPausePeek}
        onResumePeek={extras.onResumePeek}
      />
    </div>,
  );
}

describe('DynamicBarCapsuleContent', () => {
  it('holds a peek behind the open panel without announcing it twice', () => {
    const onPausePeek = vi.fn();
    const onResumePeek = vi.fn();
    const peek: LiveActivityPeek = { id: 'm1', icon: Bell, tone: 'primary', title: 'Hidden message' };
    const { container, unmount } = renderView(resolveDynamicBarView(peek, true, []), {
      open: true, onPausePeek, onResumePeek,
    });
    expect(onPausePeek).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[aria-live="polite"]')).toBeEmptyDOMElement();
    unmount();
    expect(onResumePeek).toHaveBeenCalledTimes(1);
  });

  it('starts from the real capsule when positioning flips and shifts the popup', () => {
    const popup = document.createElement('div');
    const capsule = document.createElement('div');
    popup.getBoundingClientRect = () => new DOMRect(8, 12, 304, 220);
    capsule.getBoundingClientRect = () => new DOMRect(240, 232, 64, 28);
    applyDynamicBarPanelMorph(popup, capsule, 'center');
    expect(popup.style.getPropertyValue('--dynamicbar-from-left')).toBe('232px');
    expect(popup.style.getPropertyValue('--dynamicbar-from-top')).toBe('220px');
    expect(popup.style.getPropertyValue('--dynamicbar-from-right')).toBe('calc(100% - 296px)');
  });

  it('renders the idle section label', async () => {
    const { container } = renderView(resolveDynamicBarView(null, true, []));
    expect(screen.getByText('Home')).toBeInTheDocument();
    await expectNoSeriousViolations(container);
  });

  it('renders offline and activity views', () => {
    renderView(resolveDynamicBarView(null, false, []));
    expect(screen.getByText('Offline')).toBeInTheDocument();

    const upload: LiveActivity = {
      id: 'upload',
      priority: 50,
      tone: 'primary',
      icon: CloudUpload,
      title: 'Uploading',
      progress: 62,
    };
    renderView(resolveDynamicBarView(null, true, [upload]), { activities: [upload] });
    expect(screen.getByText('Uploading')).toBeInTheDocument();
    expect(screen.getByText('62%')).toHaveClass('sr-only');
  });

  it('announces peeks and pauses the timer on hover', () => {
    const onPausePeek = vi.fn();
    const onResumePeek = vi.fn();
    const peek: LiveActivityPeek = { id: 'p', tone: 'primary', icon: Bell, title: 'Dana', body: 'Hello' };
    const { container } = renderView(resolveDynamicBarView(peek, true, []), {
      onPausePeek,
      onResumePeek,
    });
    expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('Dana — Hello');
    const button = screen.getByRole('button', { name: /Dana/i });
    fireEvent.mouseEnter(button);
    fireEvent.mouseLeave(button);
    expect(onPausePeek).toHaveBeenCalledTimes(1);
    expect(onResumePeek).toHaveBeenCalledTimes(1);
  });

  it('lets expandPanel activities beat peeks in the capsule', () => {
    const incoming: LiveActivity = {
      id: 'incoming',
      priority: 125,
      tone: 'success',
      icon: Phone,
      title: 'Incoming call',
      expandPanel: true,
    };
    const peek: LiveActivityPeek = { id: 'p', tone: 'primary', icon: Bell, title: 'Message' };
    renderView(resolveDynamicBarView(peek, true, [incoming]), { activities: [incoming] });
    expect(screen.getByText('Incoming call')).toBeInTheDocument();
    expect(screen.queryByText('Message')).not.toBeInTheDocument();
  });

  it('grows the capsule into the panel while it is open', () => {
    const call: LiveActivity = {
      id: 'call',
      priority: 100,
      tone: 'success',
      icon: Phone,
      title: 'Dana Whitfield',
      actions: [{ id: 'decline', label: 'Decline', icon: Phone, onSelect: () => undefined, destructive: true }],
    };
    const capsuleRef = createRef<HTMLDivElement>();
    const view = resolveDynamicBarView(null, true, [call]);
    const { rerender } = render(
      <div ref={capsuleRef}>
        <DynamicBarCapsuleContent
          view={view}
          tone={dynamicBarViewTone(view)}
          section={section}
          capsuleRef={capsuleRef}
          open={false}
          onOpenChange={() => undefined}
          locale="en"
          activities={[call]}
          countdown={null}
          recentPages={[]}
          currentPath="/home"
          onNavigate={() => undefined}
          onDismissPeek={() => undefined}
        />
      </div>,
    );
    expect(screen.getByRole('button', { name: /Decline/i })).toBeInTheDocument();

    rerender(
      <div ref={capsuleRef}>
        <DynamicBarCapsuleContent
          view={view}
          tone={dynamicBarViewTone(view)}
          section={section}
          capsuleRef={capsuleRef}
          open
          onOpenChange={() => undefined}
          locale="en"
          activities={[call]}
          countdown={null}
          recentPages={[]}
          currentPath="/home"
          onNavigate={() => undefined}
          onDismissPeek={() => undefined}
        />
      </div>,
    );
    const trigger = screen.getByRole('button', { expanded: true });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    // The label keeps its width (so the panel lands back on the same rect) but is hidden and inert.
    const hidden = trigger.closest('[inert]');
    expect(hidden?.querySelectorAll('button')).toHaveLength(2);
    expect(hidden).toHaveClass('opacity-0');

    const popup = document.querySelector<HTMLElement>('.dynamicbar-panel-popup');
    expect(popup?.querySelector('.dynamicbar-panel-shell .animate-dynamicbar-orbit')).not.toBeNull();
    expect(popup?.style.getPropertyValue('--dynamicbar-from-radius')).toMatch(/px$/);
  });
});

describe('applyDynamicBarPanelMorph', () => {
  function sized(width: number, height: number, dir: 'ltr' | 'rtl' = 'ltr') {
    const el = document.createElement('div');
    el.dir = dir;
    el.style.direction = dir;
    Object.defineProperty(el, 'offsetWidth', { value: width });
    Object.defineProperty(el, 'offsetHeight', { value: height });
    document.body.append(el);
    return el;
  }

  it('starts the shell at the centered capsule rect, before the popup has a size', () => {
    const popup = sized(0, 0);
    applyDynamicBarPanelMorph(popup, sized(200, 28), 'center');
    expect(popup.style.getPropertyValue('--dynamicbar-from-left')).toBe('calc(50% - 100px)');
    expect(popup.style.getPropertyValue('--dynamicbar-from-right')).toBe('calc(50% - 100px)');
    expect(popup.style.getPropertyValue('--dynamicbar-from-bottom')).toBe('calc(100% - 28px)');
    expect(popup.style.getPropertyValue('--dynamicbar-from-radius')).toBe('14px');
  });

  it('grows from the end edge, mirrored in RTL', () => {
    const ltr = sized(0, 0);
    applyDynamicBarPanelMorph(ltr, sized(40, 24), 'end');
    expect(ltr.style.getPropertyValue('--dynamicbar-from-left')).toBe('calc(100% - 40px)');
    expect(ltr.style.getPropertyValue('--dynamicbar-from-right')).toBe('0px');

    const rtl = sized(0, 0, 'rtl');
    applyDynamicBarPanelMorph(rtl, sized(40, 24), 'end');
    expect(rtl.style.getPropertyValue('--dynamicbar-from-left')).toBe('0px');
    expect(rtl.style.getPropertyValue('--dynamicbar-from-right')).toBe('calc(100% - 40px)');
  });
});
