import type { ReactNode } from 'react';
import { Badge } from '@publikit/ui';
import { MOBILE_BREAKPOINT, useIsMobile, useMediaQuery, useVirtualKeyboardOpen } from '@publikit/hooks';
import { defineDemo } from '../../kit';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border py-2 text-sm last:border-b-0">
      <dt className="font-mono text-xs text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Flag({ value }: { value: boolean }) {
  return <Badge variant={value ? 'default' : 'outline'}>{String(value)}</Badge>;
}

function Viewport() {
  const isMobile = useIsMobile();
  const isNarrow = useIsMobile({ breakpoint: 1024 });
  const dark = useMediaQuery('(prefers-color-scheme: dark)');
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const finePointer = useMediaQuery('(pointer: fine)');
  const keyboardOpen = useVirtualKeyboardOpen();
  return (
    <dl className="max-w-md">
      <Row label={`useIsMobile() · below ${MOBILE_BREAKPOINT}px`}>
        <Flag value={isMobile} />
      </Row>
      <Row label="useIsMobile({ breakpoint: 1024 })">
        <Flag value={isNarrow} />
      </Row>
      <Row label="useMediaQuery('(prefers-color-scheme: dark)')">
        <Flag value={dark} />
      </Row>
      <Row label="useMediaQuery('(prefers-reduced-motion: reduce)')">
        <Flag value={reducedMotion} />
      </Row>
      <Row label="useMediaQuery('(pointer: fine)')">
        <Flag value={finePointer} />
      </Row>
      <Row label="useVirtualKeyboardOpen()">
        <Flag value={keyboardOpen} />
      </Row>
    </dl>
  );
}

export default defineDemo({
  entry: '@publikit/hooks',
  title: 'Media query',
  description: 'Viewport and preference queries. Resize the frame, change system settings or open an on-screen keyboard to see them follow.',
  covers: ['useIsMobile', 'useMediaQuery', 'useVirtualKeyboardOpen', 'MOBILE_BREAKPOINT'],
  stories: [{ name: 'Viewport and preferences', render: Viewport }],
});
