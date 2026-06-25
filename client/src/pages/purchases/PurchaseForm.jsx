import { useState, useEffect, useCallback } from 'react';
import { Loader2, Trash2, Plus, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import api, { apiError } from '../../lib/api.js';
import { formatCurrency } from '../../lib/format.js';

// Create a purchase order: pick a supplier, add product lines, set qty + cost.
export default function PurchaseForm({ onClose, onDone }) {
  const [suppliers, setSuppliers] = useState([]);
  const [supplier, setSupplier] = useState('');
  const [expectedDate, setExpectedDate] = useState('');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState([]); // { product, name, sku, orderedQty, costPrice, gstRate }
  const [saving, setSaving] = useState(false);

  // Product picker
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    api.get('/suppliers?limit=100').then((res) => setSuppliers(res.data.rows)).catch(() => {});
  }, []);

  const search = useCallback(async (q) => {
    if (!q || q.trim().length < 1) { setResults([]); return; }
    setSearching(true);
    try {
      const res = await api.get(`/inventory/products?search=${encodeURIComponent(q)}&limit=8`);
      setResults(res.data.rows);
    } catch { /* ignore */ }
    finally { setSearching(false); }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => search(query), 250);
    return () => clearTimeout(t);
  }, [query, search]);

  function addLine(p) {
    if (lines.some((l) => l.product === p._id)) { toast('Already added', { icon: 'ℹ️' }); return; }
    setLines((ls) => [...ls, {
      product: p._id, name: p.name, sku: p.sku,
      orderedQty: 1, costPrice: p.costPrice || 0, gstRate: p.gstRate || 0,
    }]);
    setQuery(''); setResults([]);
  }

  function updateLine(idx, field, value) {
    setLines((ls) => ls.map((l, i) => (i === idx ? { ...l, [field]: value } : l)));
  }
  function removeLine(idx) {
    setLines((ls) => ls.filter((_, i) => i !== idx));
  }

  const subTotal = lines.reduce((s, l) => s + (Number(l.orderedQty) || 0) * (Number(l.costPrice) || 0), 0);
  const totalTax = lines.reduce((s, l) => s + ((Number(l.gstRate) || 0) / 100) * (Number(l.orderedQty) || 0) * (Number(l.costPrice) || 0), 0);
  const grandTotal = subTotal + totalTax;

  async function submit() {
    if (!supplier) return toast.error('Select a supplier');
    if (lines.length === 0) return toast.error('Add at least one item');
    setSaving(true);
    try {
      await api.post('/purchases', {
        supplier,
        expectedDate: expectedDate || undefined,
        notes,
        items: lines.map((l) => ({
          product: l.product, orderedQty: Number(l.orderedQty), costPrice: Number(l.costPrice), taxRate: Number(l.gstRate),
        })),
      });
      toast.success('Purchase order created');
      onDone();
    } catch (err) { toast.error(apiError(err)); }
    finally { setSaving(false); }
  }

  return (
    <Modal
      title="New purchase order"
      onClose={onClose}
      size="xl"
      footer={(
        <>
          <div className="mr-auto text-sm text-ink-600">Total: <strong className="text-ink-900">{formatCurrency(grandTotal)}</strong></div>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={saving}>
            {saving ? <Loader2 className="animate-spin" size={18} /> : 'Create PO'}
          </Button>
        </>
      )}
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-700">Supplier *</span>
            <select value={supplier} onChange={(e) => setSupplier(e.target.value)} className="w-full rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm">
              <option value="">Select supplier…</option>
              {suppliers.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-700">Expected date</span>
            <input type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} className="w-full rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm" />
          </label>
        </div>

        {/* Product picker */}
        <div className="relative">
          <span className="mb-1.5 block text-sm font-medium text-ink-700">Add products</span>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products by name or SKU…"
              className="w-full rounded-lg border border-ink-200 bg-white py-2.5 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
            />
          </div>
          {(results.length > 0 || searching) && (
            <div className="absolute z-10 mt-1 w-full rounded-lg border border-ink-200 bg-white shadow-lift">
              {searching && <div className="px-3 py-2 text-sm text-ink-400">Searching…</div>}
              {results.map((p) => (
                <button key={p._id} onClick={() => addLine(p)} className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-ink-50">
                  <span>{p.name} <span className="text-xs text-ink-400">{p.sku}</span></span>
                  <span className="flex items-center gap-1 text-brand-600"><Plus size={14} /> Add</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Line items */}
        {lines.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-xs uppercase text-ink-500">
                <th className="py-2">Item</th>
                <th className="py-2 text-right">Qty</th>
                <th className="py-2 text-right">Cost ₹</th>
                <th className="py-2 text-right">GST %</th>
                <th className="py-2 text-right">Line</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {lines.map((l, idx) => {
                const lineTotal = (Number(l.orderedQty) || 0) * (Number(l.costPrice) || 0) * (1 + (Number(l.gstRate) || 0) / 100);
                return (
                  <tr key={l.product}>
                    <td className="py-2">{l.name}<div className="text-xs text-ink-400">{l.sku}</div></td>
                    <td className="py-2 text-right">
                      <input type="number" min="1" value={l.orderedQty} onChange={(e) => updateLine(idx, 'orderedQty', e.target.value)} className="w-16 rounded border border-ink-200 px-2 py-1 text-right text-sm" />
                    </td>
                    <td className="py-2 text-right">
                      <input type="number" min="0" step="0.01" value={l.costPrice} onChange={(e) => updateLine(idx, 'costPrice', e.target.value)} className="w-20 rounded border border-ink-200 px-2 py-1 text-right text-sm" />
                    </td>
                    <td className="py-2 text-right">
                      <input type="number" min="0" value={l.gstRate} onChange={(e) => updateLine(idx, 'gstRate', e.target.value)} className="w-14 rounded border border-ink-200 px-2 py-1 text-right text-sm" />
                    </td>
                    <td className="py-2 text-right font-medium">{formatCurrency(lineTotal)}</td>
                    <td className="py-2 text-right">
                      <button onClick={() => removeLine(idx)} className="text-ink-400 hover:text-rose-600"><Trash2 size={15} /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <div className="ml-auto max-w-xs space-y-1 text-sm">
          <div className="flex justify-between text-ink-500"><span>Subtotal</span><span>{formatCurrency(subTotal)}</span></div>
          <div className="flex justify-between text-ink-500"><span>GST</span><span>{formatCurrency(totalTax)}</span></div>
          <div className="flex justify-between border-t border-ink-200 pt-1 text-base font-bold"><span>Total</span><span>{formatCurrency(grandTotal)}</span></div>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-700">Notes</span>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm" />
        </label>
      </div>
    </Modal>
  );
}
