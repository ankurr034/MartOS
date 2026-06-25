import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import Card from '../ui/Card.jsx';

// A single KPI tile: icon, value, label, optional change badge.
export default function StatCard({ icon: Icon, label, value, tone = 'brand', change }) {
  const tones = {
    brand: 'text-brand-600 bg-brand-50',
    accent: 'text-accent-600 bg-accent-50',
    amber: 'text-amber-600 bg-amber-50',
    rose: 'text-rose-600 bg-rose-50',
  };

  return (
    <Card>
      <div className="flex items-start justify-between">
        <div className={`grid h-10 w-10 place-items-center rounded-lg ${tones[tone]}`}>
          <Icon size={20} />
        </div>
        {typeof change === 'number' && (
          <span
            className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold
              ${change >= 0 ? 'bg-accent-50 text-accent-700' : 'bg-rose-50 text-rose-600'}`}
          >
            {change >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {Math.abs(change)}%
          </span>
        )}
      </div>
      <div className="mt-4 text-2xl font-bold text-ink-900">{value}</div>
      <div className="text-sm text-ink-500">{label}</div>
    </Card>
  );
}
