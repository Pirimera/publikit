/** @jest-environment jsdom */
import { afterEach, expect, it } from 'bun:test';
import { act, cleanup, render, screen } from '@testing-library/react';
import { installUiSdkDomStubs } from '@publikit/ui/testing';
import { ReportView, sourcesFor, type ReportViewProps, type ReportData } from '../src';

installUiSdkDomStubs();
afterEach(cleanup);
const scope = { scopeId: 'w', requestId: 'r', revision: 'x', version: '1' };
const data: ReportData = [
  { type: 'Metric', label: 'Pending', description: 'Count', key: 'count', value: 17 },
  {
    type: 'RecordList',
    label: 'Items',
    description: 'Records',
    key: 'rows',
    total: 17,
    items: Array.from({ length: 17 }, (_, i) => ({ id: String(i), label: 'item-' + i })),
  },
  {
    type: 'Breakdown',
    label: 'Priorities',
    description: 'Categories',
    key: 'groups',
    items: [{ id: 'h', label: 'High', value: 5 }],
  },
];
const props: ReportViewProps = {
  current: scope,
  labels: { title: 'Summary', loading: 'Loading', empty: 'Empty', count: (a, b) => a + ' of ' + b },
  locale: 'en',
  result: {
    scope,
    status: 'ready',
    layout: { type: 'Report', sections: data.map(({ key, type }) => ({ type, source: key })) },
  },
  data,
  fallback: 'Saved summary',
};
it('uses only host values, groups them under an accessible name and caps the list', async () => {
  const { rerender } = await act(() => Promise.resolve(render(<ReportView {...props} />)));
  expect(screen.getByRole('region', { name: 'Summary' })).toBeTruthy();
  expect(screen.getByText('17')).toBeTruthy();
  expect(screen.getByText('10 of 17')).toBeTruthy();
  expect(screen.queryByText('item-10')).toBeNull();
  expect(screen.getByRole('table', { name: 'Priorities' })).toBeTruthy();
  expect(screen.getByRole('rowheader', { name: 'High' })).toBeTruthy();
  rerender(<ReportView {...props} />);
  expect(screen.getAllByText('17')).toHaveLength(1);
  expect(JSON.stringify(sourcesFor(data))).not.toMatch(/item-0|17|High/);
});
it('removes content synchronously on revocation, revision change and cancellation', () => {
  const { container, rerender } = render(<ReportView {...props} />);
  for (const current of [
    null,
    { ...scope, scopeId: 'other' },
    { ...scope, requestId: 'next' },
    { ...scope, revision: 'stale' },
  ]) {
    rerender(<ReportView {...props} current={current} />);
    expect(container.textContent).toBe('');
  }
  rerender(<ReportView {...props} result={{ scope, status: 'hidden' }} />);
  expect(container.textContent).toBe('');
});
it('shows only the host fallback on tampering or a missing field and keeps partial data out during loading', () => {
  const { container, rerender } = render(<ReportView {...props} result={{ scope, status: 'loading' }} />);
  expect(container.textContent).toBe('Loading');
  rerender(<ReportView {...props} data={data.slice(0, 1)} />);
  expect(container.textContent).toBe('Saved summary');
  const invalid = JSON.parse(JSON.stringify(props.result));
  invalid.layout.sections[0].value = 999;
  rerender(<ReportView {...props} result={invalid} />);
  expect(container.textContent).toBe('Saved summary');
});
it('localizes empty results and renders strings as plain text', async () => {
  const empty: ReportData = [
    data[0],
    { type: 'RecordList', key: 'rows', items: [], total: 0, label: '<img>', description: 'Records' },
    data[2],
  ];
  const { container } = await act(() => Promise.resolve(render(<ReportView {...props} data={empty} locale="ar" />)));
  expect(screen.getByText('Empty')).toBeTruthy();
  expect(screen.getByText(new Intl.NumberFormat('ar').format(17))).toBeTruthy();
  expect(container.querySelector('img')).toBeNull();
});

it('falls back atomically for ambiguous sources and invalid selected values', () => {
  const { rerender, container } = render(<ReportView {...props} />);
  const broken: ReportData[] = [
    [...data, data[0]],
    data.map((item) => (item.type === 'Metric' ? { ...item, value: NaN } : item)),
    data.map((item) => (item.type === 'RecordList' ? { ...item, total: -1 } : item)),
    data.map((item) => (item.type === 'RecordList' ? { ...item, items: [item.items[0], item.items[0]] } : item)),
    data.map((item) => (item.type === 'Breakdown' ? { ...item, items: [{ ...item.items[0], value: -1 }] } : item)),
    JSON.parse(JSON.stringify(data).replace('"items":', '"items":null,"ignored":')),
  ];
  for (const entries of broken) {
    rerender(<ReportView {...props} data={entries} />);
    expect(container.textContent).toBe(props.fallback);
  }
});

it('falls back for a malformed locale and hides an empty request ID even on a fallback', () => {
  const { rerender, container } = render(<ReportView {...props} locale="en_US" />);
  expect(container.textContent).toBe(props.fallback);
  const empty = { ...scope, requestId: '' };
  rerender(<ReportView {...props} current={empty} result={{ scope: empty, status: 'fallback', reason: 'invalid' }} />);
  expect(container.textContent).toBe('');
});

it('allows signed metrics and ignores unselected values and records outside the display cap', () => {
  const entries = data.map((item) => {
    if (item.type === 'Metric') return { ...item, value: -1.5 };
    if (item.type === 'Breakdown') return { ...item, items: [{ ...item.items[0], value: -1 }] };
    return { ...item, items: [...item.items.slice(0, 10), item.items[0]] };
  });
  if (props.result.status !== 'ready') throw Error();
  const layout = { ...props.result.layout, sections: props.result.layout.sections.slice(0, 2) };
  render(<ReportView {...props} result={{ scope, status: 'ready', layout }} data={entries} />);
  expect(screen.getByText('-1.5')).toBeTruthy();
  expect(screen.getByText('10 of 17')).toBeTruthy();
});
