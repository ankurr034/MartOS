import { useState, useEffect, useCallback } from 'react';
import {
  Search, Plus, ChevronLeft, ChevronRight, Loader2, Truck, Pencil, Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import api, { apiError } from '../lib/api.js';
import { formatCurrency } from '../lib/format.js';
import SupplierForm from './suppliers/SupplierForm.jsx';

export default function SuppliersPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [duesOnly, setDuesOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const fetchSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (duesOnly) params.set('duesOnly', 'true');
      params.set('page', page);
      params.set('limit', 20);
      const res = await api.get(`/suppliers?${params}`);
      setData(res.data);
      setError('');
    } catch (err) { setError(apiError(err)); }
    finally { setLoading(false); }
  }, [search, duesOnly, page]);

  useEffect(() => { fetchSuppliers(); }, [fetchSuppliers]);

  async function handleDelete(s) {
    if (!window.confirm(`Deactivate "${s.name}"?`)) return;
    try {
      await api.delete(`/suppliers/${s._id}`);
      toast.success('Supplier deactivated');
      fetchSuppliers();
    } catch (err) { toast.error(apiError(err)); }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            type="text" placeholder="Search by name, phone or GSTIN…"
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full rounded-lg border border-ink-200 bg-white py-2.5 pl-9 pr-3 text-sm placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-400"
          />
        </div>
        <label className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-medium text-rose-700 cursor-pointer select-none">
          <input type="checkbox" checked={duesOnly} onChange={(e) => { setDuesOnly(e.target.checked); setPage(1); }} className="accent-rose-600" />
          Payable dues
        </label>
        <div className="ml-auto">
          <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus size={14} /> Add supplier
          </Button>
        </div>
      </div>

      <Card className="overflow-x-auto p-0">
        {loading && <div className="grid place-items-center py-16"><Loader2 className="animate-spin text-brand-600" size={28} /></div>}
        {error && <div className="p-4 text-rose-600">{error}</div>}
        {data && data.total === 0 && (
          <div className="py-16 text-center">
            <Truck className="mx-auto text-ink-300" size={40} />
            <p className="mt-3 text-ink-500">No suppliers yet.</p>
            <Button size="sm" className="mt-3" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={14} /> Add your first supplier</Button>
          </div>
        )}
        {data && data.total > 0 && (
          <>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-100 text-xs font-semibold uppercase text-ink-500">
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3 hidden sm:table-cell">Contact</th>
                  <th className="px-4 py-3 hidden md:table-cell">GSTIN</th>
                  <th className="px-4 py-3 text-right">Payable</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {data.rows.map((s) => (
                  <tr key={s._id} className="hover:bg-ink-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-ink-900">{s.name}</div>
                      {s.phone && <div className="text-xs text-ink-400">{s.phone}</div>}
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell text-ink-600">{s.contactPerson || '—'}</td>
                    <td className="px-4 py-3 hidden md:table-cell font-mono text-xs text-ink-500">{s.gstin || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      {s.outstandingBalance > 0
                        ? <span className="font-medium text-rose-600">{formatCurrency(s.outstandingBalance)}</span>
                        : <span className="text-ink-300">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => { setEditing(s); setFormOpen(true); }} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-brand-600" title="Edit"><Pencil size={15} /></button>
                        <button onClick={() => handleDelete(s)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-rose-600" title="Deactivate"><Trash2 size={15} /></button>
                      </div>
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

      {formOpen && (
        <SupplierForm supplier={editing} onClose={() => { setFormOpen(false); setEditing(null); }} onDone={() => { setFormOpen(false); setEditing(null); fetchSuppliers(); }} />
      )}
    </div>
  );
}
