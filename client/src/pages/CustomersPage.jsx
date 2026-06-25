import { useState, useEffect, useCallback } from 'react';
import {
  Search, Plus, ChevronLeft, ChevronRight, Loader2, Users, Pencil, Trash2, Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import api, { apiError } from '../lib/api.js';
import { formatCurrency } from '../lib/format.js';
import CustomerForm from './customers/CustomerForm.jsx';
import LedgerModal from './customers/LedgerModal.jsx';

const SEGMENT_STYLES = {
  vip: 'bg-amber-100 text-amber-700',
  regular: 'bg-brand-50 text-brand-700',
  new: 'bg-ink-100 text-ink-600',
};

export default function CustomersPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [duesOnly, setDuesOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [ledgerFor, setLedgerFor] = useState(null);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (duesOnly) params.set('duesOnly', 'true');
      params.set('page', page);
      params.set('limit', 20);
      const res = await api.get(`/customers?${params}`);
      setData(res.data);
      setError('');
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, [search, duesOnly, page]);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  async function handleDelete(c) {
    if (!window.confirm(`Deactivate "${c.name}"?`)) return;
    try {
      await api.delete(`/customers/${c._id}`);
      toast.success('Customer deactivated');
      fetchCustomers();
    } catch (err) { toast.error(apiError(err)); }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            type="text" placeholder="Search by name or phone…"
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full rounded-lg border border-ink-200 bg-white py-2.5 pl-9 pr-3 text-sm placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-400"
          />
        </div>
        <label className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-medium text-rose-700 cursor-pointer select-none">
          <input type="checkbox" checked={duesOnly} onChange={(e) => { setDuesOnly(e.target.checked); setPage(1); }} className="accent-rose-600" />
          <Wallet size={14} /> Has dues
        </label>
        <div className="ml-auto">
          <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus size={14} /> Add customer
          </Button>
        </div>
      </div>

      <Card className="overflow-x-auto p-0">
        {loading && <div className="grid place-items-center py-16"><Loader2 className="animate-spin text-brand-600" size={28} /></div>}
        {error && <div className="p-4 text-rose-600">{error}</div>}
        {data && data.total === 0 && (
          <div className="py-16 text-center">
            <Users className="mx-auto text-ink-300" size={40} />
            <p className="mt-3 text-ink-500">No customers yet.</p>
            <Button size="sm" className="mt-3" onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus size={14} /> Add your first customer
            </Button>
          </div>
        )}
        {data && data.total > 0 && (
          <>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-100 text-xs font-semibold uppercase text-ink-500">
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3 hidden sm:table-cell">Segment</th>
                  <th className="px-4 py-3 text-right">Orders</th>
                  <th className="px-4 py-3 text-right">Spent</th>
                  <th className="px-4 py-3 text-right">Dues</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {data.rows.map((c) => (
                  <tr key={c._id} className="hover:bg-ink-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-ink-900">{c.name}</div>
                      <div className="text-xs text-ink-400">{c.phone}</div>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${SEGMENT_STYLES[c.segment] || SEGMENT_STYLES.new}`}>{c.segment}</span>
                    </td>
                    <td className="px-4 py-3 text-right text-ink-600">{c.totalOrders || 0}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs">{formatCurrency(c.totalSpent || 0)}</td>
                    <td className="px-4 py-3 text-right">
                      {c.creditBalance > 0
                        ? <span className="font-medium text-rose-600">{formatCurrency(c.creditBalance)}</span>
                        : <span className="text-ink-300">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => setLedgerFor(c)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-accent-600" title="Khata / ledger"><Wallet size={15} /></button>
                        <button onClick={() => { setEditing(c); setFormOpen(true); }} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-brand-600" title="Edit"><Pencil size={15} /></button>
                        <button onClick={() => handleDelete(c)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-rose-600" title="Deactivate"><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between border-t border-ink-100 px-4 py-3">
              <span className="text-sm text-ink-500">
                Showing {(data.page - 1) * data.perPage + 1}–{Math.min(data.page * data.perPage, data.total)} of {data.total}
              </span>
              <div className="flex items-center gap-2">
                <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100 disabled:opacity-30"><ChevronLeft size={18} /></button>
                <span className="text-sm font-medium text-ink-700">{page} / {data.pages}</span>
                <button disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)} className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100 disabled:opacity-30"><ChevronRight size={18} /></button>
              </div>
            </div>
          </>
        )}
      </Card>

      {formOpen && (
        <CustomerForm customer={editing} onClose={() => { setFormOpen(false); setEditing(null); }} onDone={() => { setFormOpen(false); setEditing(null); fetchCustomers(); }} />
      )}
      {ledgerFor && (
        <LedgerModal customer={ledgerFor} onClose={() => setLedgerFor(null)} onDone={fetchCustomers} />
      )}
    </div>
  );
}
