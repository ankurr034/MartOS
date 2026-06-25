import { useState, useEffect, useCallback } from 'react';
import { Loader2, PackageCheck, IndianRupee } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import api, { apiError } from '../../lib/api.js';
import { formatCurrency } from '../../lib/format.js';

const MODES = ['cash', 'upi', 'card', 'credit'];

// View a PO: receive goods (per-line qty) and record supplier payments.
export default function ReceiveModal({ purchaseId, onClose, onDone }) {
  const [po, setPo] = useState(null);
  const [receipts, setReceipts] = useState({}); // itemId -> qty
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('cash');
  const [busy, setBusy] = useState(false);

  const fetchPo = useCallback(async () => {
    try {
      const res = await api.get(`/purchases/${purchaseId}`);
      setPo(res.data);
      // Pre-fill receipts with the outstanding qty per line.
      const init = {};
      res.data.items.forEach((it) => { init[it._id] = it.orderedQty - it.receivedQty; });
      setReceipts(init);
    } catch (err) { toast.error(apiError(err)); }
  }, [purchaseId]);

  useEffect(() => { fetchPo(); }, [fetchPo]);

  async function receive() {
    setBusy(true);
    try {
      await api.post(`/purchases/${purchaseId}/receive`, {
        receipts: po.items.map((it) => ({
          itemId: it._id,
          receivedQty: it.receivedQty + (Number(receipts[it._id]) || 0),
        })),
      });
      toast.success('Goods received — stock updated');
      await fetchPo();
      onDone?.();
    } catch (err) { toast.error(apiError(err)); }
    finally { setBusy(false); }
  }

  async function pay() {
    const amt = Number(payAmount);
    if (!amt || amt <= 0) return toast.error('Enter an amount');
    setBusy(true);
    try {
      await api.post(`/purchases/${purchaseId}/payment`, { amount: amt, mode: payMode });
      toast.success('Payment recorded');
      setPayAmount('');
      await fetchPo();
      onDone?.();
    } catch (err) { toast.error(apiError(err)); }
    finally { setBusy(false); }
  }

  if (!po) {
    return <Modal title="Purchase order" onClose={onClose}><div className="grid place-items-center py-12"><Loader2 className="animate-spin text-brand-600" size={26} /></div></Modal>;
  }

  const fullyReceived = po.status === 'received';

  return (
    <Modal title={`PO ${po.poNumber} — ${po.supplier?.name || ''}`} onClose={onClose} size="lg">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
            po.status === 'received' ? 'bg-accent-50 text-accent-700'
            : po.status === 'partial' ? 'bg-amber-100 text-amber-700'
            : po.status === 'cancelled' ? 'bg-rose-100 text-rose-700' : 'bg-ink-100 text-ink-600'
          }`}>{po.status}</span>
          <span className="text-ink-600">Total {formatCurrency(po.grandTotal)} · Due <strong className={po.amountDue > 0 ? 'text-rose-600' : 'text-accent-600'}>{formatCurrency(po.amountDue)}</strong></span>
        </div>

        {/* Receive lines */}
        <div>
          <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-ink-700"><PackageCheck size={15} /> Receive goods</h4>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-xs uppercase text-ink-500">
                <th className="py-2">Item</th>
                <th className="py-2 text-right">Ordered</th>
                <th className="py-2 text-right">Received</th>
                <th className="py-2 text-right">Receive now</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {po.items.map((it) => {
                const remaining = it.orderedQty - it.receivedQty;
                return (
                  <tr key={it._id}>
                    <td className="py-2">{it.name}<div className="text-xs text-ink-400">{it.sku}</div></td>
                    <td className="py-2 text-right">{it.orderedQty}</td>
                    <td className="py-2 text-right">{it.receivedQty}</td>
                    <td className="py-2 text-right">
                      <input
                        type="number" min="0" max={remaining} disabled={fullyReceived || remaining <= 0}
                        value={receipts[it._id] ?? 0}
                        onChange={(e) => setReceipts((r) => ({ ...r, [it._id]: e.target.value }))}
                        className="w-20 rounded border border-ink-200 px-2 py-1 text-right text-sm disabled:bg-ink-50"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!fullyReceived && po.status !== 'cancelled' && (
            <div className="mt-3 text-right">
              <Button size="sm" onClick={receive} disabled={busy}>{busy ? <Loader2 className="animate-spin" size={16} /> : 'Confirm receipt'}</Button>
            </div>
          )}
        </div>

        {/* Payment */}
        {po.amountDue > 0 && po.status !== 'cancelled' && (
          <div className="rounded-xl bg-ink-50 p-3">
            <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-ink-700"><IndianRupee size={15} /> Record payment to supplier</h4>
            <div className="flex items-end gap-2">
              <input type="number" min="1" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} placeholder="Amount ₹" className="w-32 rounded-lg border border-ink-200 px-3 py-2 text-sm" />
              <select value={payMode} onChange={(e) => setPayMode(e.target.value)} className="rounded-lg border border-ink-200 px-2 py-2 text-sm">
                {MODES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              <Button size="sm" onClick={pay} disabled={busy}>Pay</Button>
            </div>
          </div>
        )}

        {po.payments?.length > 0 && (
          <div className="text-xs text-ink-500">
            Paid: {po.payments.map((p) => `${p.mode} ${formatCurrency(p.amount)}`).join(' · ')}
          </div>
        )}
      </div>
    </Modal>
  );
}
