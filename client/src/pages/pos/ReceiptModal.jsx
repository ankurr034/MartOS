import { CheckCircle2, Printer, Plus, X } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { formatCurrency, formatDateTime } from '../../lib/format.js';

/**
 * Success receipt shown after a completed sale. "Print" uses the browser's
 * native print dialog scoped to the receipt body via a print stylesheet
 * (see #pos-receipt in index.css). "New sale" resets the screen.
 */
export default function ReceiptModal({ sale, shopName, onNewSale, onClose }) {
  if (!sale) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="relative w-full max-w-sm rounded-2xl bg-white shadow-lift">
        {/* Success header (hidden when printing) */}
        <div className="flex flex-col items-center border-b border-ink-100 px-5 py-5 print:hidden">
          <CheckCircle2 className="text-accent-600" size={40} />
          <h3 className="mt-2 text-lg font-semibold text-ink-900">Sale complete</h3>
          <p className="text-sm text-ink-500">{sale.invoiceNumber}</p>
        </div>

        {/* Printable receipt */}
        <div id="pos-receipt" className="max-h-[55vh] overflow-y-auto px-5 py-4 text-sm">
          <div className="mb-3 text-center">
            <div className="text-base font-bold text-ink-900">{shopName || 'MartOS'}</div>
            <div className="text-xs text-ink-500">{formatDateTime(sale.createdAt)}</div>
            <div className="text-xs text-ink-500">Invoice: {sale.invoiceNumber}</div>
          </div>

          {/* Customer details (when the bill is attached to a customer) */}
          {sale.customer?.name && (
            <div className="mb-3 rounded-md border border-dashed border-ink-200 px-3 py-2 text-xs text-ink-600">
              <div className="font-semibold text-ink-800">Bill to: {sale.customer.name}</div>
              {sale.customer.phone && <div>Phone: {sale.customer.phone}</div>}
              {customerAddress(sale.customer.address) && (
                <div>{customerAddress(sale.customer.address)}</div>
              )}
            </div>
          )}

          <div className="border-y border-dashed border-ink-200 py-2">
            {sale.items.map((it, i) => (
              <div key={i} className="flex justify-between py-0.5">
                <span className="min-w-0 flex-1 truncate pr-2 text-ink-700">
                  {it.name} <span className="text-ink-400">× {it.quantity}</span>
                </span>
                <span className="font-medium text-ink-900">{formatCurrency(it.lineTotal)}</span>
              </div>
            ))}
          </div>

          <dl className="mt-2 space-y-0.5">
            <Line label="Subtotal" value={formatCurrency(sale.subTotal)} />
            {sale.totalDiscount > 0 && <Line label="Discount" value={`− ${formatCurrency(sale.totalDiscount)}`} />}
            {sale.totalTax > 0 && <Line label="GST" value={formatCurrency(sale.totalTax)} />}
            {sale.roundOff !== 0 && <Line label="Round off" value={formatCurrency(sale.roundOff)} />}
            <div className="flex justify-between border-t border-ink-200 pt-1 text-base font-bold text-ink-900">
              <span>Total</span><span>{formatCurrency(sale.grandTotal)}</span>
            </div>
          </dl>

          <dl className="mt-2 space-y-0.5 text-xs text-ink-500">
            {sale.payments.map((p, i) => (
              <div key={i}>
                <Line label={`Paid (${p.mode})`} value={formatCurrency(p.amount)} />
                {p.reference && <Line label="Txn ID" value={p.reference} />}
              </div>
            ))}
            {sale.changeReturned > 0 && <Line label="Change" value={formatCurrency(sale.changeReturned)} />}
            {sale.amountDue > 0 && <Line label="Due (khata)" value={formatCurrency(sale.amountDue)} />}
            {sale.loyaltyPointsEarned > 0 && (
              <Line label="Points earned" value={`+${sale.loyaltyPointsEarned}`} />
            )}
          </dl>

          <p className="mt-3 text-center text-xs text-ink-400">Thank you · Visit again!</p>
        </div>

        {/* Actions (hidden when printing) */}
        <div className="flex gap-3 border-t border-ink-100 px-5 py-4 print:hidden">
          <Button variant="secondary" className="flex-1" onClick={() => window.print()}>
            <Printer size={16} /> Print
          </Button>
          <Button className="flex-[2]" onClick={onNewSale}>
            <Plus size={16} /> New sale
          </Button>
        </div>

        <button
          onClick={onClose}
          className="absolute right-3 top-3 text-ink-400 hover:text-ink-700 print:hidden"
          aria-label="Close"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}

// Join the non-empty parts of a customer address into one printable line.
function customerAddress(addr) {
  if (!addr) return '';
  return [addr.line1, addr.city, addr.state, addr.pincode].filter(Boolean).join(', ');
}

function Line({ label, value }) {
  return (
    <div className="flex justify-between">
      <dt>{label}</dt><dd>{value}</dd>
    </div>
  );
}
