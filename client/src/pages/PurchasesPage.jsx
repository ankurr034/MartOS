import { useState, useEffect, useCallback } from 'react';
import {
  Plus, ChevronLeft, ChevronRight, Loader2, ShoppingCart, Eye,
} from 'lucide-react';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import api, { apiError } from '../lib/api.js';
import { formatCurrency, formatDate } from '../lib/format.js';
import PurchaseForm from './purchases/PurchaseForm.jsx';
import ReceiveModal from './purchases/ReceiveModal.jsx';

const STATUS_STYLES = {
  ordered: 'bg-brand-50 text-brand-700',
  partial: 'bg-amber-100 text-amber-700',
  received: 'bg-accent-50 text-accent-700',
  cancelled: 'bg-rose-100 text-rose-700',
  draft: 'bg-ink-100 text-ink-600',
};

export default function PurchasesPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [receiveId, setReceiveId] = useState(null);

  const fetchPurchases = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      params.set('page', page);
      params.set('limit', 20);
      const res = await api.get(`/purchases?${params}`);
      setData(res.data);
      setError('');
    } catch (err) { setError(apiError(err)); }
    finally { setLoading(false); }
  }, [status, page]);

  useEffect(() => { fetchPurchases(); }, [fetchPurchases]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm">
          <option value="">All statuses</option>
          <option value="ordered">Ordered</option>
          <option value="partial">Partial</option>
          <option value="received">Received</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <div className="ml-auto">
          <Button size="sm" onClick={() => setFormOpen(true)}><Plus size={14} /> New PO</Button>
        </div>
      </div>

      <Card className="overflow-x-auto p-0">
        {loading && <div className="grid place-items-center py-16"><Loader2 className="animate-spin text-brand-600" size={28} /></div>}
        {error && <div className="p-4 text-rose-600">{error}</div>}
        {data && data.total === 0 && (
          <div className="py-16 text-center">
            <ShoppingCart className="mx-auto text-ink-300" size={40} />
            <p className="mt-3 text-ink-500">No purchase orders yet.</p>
            <Button size="sm" className="mt-3" onClick={() => setFormOpen(true)}><Plus size={14} /> Create your first PO</Button>
          </div>
        )}
        {data && data.total > 0 && (
          <>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-100 text-xs font-semibold uppercase text-ink-500">
                  <th className="px-4 py-3">PO #</th>
                  <th className="px-4 py-3 hidden sm:table-cell">Supplier</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Due</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-center">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {data.rows.map((p) => (
                  <tr key={p._id} className="hover:bg-ink-50">
                    <td className="px-4 py-3 font-mono text-xs">{p.poNumber}</td>
                    <td className="px-4 py-3 hidden sm:table-cell text-ink-600">{p.supplier?.name || '—'}</td>
                    <td className="px-4 py-3 text-ink-500">{formatDate(p.createdAt)}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatCurrency(p.grandTotal)}</td>
                    <td className="px-4 py-3 text-right">{p.amountDue > 0 ? <span className="text-rose-600">{formatCurrency(p.amountDue)}</span> : <span className="text-ink-300">—</span>}</td>
                    <td className="px-4 py-3 text-center"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLES[p.status] || 'bg-ink-100 text-ink-600'}`}>{p.status}</span></td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => setReceiveId(p._id)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-brand-600" title="Receive / pay"><Eye size={15} /></button>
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

      {formOpen && <PurchaseForm onClose={() => setFormOpen(false)} onDone={() => { setFormOpen(false); fetchPurchases(); }} />}
      {receiveId && <ReceiveModal purchaseId={receiveId} onClose={() => setReceiveId(null)} onDone={fetchPurchases} />}
    </div>
  );
}
