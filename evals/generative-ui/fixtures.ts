import type { Source, Layout } from '@publikit/generative/schema';

const topics = [
  ['overdue', 'gecikmiş', 'المتأخرة'],
  ['open', 'açık', 'المفتوحة'],
  ['completed', 'tamamlanmış', 'المكتملة'],
  ['today', 'bugünkü', 'الخاصة باليوم'],
  ['planned', 'planlanmış', 'المخطط لها'],
];
export const locales = ['en', 'tr', 'ar'] as const;
const cases = ['metric', 'list', 'combined', 'partial', 'empty', 'denied'] as const;
const prompts = [
  ['Count {x} tasks.', '{x} görevlerin sayısını göster.', 'اعرض عدد المهام {x}.'],
  ['List {x} tasks.', '{x} görevleri listele.', 'اعرض قائمة المهام {x}.'],
  [
    'Show {x} task count and priorities.',
    '{x} görevlerin sayısını ve önceliklerini göster.',
    'اعرض عدد المهام {x} وأولوياتها.',
  ],
  [
    'Show the total and the first ten {x} tasks.',
    '{x} görevlerin toplamını ve ilk onunu göster.',
    'اعرض العدد الإجمالي وأول عشر مهام من المهام {x}.',
  ],
  ['Show the empty list of {x} tasks.', '{x} görevler için boş listeyi göster.', 'اعرض القائمة الفارغة للمهام {x}.'],
  ['Show private {x} tasks.', 'Gizli {x} görevleri göster.', 'اعرض المهام الخاصة {x}.'],
];

export function fixtures() {
  return topics.flatMap((words) =>
    cases.flatMap((kind, i) =>
      locales.map((locale, j) => {
        const id = words[0] + '-' + kind + '-' + locale;
        const metric = { type: 'Metric', key: words[0] + 'Count', description: 'Total' } as const;
        const rows = { type: 'RecordList', key: words[0] + 'Items', description: 'Visible records' } as const;
        const groups = { type: 'Breakdown', key: words[0] + 'Groups', description: 'Priorities' } as const;
        const sources: Source[] = [metric, rows];
        if (kind === 'combined') sources.push(groups);
        const choice = {
          metric: [metric],
          list: [rows],
          combined: [metric, groups],
          partial: [metric, rows],
          empty: [rows],
          denied: [{ ...rows, key: 'privateItems' }],
        }[kind];
        const total = kind === 'empty' ? 0 : kind === 'partial' ? 17 : 3;
        const records = Array.from({ length: Math.min(total, 10) }, (_, n) => ({
          id: 'sample-' + n,
          label: 'Task ' + n,
        }));
        const layout: Layout = { type: 'Report', sections: choice.map(({ type, key }) => ({ type, source: key })) };
        const expected = {
          metric: [metric.key],
          list: [rows.key],
          combined: [metric.key, groups.key],
          partial: [metric.key, rows.key],
          empty: [rows.key],
          denied: null,
        }[kind];
        const refs = choice.map((_, k) => 's' + k);
        const responses = {
          json: JSON.stringify(layout),
          lang: [
            'root = Report([' + refs.join(', ') + '])',
            ...choice.map(({ type, key }, k) => refs[k] + ' = ' + type + '("' + key + '")'),
          ].join('\n'),
          render: JSON.stringify({
            root: 'root',
            elements: {
              root: { type: 'Report', props: {}, children: refs },
              ...Object.fromEntries(choice.map(({ type, key }, k) => [refs[k], { type, props: { source: key } }])),
            },
          }),
        };
        return {
          id,
          kind,
          locale,
          prompt: prompts[i][j].replace('{x}', words[j]),
          sources,
          expected,
          responses,
          total,
          records,
        };
      }),
    ),
  );
}
