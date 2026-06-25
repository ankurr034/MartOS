import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import Modal from '../../components/ui/Modal.jsx';
import api, { apiError } from '../../lib/api.js';
import { formatCurrency, formatDateTime } from '../../lib/format.js';

const STATUS_STYLES = {
  paid: 'bg-accent-50 text-accent-700',
  partial: 'bg-amber-100 text-amber-700',
  unpaid: 'bg-rose-100 text-rose-700',
};

export default function SaleDetailModal({ saleId, onClose }) {
  const [sale, setSale] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get(`/sales/${saleId}`)
      .then((res) => { if (active) setSale(res.data); })
      .catch((err) => { if (active) setError(apiError(err)); });
    return () => { active = false; };
  }, [saleId]);

  return (
    <Modal title={sale ? `Invoice ${sale.invoiceNumber}` : 'Sale'} onClose={onClose} size="lg">
      {error && <div className="text-rose-600">{error}</div>}
      {!sale && !error && <div className="grid place-items-center py-12"><Loader2 className="animate-spin text-brand-600" size={26} /></div>}
      {sale && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <div className="text-ink-600">
              <div>{formatDateTime(sale.createdAt)}</div>
              <div className="text-ink-400">
                Cashier: {sale.cashier?.name || '—'} · Customer: {sale.customer?.name || 'Walk-in'}
                {sale.customer?.phone ? ` (${sale.customer.phone})` : ''}
              </div>
            </div>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[sale.paymentStatus] || 'bg-ink-100 text-ink-600'}`}>
              {sale.paymentStatus} · {sale.status}
            </span>
          </div>

          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-xs uppercase text-ink-500">
                <th className="py-2">Item</th>
                <th className="py-2 text-right">Qty</th>
                <th className="py-2 text-right">Price</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {sale.items.map((it, i) => (
                <tr key={i}>
                  <td className="py-2">{it.name}{it.sku && <span className="ml-1 text-xs text-ink-400">({it.sku})</span>}</td>
                  <td className="py-2 text-right">{it.quantity}</td>
                  <td className="py-2 text-right">{formatCurrency(it.unitPrice)}</td>
                  <td className="py-2 text-right font-medium">{formatCurrency(it.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ml-auto max-w-xs space-y-1 text-sm">
            <Row label="Subtotal" value={formatCurrency(sale.subTotal)} />
            {sale.totalDiscount > 0 && <Row label="Discount" value={`− ${formatCurrency(sale.totalDiscount)}`} />}
            {sale.totalTax > 0 && <Row label="Tax (GST)" value={formatCurrency(sale.totalTax)} />}
            {sale.roundOff !== 0 && <Row label="Round off" value={formatCurrency(sale.roundOff)} />}
            <div className="flex justify-between border-t border-ink-200 pt-1.5 text-base font-bold">
              <span>Grand total</span><span>{formatCurrency(sale.grandTotal)}</span>
            </div>
            <Row label="Paid" value={formatCurrency(sale.amountPaid)} />
            {sale.amountDue > 0 && <Row label="Due (khata)" value={formatCurrency(sale.amountDue)} danger />}
            {sale.changeReturned > 0 && <Row label="Change" value={formatCurrency(sale.changeReturned)} />}
          </div>

          {sale.payments?.length > 0 && (
            <div className="text-xs text-ink-500">
              Payments: {sale.payments.map((p) => `${p.mode} ${formatCurrency(p.amount)}${p.reference ? ` (Txn ${p.reference})` : ''}`).join(' · ')}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

function Row({ label, value, danger }) {
  return (
    <div className="flex justify-between">
      <span className="text-ink-500">{label}</span>
      <span className={danger ? 'font-medium text-rose-600' : 'text-ink-800'}>{value}</span>
    </div>
  );
}
