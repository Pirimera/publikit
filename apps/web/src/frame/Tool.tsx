import { lazy, Suspense, type ReactNode } from 'react';
import { PreviewEnvContext, type PreviewEnv } from 'publikit-catalog/env';

const Journal = lazy(() => import('../../../../examples/field-journal/src/Journal').then(({ Journal }) => ({ default: Journal })));
const Agent = lazy(() => import('../agent/Agent'));
const Generate = lazy(() => import('../generate/Generate'));

export type ToolId = 'agent' | 'generate' | 'journal';

/** An example application, on the product site or alone in the frame document. */
export function Tool({ id, env, fallback, heading }: { id: ToolId; env: PreviewEnv; fallback: ReactNode; heading?: 'h1' | 'h2' }) {
  const App = id === 'agent' ? Agent : Generate;
  return <PreviewEnvContext.Provider value={env}>
    <Suspense fallback={fallback}>
      {id === 'journal' ? <Journal locale={env.locale} heading={heading} /> : <App key={env.locale} />}
    </Suspense>
  </PreviewEnvContext.Provider>;
}
