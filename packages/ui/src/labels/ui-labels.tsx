import { useContext, useMemo, type ReactNode } from 'react';
import { UiLabelsContext, resolveUiLabels, type UiLabelsInput } from './ui-labels-context';

/**
 * Host apps provide translated defaults once at the root; a component's own
 * `labels` / `aria-label` props still win. A nested provider changes only the labels it is given. Pass a stable `labels` object
 * (memoise it): a new object re-renders every labelled component.
 */
export function UiLabelsProvider({ labels, children }: { labels: UiLabelsInput; children: ReactNode }) {
  const inherited = useContext(UiLabelsContext);
  const value = useMemo(() => resolveUiLabels(labels, inherited), [labels, inherited]);
  return <UiLabelsContext.Provider value={value}>{children}</UiLabelsContext.Provider>;
}
