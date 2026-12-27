import { useEffect, useState } from 'react';
import { highlight } from 'sugar-high';
import { Button, ScrollArea } from '@publikit/ui';
import { CopyAction, type CopyLabels } from './CalendarLab';
import type { Example } from './catalog';
import type { Copy } from './content/en';
import { labels } from './content/website';
import type { Language } from './routes';

export type SourceLabels = CopyLabels & Pick<Copy, 'syntax' | 'usage'>;
interface Props {
  example: Pick<Example, 'id' | 'files'>;
  lang: Language;
  t: SourceLabels;
}

export default function Source({ example, lang, t }: Props) {
  const w = labels(lang);
  const [files, setFiles] = useState<Record<string, string>>();
  const [name, setName] = useState('Example.tsx');
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/source/' + example.id + '.json', { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw Error();
        return response.json();
      })
      .then(setFiles)
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [example.id, attempt]);
  const code = files?.[name];
  return <section className="source" aria-label={t.usage}>
    <div className="source-tools">
      {example.files.length === 1 ? <span dir="ltr">{name}</span> : <select aria-label={w.files} value={name} onChange={event => setName(event.target.value)} dir="ltr">
        {example.files.map(file => <option key={file}>{file}</option>)}
      </select>}
      {code && <CopyAction t={t} code={code} key={name} />}
    </div>
    {failed ? <div role="alert" className="notice">{w.error}
      <Button variant="outline" onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>{w.retry}</Button>
    </div> : !code ? <p role="status" className="notice">{w.load}</p> :
      <ScrollArea orientation="both" className="code-scroll" dir="ltr">
        <pre dir="ltr" aria-label={t.syntax}><code dangerouslySetInnerHTML={{ __html: highlight(code) }} /></pre>
      </ScrollArea>}
  </section>;
}
