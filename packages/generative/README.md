# @publikit/generative

Read-only reports with a small layout vocabulary. A host supplies the facts, permissions, language, labels and fallback text. The model can choose only source keys and section order. The report example runs locally with recorded responses.

Recheck saved report streams whenever you change a decoder, model or catalog. Use the host fallback for incompatible versions and revoked sources. The repository replays synthetic reports in English, Turkish and Arabic offline.

## Entries

- `@publikit/generative/schema` exposes the versioned catalog, Zod schema, validation and UTF-8 stream reader. It runs without React or a DOM.
- `@publikit/generative` provides `ReportView`, `sourcesFor` and the stream reader.
- `@publikit/generative/styles.css` registers the report sources for Tailwind v4. Use `publikit styles generative` with the installed CLI to list the required imports in order.

## Host contract

```tsx
import { ReportView, catalogVersion, readReport, sourcesFor, type ReportData } from '@publikit/generative';

const data: ReportData = [
  { type: 'Metric', key: 'total', description: 'Count of permitted rows', label: labels.total, value: 17 },
];
const scope = { scopeId, requestId, revision, version: catalogVersion };
const result = await readReport({
  scope, sources: sourcesFor(data), current: getCurrentScope, signal: controller.signal,
}, bytes);

return <ReportView current={getCurrentScope()} result={result} data={data}
  labels={labels} locale={locale} fallback={savedSummary} />;
```

Use nonblank strings for all four scope fields. Give each request a new ID. Update the scope and replace the data together when the actor, workspace, permissions or revision changes. Abort old streams. Return `null` for the current scope immediately on revocation and rerender the view. The host must filter rows and authorize every source before generation. The display cap of ten records is independent of authorization. The host supplies the complete set of categories for a breakdown.

Each source needs a unique key. Use finite metric values, nonnegative safe integers for totals and category counts, and unique nonblank row IDs within each section. The view checks all selected sections before rendering. Malformed display data or an invalid locale produces the host summary. A missing, stale or unverified scope hides even the summary.

Use `reportSchema(sources)` from `@publikit/generative/schema` to derive structured output. A source can appear at most once. Schema construction throws for an invalid catalog. The stream reader captures the initial catalog before reading any bytes and returns a fallback for an invalid catalog. Send only safe source names and descriptions to the model. Keep user text in a separate message. Do not log inputs, responses or host records. Use a new decoder for every stream. JSON is the default.

```json
{"type":"Report","sections":[{"type":"Metric","source":"total"}]}
```

The initial limits are 16 KiB, 15 seconds, four levels and three sections. Render only the final validated layout. Incomplete, ambiguous and unsupported responses fall back to the host summary. The decoder has no tool provider or write path. On cancellation or timeout the reader stops waiting and requests iterator cleanup. Pass the same abort signal to the transport and cancel it on timeout if it can remain blocked.

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `zod` | This package | MIT | The layout schema and its validation |
| `react` | The app | MIT | Renders the validated report |
| `react-dom` | The app | MIT | Peer of `@publikit/ui`, which this package draws with |

## Verification

Run `bun run test` here to check the report reader and renderer. The workspace command `bun run eval:generative` replays synthetic fixtures offline. It measures local parsing and validation. The package is [MIT licensed](./LICENSE).
