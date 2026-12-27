import { ReportView } from '@publikit/generative';
import { defineDemo, usePreviewEnv } from '../../kit';
import { example, scope } from '../../generate/examples';

function Overdue() {
  const { locale } = usePreviewEnv();
  return (
    <div className="max-w-lg">
      <ReportView
        {...example(locale)}
        current={scope}
        result={{
          scope,
          status: 'ready',
          layout: {
            type: 'Report',
            sections: [
              { type: 'Metric', source: 'overdueCount' },
              { type: 'Breakdown', source: 'priorityCounts' },
            ],
          },
        }}
      />
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/generative',
  title: 'Report view',
  description:
    'A read-only report with values and labels supplied by the host. Open Generate to replay streaming responses.',
  covers: ['ReportView'],
  stories: [{ name: 'Summary', render: Overdue }],
});
