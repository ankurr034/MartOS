import { useState, useEffect, useCallback } from 'react';
import { X, Loader2, Pause, Trash2, FolderOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { apiError } from '../../lib/api.js';
import { formatCurrency, formatDateTime } from '../../lib/format.js';

/**
 * Lists parked (held) bills so the cashier can resume one. Retrieving loads
 * the bill back into the cart and deletes the held copy.
 */
export default function HeldBillsModal({ onClose, onRetrieve, onCountChange }) {
  const [bills, setBills] = useState(null);
  const [busy, setBusy] = useState(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/pos/held');
      setBills(data);
      onCountChange?.(data.length);
    } catch (err) {
      toast.error(apiError(err));
      setBills([]);
    }
  }, [onCountChange]);

  useEffect(() => { load(); }, [load]);

  async function handleDelete(id) {
    setBusy(id);
    try {
      await api.delete(`/pos/held/${id}`);
      const next = bills.filter((b) => b._id !== id);
      setBills(next);
      onCountChange?.(next.length);
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(null);
    }
  }

  async function handleRetrieve(bill) {
    setBusy(bill._id);
    try {
      // Remove the held copy, then hand its items back to the cart.
      await api.delete(`/pos/held/${bill._id}`);
      onRetrieve(bill);
    } catch (err) {
      toast.error(apiError(err));
      setBusy(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-lift">
        <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
          <h3 className="flex items-center gap-2 text-base font-semibold">
            <Pause size={18} className="text-brand-600" /> Held bills
          </h3>
          <button onClick={onClose} className="text-ink-400 hover:text-ink-700"><X size={18} /></button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto px-2 py-2">
          {bills === null && (
            <div className="grid place-items-center py-12">
              <Loader2 className="animate-spin text-brand-600" size={24} />
            </div>
          )}
          {bills && bills.length === 0 && (
            <div className="grid place-items-center py-12 text-center">
              <FolderOpen className="text-ink-300" size={36} />
              <p className="mt-2 text-sm text-ink-500">No held bills.</p>
            </div>
          )}
          {bills && bills.length > 0 && (
            <ul className="divide-y divide-ink-100">
              {bills.map((b) => (
                <li key={b._id} className="flex items-center gap-3 px-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-ink-900">
                        {b.customer?.name || 'Walk-in'}
                      </span>
                      <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs text-ink-500">
                        {b.items?.length || 0} items
                      </span>
                    </div>
                    <div className="text-xs text-ink-400">
                      {formatDateTime(b.createdAt)}
                      {b.notes && <span className="ml-1">· {b.notes}</span>}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRetrieve(b)}
                    disabled={busy === b._id}
                    className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                  >
                    {busy === b._id ? '…' : 'Resume'}
                  </button>
                  <button
                    onClick={() => handleDelete(b._id)}
                    disabled={busy === b._id}
                    className="rounded-lg p-1.5 text-ink-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                    title="Discard"
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
