import { useState, useEffect, useCallback } from 'react';
import { Loader2, IndianRupee } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import api, { apiError } from '../../lib/api.js';
import { formatCurrency, formatDateTime } from '../../lib/format.js';

const MODES = ['cash', 'upi', 'card'];

export default function LedgerModal({ customer, onClose, onDone }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState('cash');
  const [saving, setSaving] = useState(false);

  const fetchLedger = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/customers/${customer._id}/ledger`);
      setData(res.data);
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setLoading(false);
    }
  }, [customer._id]);

  useEffect(() => { fetchLedger(); }, [fetchLedger]);

  async function recordPayment(e) {
    e.preventDefault();
    const amt = Number(amount);
    if (!amt || amt <= 0) return toast.error('Enter an amount');
    setSaving(true);
    try {
      await api.post(`/customers/${customer._id}/payment`, { amount: amt, mode });
      toast.success('Payment recorded');
      setAmount('');
      await fetchLedger();
      onDone?.();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  const balance = data?.customer?.creditBalance ?? customer.creditBalance ?? 0;

  return (
    <Modal title={`Khata — ${customer.name}`} onClose={onClose} size="lg">
      {loading ? (
        <div className="grid place-items-center py-12"><Loader2 className="animate-spin text-brand-600" size={26} /></div>
      ) : (
        <div className="space-y-5">
          {/* Balance + record payment */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-ink-50 p-4">
            <div>
              <div className="text-xs font-semibold uppercase text-ink-500">Outstanding due</div>
              <div className={`text-2xl font-bold ${balance > 0 ? 'text-rose-600' : 'text-accent-600'}`}>
                {formatCurrency(balance)}
              </div>
            </div>
            <form onSubmit={recordPayment} className="flex items-end gap-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-600">Record payment</label>
                <div className="relative">
                  <IndianRupee size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400" />
                  <input
                    type="number" value={amount} onChange={(e) => setAmount(e.target.value)}
                    placeholder="Amount" min="1"
                    className="w-32 rounded-lg border border-ink-200 py-2 pl-7 pr-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
                  />
                </div>
              </div>
              <select value={mode} onChange={(e) => setMode(e.target.value)} className="rounded-lg border border-ink-200 px-2 py-2 text-sm">
                {MODES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? <Loader2 className="animate-spin" size={16} /> : 'Receive'}
              </Button>
            </form>
          </div>

          {/* Credit sales */}
          <div>
            <h4 className="mb-2 text-sm font-semibold text-ink-700">Credit sales</h4>
            {data.creditSales.length === 0 ? (
              <p className="rounded-lg bg-ink-50 px-3 py-3 text-sm text-ink-400">No outstanding credit bills.</p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead><tr className="text-xs uppercase text-ink-500">
                  <th className="py-1.5">Invoice</th><th className="py-1.5 text-right">Total</th>
                  <th className="py-1.5 text-right">Due</th><th className="py-1.5 text-right">Date</th>
                </tr></thead>
                <tbody className="divide-y divide-ink-100">
                  {data.creditSales.map((s) => (
                    <tr key={s._id}>
                      <td className="py-2 font-mono text-xs">{s.invoiceNumber}</td>
                      <td className="py-2 text-right">{formatCurrency(s.grandTotal)}</td>
                      <td className="py-2 text-right font-medium text-rose-600">{formatCurrency(s.amountDue)}</td>
                      <td className="py-2 text-right text-ink-500">{formatDateTime(s.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Repayments */}
          <div>
            <h4 className="mb-2 text-sm font-semibold text-ink-700">Repayment history</h4>
            {data.repayments.length === 0 ? (
              <p className="rounded-lg bg-ink-50 px-3 py-3 text-sm text-ink-400">No repayments yet.</p>
            ) : (
              <ul className="divide-y divide-ink-100 text-sm">
                {data.repayments.map((r, i) => (
                  <li key={i} className="flex items-center justify-between py-2">
                    <span className="text-ink-600">{formatDateTime(r.paidAt)} · <span className="uppercase text-ink-400">{r.mode}</span></span>
                    <span className="font-medium text-accent-600">{formatCurrency(r.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
