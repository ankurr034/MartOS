import { Minus, Plus, Trash2, Percent, ShoppingCart, Pause, FolderOpen } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { formatCurrency } from '../../lib/format.js';
import { computeTotals } from '../../lib/posMath.js';
import CustomerPicker from './CustomerPicker.jsx';

/**
 * The right-hand cart: line items, bill discount, live totals and the
 * Hold / Charge actions. Pure presentation — all state lives in POSPage.
 */
export default function CartPanel({
  items,
  billDiscount,
  customer,
  heldCount,
  onSelectCustomer,
  onClearCustomer,
  onChangeQty,
  onChangeLineDiscount,
  onRemove,
  onChangeBillDiscount,
  onClear,
  onHold,
  onRetrieve,
  onCharge,
}) {
  const totals = computeTotals(items, billDiscount);
  const empty = items.length === 0;

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
        <h3 className="flex items-center gap-2 text-base font-semibold text-ink-900">
          <ShoppingCart size={18} className="text-brand-600" />
          Current bill
          {!empty && (
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">
              {items.length}
            </span>
          )}
        </h3>
        <div className="flex items-center gap-1">
          <button
            onClick={onRetrieve}
            className="relative inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-ink-500 hover:bg-ink-100 hover:text-ink-800"
            title="Retrieve a held bill"
          >
            <FolderOpen size={14} /> Held
            {heldCount > 0 && (
              <span className="ml-0.5 rounded-full bg-amber-100 px-1.5 text-[11px] font-bold text-amber-700">
                {heldCount}
              </span>
            )}
          </button>
          {!empty && (
            <button
              onClick={onClear}
              className="rounded-lg px-2 py-1 text-xs font-medium text-rose-500 hover:bg-rose-50"
              title="Clear cart"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Customer — attach a customer to put their details on the bill / khata. */}
      <div className="border-b border-ink-100 px-4 py-3">
        <CustomerPicker
          customer={customer}
          onSelect={onSelectCustomer}
          onClear={onClearCustomer}
        />
      </div>

      {/* Line items */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {empty ? (
          <div className="grid h-full place-items-center px-6 text-center">
            <div>
              <ShoppingCart className="mx-auto text-ink-300" size={44} />
              <p className="mt-3 text-sm text-ink-500">Cart is empty.</p>
              <p className="text-xs text-ink-400">Scan or tap a product to start a bill.</p>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-ink-100">
            {items.map((it) => {
              const lineBase = (Number(it.quantity) || 1) * (Number(it.unitPrice ?? it.sellingPrice) || 0);
              return (
                <li key={it.product} className="px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-ink-900">{it.name}</div>
                      <div className="text-xs text-ink-400">
                        {formatCurrency(it.unitPrice ?? it.sellingPrice)} / {it.unit || 'pcs'}
                        {it.gstRate > 0 && <span className="ml-1">· GST {it.gstRate}%</span>}
                      </div>
                    </div>
                    <button
                      onClick={() => onRemove(it.product)}
                      className="rounded-md p-1 text-ink-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Remove"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    {/* Qty stepper */}
                    <div className="inline-flex items-center rounded-lg border border-ink-200">
                      <button
                        onClick={() => onChangeQty(it.product, (Number(it.quantity) || 1) - 1)}
                        className="grid h-8 w-8 place-items-center text-ink-500 hover:text-brand-600"
                      >
                        <Minus size={14} />
                      </button>
                      <input
                        type="number"
                        min="1"
                        value={it.quantity}
                        onChange={(e) => onChangeQty(it.product, e.target.value)}
                        className="h-8 w-12 border-x border-ink-200 text-center text-sm focus:outline-none"
                      />
                      <button
                        onClick={() => onChangeQty(it.product, (Number(it.quantity) || 1) + 1)}
                        className="grid h-8 w-8 place-items-center text-ink-500 hover:text-brand-600"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    {/* Per-line discount */}
                    <div className="inline-flex items-center rounded-lg border border-ink-200">
                      <span className="grid h-8 w-7 place-items-center text-ink-400">
                        <Percent size={13} />
                      </span>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={it.discountValue || ''}
                        onChange={(e) => onChangeLineDiscount(it.product, 'value', e.target.value)}
                        className="h-8 w-12 text-center text-sm focus:outline-none"
                        title="Line discount"
                      />
                      <select
                        value={it.discountType || 'flat'}
                        onChange={(e) => onChangeLineDiscount(it.product, 'type', e.target.value)}
                        className="h-8 border-l border-ink-200 bg-transparent pl-1 pr-0.5 text-xs text-ink-600 focus:outline-none"
                      >
                        <option value="flat">₹</option>
                        <option value="percentage">%</option>
                      </select>
                    </div>

                    {/* Line total */}
                    <div className="ml-auto text-right text-sm font-semibold text-ink-900">
                      {formatCurrency(lineBase)}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Totals + actions */}
      <div className="border-t border-ink-100 px-4 py-3">
        {/* Bill discount row */}
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm text-ink-500">Bill discount</span>
          <div className="inline-flex items-center rounded-lg border border-ink-200">
            <input
              type="number"
              min="0"
              placeholder="0"
              value={billDiscount.value || ''}
              onChange={(e) => onChangeBillDiscount('value', e.target.value)}
              className="h-8 w-16 px-2 text-right text-sm focus:outline-none"
            />
            <select
              value={billDiscount.type}
              onChange={(e) => onChangeBillDiscount('type', e.target.value)}
              className="h-8 border-l border-ink-200 bg-transparent px-1 text-xs text-ink-600 focus:outline-none"
            >
              <option value="flat">₹</option>
              <option value="percentage">%</option>
            </select>
          </div>
        </div>

        <dl className="space-y-1 text-sm">
          <Row label="Subtotal" value={formatCurrency(totals.subTotal)} />
          {totals.totalDiscount > 0 && (
            <Row label="Discount" value={`− ${formatCurrency(totals.totalDiscount)}`} tone="accent" />
          )}
          {totals.totalTax > 0 && <Row label="GST" value={formatCurrency(totals.totalTax)} />}
          {totals.roundOff !== 0 && (
            <Row label="Round off" value={`${totals.roundOff > 0 ? '+' : ''}${formatCurrency(totals.roundOff)}`} />
          )}
        </dl>

        <div className="mt-2 flex items-center justify-between border-t border-ink-100 pt-2">
          <span className="text-base font-semibold text-ink-900">Total</span>
          <span className="text-2xl font-bold text-ink-900">{formatCurrency(totals.grandTotal)}</span>
        </div>

        <div className="mt-3 flex gap-2">
          <Button variant="secondary" className="flex-1" disabled={empty} onClick={onHold}>
            <Pause size={16} /> Hold
          </Button>
          <Button className="flex-[2]" disabled={empty} onClick={() => onCharge(totals)}>
            Charge {formatCurrency(totals.grandTotal)}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, tone }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-ink-500">{label}</dt>
      <dd className={tone === 'accent' ? 'font-medium text-accent-600' : 'text-ink-700'}>{value}</dd>
    </div>
  );
}
