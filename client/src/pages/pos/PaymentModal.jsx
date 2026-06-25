import { useState, useMemo } from 'react';
import { X, Loader2, Banknote, Smartphone, CreditCard, NotebookPen } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { formatCurrency } from '../../lib/format.js';

// Payment modes mirror server constants (cash / upi / card / credit).
const MODES = [
  { value: 'cash', label: 'Cash', icon: Banknote },
  { value: 'upi', label: 'UPI', icon: Smartphone },
  { value: 'card', label: 'Card', icon: CreditCard },
  { value: 'credit', label: 'Khata', icon: NotebookPen },
];

// Quick cash tender buttons.
const QUICK = [100, 200, 500, 2000];

/**
 * Collects payment for the bill. Supports a single primary mode plus an
 * optional split; computes change (cash) or amount due (khata/credit).
 */
export default function PaymentModal({ grandTotal, customer, onClose, onConfirm }) {
  const [mode, setMode] = useState('cash');
  const [tendered, setTendered] = useState('');
  const [reference, setReference] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const paid = Number(tendered) || 0;
  const isCredit = mode === 'credit';
  // A khata (credit) sale must be billed to a known customer.
  const khataBlocked = isCredit && !customer;

  const { amountForPayment, change, due } = useMemo(() => {
    if (isCredit) {
      // Khata: nothing paid now, full amount due.
      return { amountForPayment: 0, change: 0, due: grandTotal };
    }
    // For cash, allow over-tender (change). Card/UPI default to exact.
    const amt = paid > 0 ? paid : grandTotal;
    return {
      amountForPayment: Math.min(amt, mode === 'cash' ? amt : grandTotal),
      change: Math.max(0, amt - grandTotal),
      due: Math.max(0, grandTotal - amt),
    };
  }, [paid, grandTotal, mode, isCredit]);

  async function handleConfirm() {
    setSubmitting(true);
    try {
      let payments;
      if (isCredit) {
        payments = [{ mode: 'credit', amount: 0 }];
      } else {
        // Pay exactly the bill amount in the chosen mode (cash change is implicit).
        const amount = mode === 'cash' ? Math.min(paid > 0 ? paid : grandTotal, grandTotal) : grandTotal;
        payments = [{ mode, amount, ...(reference ? { reference } : {}) }];
      }
      await onConfirm({ payments });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-lift">
        <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
          <h3 className="text-base font-semibold">Take payment</h3>
          <button onClick={onClose} className="text-ink-400 hover:text-ink-700"><X size={18} /></button>
        </div>

        <div className="space-y-4 px-5 py-4">
          {/* Amount due banner */}
          <div className="rounded-xl bg-brand-50 px-4 py-3 text-center">
            <div className="text-xs font-medium uppercase tracking-wide text-brand-600">Amount payable</div>
            <div className="text-3xl font-bold text-brand-700">{formatCurrency(grandTotal)}</div>
          </div>

          {/* Mode picker */}
          <div className="grid grid-cols-4 gap-2">
            {MODES.map((m) => {
              const active = mode === m.value;
              return (
                <button
                  key={m.value}
                  onClick={() => { setMode(m.value); setTendered(''); setReference(''); }}
                  className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-medium transition-colors
                    ${active
                      ? 'border-brand-500 bg-brand-50 text-brand-700'
                      : 'border-ink-200 text-ink-600 hover:bg-ink-50'}`}
                >
                  <m.icon size={18} />
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* Cash tender */}
          {mode === 'cash' && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink-700">Cash received</label>
              <input
                type="number"
                min="0"
                autoFocus
                value={tendered}
                onChange={(e) => setTendered(e.target.value)}
                placeholder={String(grandTotal)}
                className="w-full rounded-lg border border-ink-200 bg-white px-3.5 py-2.5 text-lg font-semibold text-ink-900 focus:outline-none focus:ring-2 focus:ring-brand-400"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  onClick={() => setTendered(String(grandTotal))}
                  className="rounded-lg border border-ink-200 px-3 py-1 text-xs font-medium text-ink-600 hover:bg-ink-50"
                >
                  Exact
                </button>
                {QUICK.filter((q) => q >= grandTotal).slice(0, 3).map((q) => (
                  <button
                    key={q}
                    onClick={() => setTendered(String(q))}
                    className="rounded-lg border border-ink-200 px-3 py-1 text-xs font-medium text-ink-600 hover:bg-ink-50"
                  >
                    ₹{q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* UPI / Card reference */}
          {(mode === 'upi' || mode === 'card') && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink-700">
                Reference <span className="text-ink-400">(optional)</span>
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder={mode === 'upi' ? 'UPI txn id' : 'Last 4 digits / approval code'}
                className="w-full rounded-lg border border-ink-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
              />
            </div>
          )}

          {/* Khata needs a customer to bill against. */}
          {khataBlocked && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-800">
              Select a customer in the bill before putting this sale on khata.
            </div>
          )}
          {isCredit && customer && (
            <div className="rounded-lg bg-ink-50 px-3 py-2 text-xs text-ink-600">
              On <span className="font-semibold text-ink-800">{customer.name}</span>’s khata
              {customer.phone ? ` · ${customer.phone}` : ''}
            </div>
          )}

          {/* Change / due readout */}
          <div className="flex items-center justify-between rounded-lg bg-ink-50 px-4 py-3">
            {isCredit ? (
              <>
                <span className="text-sm font-medium text-ink-600">On khata (due)</span>
                <span className="text-lg font-bold text-rose-600">{formatCurrency(due)}</span>
              </>
            ) : change > 0 ? (
              <>
                <span className="text-sm font-medium text-ink-600">Change to return</span>
                <span className="text-lg font-bold text-accent-600">{formatCurrency(change)}</span>
              </>
            ) : (
              <>
                <span className="text-sm font-medium text-ink-600">Change</span>
                <span className="text-lg font-bold text-ink-400">{formatCurrency(0)}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex gap-3 border-t border-ink-100 px-5 py-4">
          <Button variant="secondary" className="flex-1" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button className="flex-[2]" onClick={handleConfirm} disabled={submitting || khataBlocked}>
            {submitting
              ? <Loader2 className="animate-spin" size={18} />
              : isCredit ? 'Confirm khata sale' : 'Complete sale'}
          </Button>
        </div>
      </div>
    </div>
  );
}
