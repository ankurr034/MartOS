import { useState, useEffect, useCallback } from 'react';
import { Loader2, TrendingUp, FileText } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import api, { apiError } from '../../lib/api.js';
import { formatCurrency } from '../../lib/format.js';

// Summary + GST report for a date range. Shown above the sales list.
export default function ReportsPanel({ from, to }) {
  const [summary, setSummary] = useState(null);
  const [gst, setGst] = useState(null);
  const [loading, setLoading] = useState(true);
  const [gstError, setGstError] = useState('');

  const fetchReports = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    try {
      const sres = await api.get(`/sales/reports/summary?${params}`);
      setSummary(sres.data);
    } catch { /* surfaced via list page */ }
    try {
      const gres = await api.get(`/sales/reports/gst?${params}`);
      setGst(gres.data);
      setGstError('');
    } catch (err) {
      // GST report is a Pro feature — show a gentle note instead of an error.
      setGst(null);
      setGstError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  if (loading) {
    return <Card className="grid place-items-center py-10"><Loader2 className="animate-spin text-brand-600" size={24} /></Card>;
  }

  return (
    <div className="space-y-3">
      {summary && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat icon={TrendingUp} label="Revenue" value={formatCurrency(summary.revenue)} sub={`${summary.orders} orders`} />
          <Stat label="Gross profit" value={formatCurrency(summary.grossProfit)} sub={`COGS ${formatCurrency(summary.cogs)}`} accent />
          <Stat label="Avg order" value={formatCurrency(summary.avgOrderValue)} sub={`Discount ${formatCurrency(summary.discount)}`} />
          <Stat label="GST collected" value={formatCurrency(summary.tax)} sub="In selected range" />
        </div>
      )}

      <Card className="p-0">
        <div className="flex items-center gap-2 border-b border-ink-100 px-4 py-3">
          <FileText size={16} className="text-brand-600" />
          <h3 className="text-sm font-semibold text-ink-800">GST report (CGST + SGST by slab)</h3>
        </div>
        {gstError && <div className="px-4 py-4 text-sm text-ink-500">{gstError}</div>}
        {gst && gst.slabs.length === 0 && <div className="px-4 py-4 text-sm text-ink-400">No taxable sales in this range.</div>}
        {gst && gst.slabs.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-xs uppercase text-ink-500">
                <th className="px-4 py-2">GST %</th>
                <th className="px-4 py-2 text-right">Taxable value</th>
                <th className="px-4 py-2 text-right">CGST</th>
                <th className="px-4 py-2 text-right">SGST</th>
                <th className="px-4 py-2 text-right">Total tax</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {gst.slabs.map((s) => (
                <tr key={s.gstRate}>
                  <td className="px-4 py-2 font-medium">{s.gstRate}%</td>
                  <td className="px-4 py-2 text-right">{formatCurrency(s.taxableValue)}</td>
                  <td className="px-4 py-2 text-right">{formatCurrency(s.cgst)}</td>
                  <td className="px-4 py-2 text-right">{formatCurrency(s.sgst)}</td>
                  <td className="px-4 py-2 text-right font-medium">{formatCurrency(s.totalTax)}</td>
                </tr>
              ))}
              <tr className="bg-ink-50 font-semibold">
                <td className="px-4 py-2">Total</td>
                <td className="px-4 py-2 text-right">{formatCurrency(gst.totals.taxableValue)}</td>
                <td className="px-4 py-2" />
                <td className="px-4 py-2" />
                <td className="px-4 py-2 text-right">{formatCurrency(gst.totals.totalTax)}</td>
              </tr>
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub, accent }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase text-ink-500">
        {Icon && <Icon size={14} />} {label}
      </div>
      <div className={`mt-1 text-2xl font-bold ${accent ? 'text-accent-600' : 'text-ink-900'}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-ink-400">{sub}</div>}
    </Card>
  );
}
