import { useState, useEffect, useCallback } from 'react';
import {
  ChevronLeft, ChevronRight, Loader2, BarChart3, Eye, BarChartHorizontal,
} from 'lucide-react';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import api, { apiError } from '../lib/api.js';
import { formatCurrency, formatDateTime } from '../lib/format.js';
import SaleDetailModal from './sales/SaleDetailModal.jsx';
import ReportsPanel from './sales/ReportsPanel.jsx';

const STATUS_STYLES = {
  paid: 'bg-accent-50 text-accent-700',
  partial: 'bg-amber-100 text-amber-700',
  unpaid: 'bg-rose-100 text-rose-700',
};

function todayISO(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toLocaleDateString('en-CA');
}

export default function SalesPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [from, setFrom] = useState(todayISO(-30));
  const [to, setTo] = useState(todayISO());
  const [paymentStatus, setPaymentStatus] = useState('');
  const [page, setPage] = useState(1);
  const [showReports, setShowReports] = useState(true);
  const [detailId, setDetailId] = useState(null);

  const fetchSales = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      if (paymentStatus) params.set('paymentStatus', paymentStatus);
      params.set('page', page);
      params.set('limit', 20);
      const res = await api.get(`/sales?${params}`);
      setData(res.data);
      setError('');
    } catch (err) { setError(apiError(err)); }
    finally { setLoading(false); }
  }, [from, to, paymentStatus, page]);

  useEffect(() => { fetchSales(); }, [fetchSales]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm" />
        <span className="text-ink-400">→</span>
        <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm" />
        <select value={paymentStatus} onChange={(e) => { setPaymentStatus(e.target.value); setPage(1); }} className="rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm">
          <option value="">All payments</option>
          <option value="paid">Paid</option>
          <option value="partial">Partial</option>
          <option value="unpaid">Unpaid (khata)</option>
        </select>
        <div className="ml-auto">
          <Button size="sm" variant="secondary" onClick={() => setShowReports((s) => !s)}>
            <BarChartHorizontal size={14} /> {showReports ? 'Hide' : 'Show'} reports
          </Button>
        </div>
      </div>

      {showReports && <ReportsPanel from={from} to={to} />}

      <Card className="overflow-x-auto p-0">
        {loading && <div className="grid place-items-center py-16"><Loader2 className="animate-spin text-brand-600" size={28} /></div>}
        {error && <div className="p-4 text-rose-600">{error}</div>}
        {data && data.total === 0 && (
          <div className="py-16 text-center">
            <BarChart3 className="mx-auto text-ink-300" size={40} />
            <p className="mt-3 text-ink-500">No sales in this range.</p>
          </div>
        )}
        {data && data.total > 0 && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 px-4 py-2.5 text-sm">
              <span className="text-ink-500">{data.total} bills</span>
              <span className="text-ink-700">Total: <strong>{formatCurrency(data.totals.sales)}</strong>{data.totals.due > 0 && <span className="ml-2 text-rose-600">Due {formatCurrency(data.totals.due)}</span>}</span>
            </div>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-100 text-xs font-semibold uppercase text-ink-500">
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3 hidden sm:table-cell">Customer</th>
                  <th className="px-4 py-3 hidden md:table-cell">Cashier</th>
                  <th className="px-4 py-3">When</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-center">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {data.rows.map((s) => (
                  <tr key={s._id} className="hover:bg-ink-50">
                    <td className="px-4 py-3 font-mono text-xs">{s.invoiceNumber}</td>
                    <td className="px-4 py-3 hidden sm:table-cell text-ink-600">{s.customer?.name || 'Walk-in'}</td>
                    <td className="px-4 py-3 hidden md:table-cell text-ink-500">{s.cashier?.name || '—'}</td>
                    <td className="px-4 py-3 text-ink-500">{formatDateTime(s.createdAt)}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatCurrency(s.grandTotal)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLES[s.paymentStatus] || 'bg-ink-100 text-ink-600'}`}>{s.paymentStatus}</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => setDetailId(s._id)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-brand-600" title="View bill"><Eye size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between border-t border-ink-100 px-4 py-3">
              <span className="text-sm text-ink-500">Showing {(data.page - 1) * data.perPage + 1}–{Math.min(data.page * data.perPage, data.total)} of {data.total}</span>
              <div className="flex items-center gap-2">
                <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100 disabled:opacity-30"><ChevronLeft size={18} /></button>
                <span className="text-sm font-medium text-ink-700">{page} / {data.pages}</span>
                <button disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)} className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100 disabled:opacity-30"><ChevronRight size={18} /></button>
              </div>
            </div>
          </>
        )}
      </Card>

      {detailId && <SaleDetailModal saleId={detailId} onClose={() => setDetailId(null)} />}
    </div>
  );
}
