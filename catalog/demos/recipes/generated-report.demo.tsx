import { useEffect, useState } from 'react';
import {
  ReportView,
  readReport,
  catalogVersion,
  sourcesFor,
  type ReportData,
  type ReportResult,
} from '@publikit/generative';
import { defineDemo } from '../../kit';
import { records } from './records';

const scope = { scopeId: 'sample', requestId: 'r1', revision: 'a', version: catalogVersion };
const data: ReportData = [
  { type: 'Metric', key: 'total', label: 'Total records', description: 'Record count', value: records.length },
  {
    type: 'RecordList',
    key: 'list',
    label: 'Records',
    description: 'Visible records',
    items: records,
    total: records.length,
  },
];
async function* response() {
  const wire = new TextEncoder();
  yield wire.encode('{"type":"Report","sections":[{"type":"Metric","source":"total"},');
  yield wire.encode('{"type":"RecordList","source":"list"}]}');
}

function GeneratedReport() {
  const [result, setResult] = useState<ReportResult>({ scope, status: 'loading' });
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    void readReport({ scope, current: () => scope, sources: sourcesFor(data), signal }, response()).then((next) => {
      if (!signal.aborted) setResult(next);
    });
    return () => controller.abort();
  }, []);
  return (
    <ReportView
      current={scope}
      data={data}
      locale="en"
      result={result}
      labels={{
        title: 'Record report',
        loading: 'Loading',
        empty: 'No records',
        count: (n, total) => n + ' of ' + total,
      }}
      fallback={records.length + ' records'}
    />
  );
}

export default defineDemo({
  kind: 'recipe',
  entry: '@publikit/generative',
  title: 'Generated report',
  description: 'Decode a recorded JSON layout in two chunks. Only the application supplies the values and list.',
  covers: ['ReportView'],
  stories: [{ name: 'Local response', render: GeneratedReport }],
});
