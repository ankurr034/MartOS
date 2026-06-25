import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import {
  IndianRupee, TrendingUp, AlertTriangle, Users, Loader2, Receipt,
} from 'lucide-react';
import Card from '../components/ui/Card.jsx';
import StatCard from '../components/app/StatCard.jsx';
import api, { apiError } from '../lib/api.js';
import { formatCurrency, formatDateTime } from '../lib/format.js';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/dashboard/summary')
      .then((res) => { if (active) setData(res.data); })
      .catch((err) => { if (active) setError(apiError(err)); });
    return () => { active = false; };
  }, []);

  if (error) {
    return <Card className="mt-4 text-rose-600">Failed to load dashboard: {error}</Card>;
  }
  if (!data) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="animate-spin text-brand-600" size={28} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI cards */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={IndianRupee} tone="brand" label="Today's sales"
          value={formatCurrency(data.today.revenue)}
          change={data.today.vsYesterdayPct}
        />
        <StatCard
          icon={TrendingUp} tone="accent" label="Today's profit"
          value={formatCurrency(data.today.profit)}
        />
        <StatCard
          icon={AlertTriangle} tone="amber" label="Low-stock items"
          value={data.lowStock.count}
        />
        <StatCard
          icon={Users} tone="rose" label="Pending dues"
          value={formatCurrency(data.dues.total)}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Week sales chart */}
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base">Sales this week</h3>
            <span className="text-sm text-ink-500">{data.today.orders} orders today</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.weekChart} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} stroke="#94a3b8" />
                <YAxis tickLine={false} axisLine={false} fontSize={12} stroke="#94a3b8" />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  formatter={(v) => [formatCurrency(v), 'Sales']}
                  contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 13 }}
                />
                <Bar dataKey="total" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Top products */}
        <Card>
          <h3 className="mb-4 text-base">Top products (30d)</h3>
          <ul className="space-y-3">
            {data.topProducts.length === 0 && <li className="text-sm text-ink-400">No sales yet.</li>}
            {data.topProducts.map((p, i) => (
              <li key={p.name} className="flex items-center gap-3">
                <span className="grid h-7 w-7 place-items-center rounded-md bg-brand-50 text-xs font-bold text-brand-700">
                  {i + 1}
                </span>
                <span className="flex-1 truncate text-sm text-ink-700">{p.name}</span>
                <span className="text-sm font-semibold text-ink-900">{p.qty}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent sales */}
        <Card>
          <h3 className="mb-4 flex items-center gap-2 text-base">
            <Receipt size={18} className="text-brand-600" /> Recent sales
          </h3>
          <div className="divide-y divide-ink-100">
            {data.recentSales.length === 0 && <p className="text-sm text-ink-400">No sales yet.</p>}
            {data.recentSales.map((s) => (
              <div key={s.invoiceNumber} className="flex items-center justify-between py-2.5">
                <div>
                  <div className="text-sm font-medium text-ink-900">{s.invoiceNumber}</div>
                  <div className="text-xs text-ink-500">{s.customerName} · {formatDateTime(s.createdAt)}</div>
                </div>
                <div className="text-sm font-semibold text-ink-900">{formatCurrency(s.grandTotal)}</div>
              </div>
            ))}
          </div>
        </Card>

        {/* Low stock */}
        <Card>
          <h3 className="mb-4 flex items-center gap-2 text-base">
            <AlertTriangle size={18} className="text-amber-500" /> Low stock alerts
          </h3>
          <div className="divide-y divide-ink-100">
            {data.lowStock.items.length === 0 && <p className="text-sm text-ink-400">Everything well stocked 🎉</p>}
            {data.lowStock.items.map((p) => (
              <div key={p._id} className="flex items-center justify-between py-2.5">
                <span className="text-sm text-ink-700">{p.name}</span>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                  {p.stock} left
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
