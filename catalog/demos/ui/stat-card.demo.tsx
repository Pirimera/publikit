import { CheckCircle, Clock, FileText, Users, XCircle } from 'lucide-react';
import { StatCard } from '@publikit/ui';
import { defineDemo } from '../../kit';

function Overview() {
  return (
    <div className="grid max-w-3xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <StatCard
        label="Active users"
        value="1,284"
        icon={Users}
        tone="primary"
        description="Last 30 days"
        trend={{ value: '12%', direction: 'up' }}
        info="People who opened the app at least once in the period."
      />
      <StatCard label="Published" value="342" icon={CheckCircle} tone="success" description="This week" />
      <StatCard
        label="Failed jobs"
        value="7"
        icon={XCircle}
        tone="danger"
        trend={{ value: '3', direction: 'up', sentiment: 'negative' }}
      />
    </div>
  );
}

function Dense() {
  return (
    <div className="grid max-w-xl grid-cols-2 gap-3">
      <StatCard size="sm" label="Content templates" value="18" icon={FileText} tone="primary" />
      <StatCard size="sm" label="Pending" value="42" icon={Clock} tone="warning" />
      <StatCard size="sm" label="Without icon" value="0" />
      <StatCard size="sm" label="Response time" value="1.4 s" trend={{ value: '0.2 s', direction: 'down', sentiment: 'positive' }} />
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Stat Card',
  description:
    'One figure on a dashboard or an overview page. The host formats `value` and the trend; `tone` colours the icon tile.',
  covers: ['StatCard'],
  stories: [
    { name: 'Overview', render: Overview },
    {
      name: 'Dense row',
      description: '`size="sm"` for a strip of figures above a list.',
      render: Dense,
    },
  ],
});
