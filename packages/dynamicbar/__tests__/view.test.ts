import { describe, expect, it } from 'bun:test';
import { Bell, Phone, Upload } from 'lucide-react';
import type { LiveActivity, LiveActivityPeek } from '@publikit/live-activity';
import { dynamicBarViewKey, dynamicBarViewTone, resolveDynamicBarView } from '../src/view';

const call: LiveActivity = { id: 'call', priority: 100, tone: 'success', icon: Phone, title: 'Call' };
const upload: LiveActivity = { id: 'upload', priority: 50, tone: 'primary', icon: Upload, title: 'Up' };
const peek: LiveActivityPeek = { id: 'p', tone: 'primary', icon: Bell, title: 'New' };

describe('resolveDynamicBarView', () => {
  it('prioritises peek, then offline, then activity, then section', () => {
    expect(resolveDynamicBarView(peek, false, [call]).kind).toBe('peek');
    expect(resolveDynamicBarView(null, false, [call]).kind).toBe('offline');
    expect(resolveDynamicBarView(null, true, [call, upload])).toEqual({
      kind: 'activity',
      activity: call,
      more: 1,
    });
    expect(resolveDynamicBarView(null, true, []).kind).toBe('section');
  });

  it('holds peeks for panel requests below the top priority', () => {
    const expanded = { ...upload, expandPanel: true };
    expect(resolveDynamicBarView(peek, false, [call, expanded])).toEqual({
      kind: 'activity', activity: expanded, more: 1,
    });
  });

  it('lets expandPanel activities beat peeks (incoming call)', () => {
    const incoming = { ...call, expandPanel: true };
    expect(resolveDynamicBarView(peek, true, [incoming]).kind).toBe('activity');
    expect(resolveDynamicBarView(peek, true, [incoming])).toMatchObject({
      activity: incoming,
    });
  });
});

describe('dynamicBarViewKey / dynamicBarViewTone', () => {
  it('keys by content and maps tones', () => {
    const section = resolveDynamicBarView(null, true, []);
    expect(dynamicBarViewKey(section, 'feed')).toBe('section:feed');
    expect(dynamicBarViewTone(section)).toBe('brand');

    const offline = resolveDynamicBarView(null, false, []);
    expect(dynamicBarViewKey(offline, 'feed')).toBe('offline');
    expect(dynamicBarViewTone(offline)).toBe('warning');

    const activity = resolveDynamicBarView(null, true, [call]);
    expect(dynamicBarViewKey(activity, 'feed')).toBe('activity:call');
    expect(dynamicBarViewTone(activity)).toBe('success');
  });
});
