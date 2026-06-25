/**
 * Client-side bill math for the POS screen.
 *
 * This MIRRORS server/src/modules/pos/pos.service.createSale so the cashier
 * sees the same grand total the backend will compute. The server stays the
 * source of truth — these numbers are for live display only.
 *
 * A cart line looks like:
 *   { product, name, sku, unit, sellingPrice, gstRate, stock, trackInventory,
 *     quantity, unitPrice, discountValue, discountType }
 * billDiscount: { type: 'percentage'|'flat', value }
 */

const round2 = (n) => Math.round(n * 100) / 100;

export function computeTotals(items, billDiscount) {
  // 1) Line base + per-item discount.
  const lines = items.map((it) => {
    const qty = Math.max(1, Number(it.quantity) || 1);
    const unitPrice = Number(it.unitPrice ?? it.sellingPrice) || 0;
    const base = qty * unitPrice;

    let itemDiscount = 0;
    if (it.discountValue && Number(it.discountValue) > 0) {
      itemDiscount = it.discountType === 'percentage'
        ? round2((Number(it.discountValue) / 100) * base)
        : round2(Number(it.discountValue));
    }
    const afterItem = Math.max(0, base - itemDiscount);
    return { qty, unitPrice, base, itemDiscount, lineTotal: afterItem, gstRate: Number(it.gstRate) || 0 };
  });

  const subTotal = round2(lines.reduce((s, l) => s + l.base, 0));
  const itemDiscountTotal = round2(lines.reduce((s, l) => s + l.itemDiscount, 0));

  // 2) Bill-level discount, spread proportionally across lines.
  let billDiscountAmount = 0;
  const afterItemSum = lines.reduce((s, l) => s + l.lineTotal, 0);
  if (billDiscount && Number(billDiscount.value) > 0 && afterItemSum > 0) {
    billDiscountAmount = billDiscount.type === 'percentage'
      ? round2((Number(billDiscount.value) / 100) * afterItemSum)
      : round2(Math.min(Number(billDiscount.value), afterItemSum));
    for (const l of lines) {
      const share = (l.lineTotal / afterItemSum) * billDiscountAmount;
      l.lineTotal = round2(l.lineTotal - share);
    }
  }

  // 3) Tax on the discounted line total.
  let totalTax = 0;
  for (const l of lines) {
    if (l.gstRate > 0) {
      l.taxAmount = round2((l.gstRate / 100) * l.lineTotal);
      l.lineTotal = round2(l.lineTotal + l.taxAmount);
      totalTax += l.taxAmount;
    }
  }
  totalTax = round2(totalTax);

  // 4) Grand total + round-off to the nearest rupee.
  const beforeRound = lines.reduce((s, l) => s + l.lineTotal, 0);
  const grandTotal = Math.round(beforeRound);
  const roundOff = round2(grandTotal - beforeRound);

  return {
    subTotal,
    itemDiscountTotal,
    billDiscountAmount: round2(billDiscountAmount),
    totalDiscount: round2(itemDiscountTotal + billDiscountAmount),
    totalTax,
    roundOff,
    grandTotal,
  };
}
