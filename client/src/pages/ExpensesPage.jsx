import { useState, useEffect, useCallback } from 'react';
import {
  Plus, ChevronLeft, ChevronRight, Loader2, Wallet, Pencil, Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import api, { apiError } from '../lib/api.js';
import { formatCurrency, formatDate } from '../lib/format.js';
import ExpenseForm from './expenses/ExpenseForm.jsx';

const CATEGORIES = ['rent', 'electricity', 'salary', 'supplies', 'maintenance', 'marketing', 'transport', 'misc'];

export default function ExpensesPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category) params.set('category', category);
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      params.set('page', page);
      params.set('limit', 20);
      const res = await api.get(`/expenses?${params}`);
      setData(res.data);
      setError('');
    } catch (err) { setError(apiError(err)); }
    finally { setLoading(false); }
  }, [category, from, to, page]);

  useEffect(() => { fetchExpenses(); }, [fetchExpenses]);

  async function handleDelete(e) {
    if (!window.confirm(`Delete "${e.title}"?`)) return;
    try {
      await api.delete(`/expenses/${e._id}`);
      toast.success('Expense deleted');
      fetchExpenses();
    } catch (err) { toast.error(apiError(err)); }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm" />
        <span className="text-ink-400">→</span>
        <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm" />
        <div className="ml-auto">
          <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={14} /> Add expense</Button>
        </div>
      </div>

      {data && (
        <div className="flex flex-wrap gap-3">
          <Card className="flex-1 min-w-[180px] p-4">
            <div className="text-xs font-semibold uppercase text-ink-500">Total (filtered)</div>
            <div className="mt-1 text-2xl font-bold text-ink-900">{formatCurrency(data.totalAmount)}</div>
          </Card>
          {data.byCategory.slice(0, 3).map((c) => (
            <Card key={c.category} className="flex-1 min-w-[140px] p-4">
              <div className="text-xs font-semibold uppercase text-ink-500">{c.category}</div>
              <div className="mt-1 text-xl font-semibold text-ink-800">{formatCurrency(c.total)}</div>
            </Card>
          ))}
        </div>
      )}

      <Card className="overflow-x-auto p-0">
        {loading && <div className="grid place-items-center py-16"><Loader2 className="animate-spin text-brand-600" size={28} /></div>}
        {error && <div className="p-4 text-rose-600">{error}</div>}
        {data && data.total === 0 && (
          <div className="py-16 text-center">
            <Wallet className="mx-auto text-ink-300" size={40} />
            <p className="mt-3 text-ink-500">No expenses found.</p>
            <Button size="sm" className="mt-3" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={14} /> Add your first expense</Button>
          </div>
        )}
        {data && data.total > 0 && (
          <>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-100 text-xs font-semibold uppercase text-ink-500">
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3 hidden sm:table-cell">Category</th>
                  <th className="px-4 py-3 hidden md:table-cell">Paid via</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {data.rows.map((e) => (
                  <tr key={e._id} className="hover:bg-ink-50">
                    <td className="px-4 py-3 font-medium text-ink-900">{e.title}</td>
                    <td className="px-4 py-3 hidden sm:table-cell"><span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs text-ink-600">{e.category}</span></td>
                    <td className="px-4 py-3 hidden md:table-cell uppercase text-xs text-ink-500">{e.paymentMode}</td>
                    <td className="px-4 py-3 text-ink-600">{formatDate(e.date)}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatCurrency(e.amount)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => { setEditing(e); setFormOpen(true); }} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-brand-600" title="Edit"><Pencil size={15} /></button>
                        <button onClick={() => handleDelete(e)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-rose-600" title="Delete"><Trash2 size={15} /></button>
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
        <ExpenseForm expense={editing} onClose={() => { setFormOpen(false); setEditing(null); }} onDone={() => { setFormOpen(false); setEditing(null); fetchExpenses(); }} />
      )}
    </div>
  );
}
