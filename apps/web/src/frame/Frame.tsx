import { Suspense, use, useEffect, useLayoutEffect, useMemo } from 'react';
import { loadDemo } from './load-demo';
import { applyEnvToDocument, applySafeArea, parseEnv, PreviewEnvContext, readSafeArea } from 'publikit-catalog/env';
import { findDemo, type DemoRef } from 'publikit-catalog/registry';
import { useHash } from '../use-hash';
import { StoryBoundary } from './StoryBoundary';
import { Tool } from './Tool';

function Notice({ children }: { children: string }) {
  return <p className="p-6 text-sm text-muted-foreground">{children}</p>;
}

/** A single story with nothing around it: the whole frame is its viewport. */
function StoryPage({ demoRef, storyName }: { demoRef: DemoRef; storyName: string | null }) {
  const demo = use(loadDemo(demoRef));
  const story = storyName ? demo.stories.find((item) => item.name === storyName) : demo.stories[0];
  if (!story) {
    return <Notice>{`No story named "${storyName}" in ${demoRef.id}.`}</Notice>;
  }
  const Render = story.render;
  const embed = story.height === undefined && new URLSearchParams(location.search).has('embed');
  return (
    <StoryBoundary story={story.name}>
      <main data-embed={embed || undefined} className={embed ? 'min-h-28 content-center p-4 sm:p-7' : 'h-full'}><Render /></main>
    </StoryBoundary>
  );
}

/**
 * The frame document: `/frame/?demo=<id>[&story=<name>]#theme=…&dir=…&locale=…`.
 * The toolbar state lives in the hash, so the shell can change it without
 * reloading the frame (and losing what the reader did in a story).
 */
export default function Frame() {
  const hash = useHash();
  const env = useMemo(() => parseEnv(hash), [hash]);
  const query = useMemo(() => new URLSearchParams(window.location.search), []);
  const demoId = query.get('demo');
  const storyName = query.get('story');
  const demoRef = findDemo(demoId);

  useLayoutEffect(() => {
    applyEnvToDocument(env);
    applySafeArea(readSafeArea(window.location.search));
  }, [env]);

  // Opened alone, the frame is a tab of its own: name it after what it shows.
  const pageTitle = [storyName, demoId === 'journal' ? 'Field journal' : demoId === 'agent' ? 'Agent' : demoId === 'generate' ? 'Generate' : demoRef?.label, 'publikit'].filter(Boolean).join(' · ');
  useEffect(() => {
    document.title = pageTitle;
  }, [pageTitle]);

  if (demoId === 'journal' || demoId === 'agent' || demoId === 'generate') {
    return <main className="h-full"><Tool id={demoId} env={env} fallback={<Notice>Loading…</Notice>} /></main>;
  }

  if (!demoRef) {
    return <Notice>{demoId ? `No demo with the id "${demoId}".` : 'No demo selected.'}</Notice>;
  }

  return (
    <PreviewEnvContext.Provider value={env}>
      <Suspense fallback={<Notice>Loading…</Notice>}>
        <StoryPage demoRef={demoRef} storyName={storyName} />
      </Suspense>
    </PreviewEnvContext.Provider>
  );
}
