import { Skeleton, StatCard, Table, TableBody, TableCell, TableHead, TableRow } from '@publikit/ui';
import { ListView } from '@publikit/views';
import { catalogVersion, sameScope, type ReportResult, type Scope } from './schema';

import { prepareReport, type ReportData } from './data';
export interface ReportLabels {
  title: string;
  loading: string;
  empty: string;
  count: (shown: string, total: string) => string;
}
export interface ReportViewProps {
  current: Scope | null;
  result: ReportResult;
  data: ReportData;
  locale: string;
  labels: ReportLabels;
  fallback: string;
}

export function ReportView({ result, current, data, locale, labels, fallback }: ReportViewProps) {
  if (!current || result.status === 'hidden' || !sameScope(current, result.scope)) return null;
  const summary = (
    <p role="status" className="wrap-anywhere text-sm text-muted-foreground">
      {fallback}
    </p>
  );
  if (current.version !== catalogVersion || result.status === 'fallback') return summary;
  if (result.status === 'loading')
    return (
      <div role="status" aria-busy="true" className="space-y-3">
        <span className="sr-only">{labels.loading}</span>
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  const report = prepareReport(result.layout, data, locale);
  if (!report) return summary;
  const { items, format } = report;
  return (
    <section aria-label={labels.title} className="grid min-w-0 grid-cols-1 gap-4 wrap-anywhere">
      {items.map((item) => {
        if (item.type === 'Metric')
          return (
            <StatCard
              key={item.key}
              label={item.label}
              value={[format(item.value), item.unit].filter(Boolean).join(' ')}
              description={item.detail}
            />
          );
        if (item.type === 'RecordList') {
          const rows = item.items;
          return (
            <section
              key={item.key}
              aria-label={item.label}
              className="min-w-0 overflow-hidden rounded-lg border bg-card text-card-foreground"
            >
              <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
                <h3 className="text-sm font-semibold">{item.label}</h3>
                <span className="text-xs text-muted-foreground">
                  {labels.count(format(rows.length), format(item.total))}
                </span>
              </header>
              {rows.length ? (
                <ListView
                  items={rows}
                  className={rows.length > 3 ? 'h-64' : 'h-44'}
                  renderItem={(row) => (
                    <div className="flex flex-wrap items-baseline justify-between gap-1 border-b pb-2 text-sm">
                      <bdi className="min-w-0">{row.label}</bdi>
                      {row.detail && <bdi className="text-xs text-muted-foreground">{row.detail}</bdi>}
                    </div>
                  )}
                />
              ) : (
                <p className="p-4 text-sm text-muted-foreground">{item.total ? fallback : labels.empty}</p>
              )}
            </section>
          );
        }
        return (
          <section
            key={item.key}
            aria-label={item.label}
            className="min-w-0 rounded-lg border bg-card px-4 py-3 text-card-foreground"
          >
            <h3 className="mb-2 text-sm font-semibold">{item.label}</h3>
            {item.items.length ? (
              <Table aria-label={item.label}>
                <TableBody>
                  {item.items.map((row) => (
                    <TableRow key={row.id}>
                      <TableHead className="h-auto px-0 py-2 text-sm font-normal text-card-foreground" scope="row">
                        <bdi>{row.label}</bdi>
                      </TableHead>
                      <TableCell className="text-end font-medium tabular-nums">{format(row.value)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-sm text-muted-foreground">{labels.empty}</p>
            )}
          </section>
        );
      })}
    </section>
  );
}
