import { limits, validateLayout, type Source, type Layout } from './schema';

type Row = { id: string; label: string; detail?: string };
type Value<Rows extends readonly Row[]> =
  | { type: 'Metric'; value: number; unit?: string; detail?: string }
  | { type: 'RecordList'; total: number; items: Rows }
  | { type: 'Breakdown'; items: readonly { id: string; label: string; value: number }[] };

type ReportItem<Rows extends readonly Row[]> = Value<Rows> & { key: string; label: string; description: string };
export type ReportData = readonly ReportItem<readonly Row[]>[];

export function sourcesFor(data: ReportData): Source[] {
  return data.map(({ type, key, description }) => ({ type, key, description }));
}

const optionalText = (value: unknown) => value === undefined || typeof value === 'string';
const count = (value: number) => Number.isSafeInteger(value) && value >= 0;

function validRows(rows: readonly Row[]) {
  const ids = new Set<string>();
  for (const row of rows) {
    if (typeof row?.id !== 'string' || !row.id.trim() || ids.has(row.id) || typeof row.label !== 'string') return false;
    ids.add(row.id);
  }
  return true;
}

// Prepare the entire selection before rendering any values. Validate only the records we display.
export function prepareReport(layout: Layout, data: ReportData, locale: string) {
  try {
    const checked = validateLayout(layout, sourcesFor(data));
    if (checked.status !== 'ready') return null;
    const items: ReportItem<Row[]>[] = [];
    for (const { source } of checked.layout.sections) {
      const item = data.find((entry) => entry.key === source);
      if (!item || typeof item.label !== 'string') return null;
      if (item.type === 'Metric') {
        if (!Number.isFinite(item.value) || !optionalText(item.detail) || !optionalText(item.unit)) return null;
      } else {
        if (!Array.isArray(item.items)) return null;
        if (item.type === 'RecordList') {
          if (!count(item.total)) return null;
          const rows = item.items.slice(0, Math.min(limits.rows, item.total));
          if (!validRows(rows) || !rows.every((row) => optionalText(row.detail))) return null;
          items.push({ ...item, items: rows });
          continue;
        }
        if (!validRows(item.items) || !item.items.every((row) => count(row.value))) return null;
      }
      items.push(item);
    }
    return { items, format: new Intl.NumberFormat(locale).format };
  } catch {
    // Invalid locale tags or malformed host data must not take down the report surface.
    return null;
  }
}
