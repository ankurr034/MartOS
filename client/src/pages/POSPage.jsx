import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import api, { apiError } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { computeTotals } from '../lib/posMath.js';
import ProductSearch from './pos/ProductSearch.jsx';
import CartPanel from './pos/CartPanel.jsx';
import PaymentModal from './pos/PaymentModal.jsx';
import ReceiptModal from './pos/ReceiptModal.jsx';
import HeldBillsModal from './pos/HeldBillsModal.jsx';

const EMPTY_BILL_DISCOUNT = { type: 'flat', value: 0 };

// Build a fresh cart line from a product search result.
function lineFromProduct(p) {
  return {
    product: p._id,
    name: p.name,
    sku: p.sku,
    unit: p.unit,
    sellingPrice: p.sellingPrice,
    unitPrice: p.sellingPrice,
    gstRate: p.gstRate || 0,
    stock: p.stock,
    trackInventory: p.trackInventory !== false,
    quantity: 1,
    discountValue: 0,
    discountType: 'flat',
  };
}

export default function POSPage() {
  const { tenant } = useAuth();
  const [items, setItems] = useState([]);
  const [billDiscount, setBillDiscount] = useState(EMPTY_BILL_DISCOUNT);
  const [customer, setCustomer] = useState(null);
  const [heldCount, setHeldCount] = useState(0);

  const [payOpen, setPayOpen] = useState(false);
  const [payTotals, setPayTotals] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [heldOpen, setHeldOpen] = useState(false);

  // Keep the held-bill badge fresh on mount.
  const refreshHeldCount = useCallback(async () => {
    try {
      const { data } = await api.get('/pos/held');
      setHeldCount(data.length);
    } catch { /* badge is non-critical */ }
  }, []);
  useEffect(() => { refreshHeldCount(); }, [refreshHeldCount]);

  // ─── Cart mutations ────────────────────────────────────────────────────────
  function addItem(p) {
    setItems((prev) => {
      const existing = prev.find((it) => it.product === p._id);
      if (existing) {
        return prev.map((it) =>
          it.product === p._id ? { ...it, quantity: (Number(it.quantity) || 0) + 1 } : it);
      }
      return [...prev, lineFromProduct(p)];
    });
  }

  function changeQty(productId, qty) {
    const n = Math.max(1, parseInt(qty, 10) || 1);
    setItems((prev) => prev.map((it) => (it.product === productId ? { ...it, quantity: n } : it)));
  }

  function changeLineDiscount(productId, field, value) {
    const key = field === 'value' ? 'discountValue' : 'discountType';
    setItems((prev) => prev.map((it) => (it.product === productId ? { ...it, [key]: value } : it)));
  }

  function removeItem(productId) {
    setItems((prev) => prev.filter((it) => it.product !== productId));
  }

  function changeBillDiscount(field, value) {
    setBillDiscount((prev) => ({ ...prev, [field]: value }));
  }

  function resetBill() {
    setItems([]);
    setBillDiscount(EMPTY_BILL_DISCOUNT);
    setCustomer(null);
  }

  // ─── Hold / Retrieve ───────────────────────────────────────────────────────
  async function handleHold() {
    const totals = computeTotals(items, billDiscount);
    // Held bills are stored as Sale docs, so each item must satisfy the sale
    // item schema (name, quantity, unitPrice, lineTotal all required).
    const payload = {
      items: items.map((it) => ({
        product: it.product,
        name: it.name,
        sku: it.sku,
        quantity: Number(it.quantity) || 1,
        unitPrice: Number(it.unitPrice ?? it.sellingPrice) || 0,
        taxRate: it.gstRate || 0,
        discount: it.discountValue
          ? { type: it.discountType, value: Number(it.discountValue) }
          : {},
        lineTotal: (Number(it.quantity) || 1) * (Number(it.unitPrice ?? it.sellingPrice) || 0),
      })),
      subTotal: totals.subTotal,
      grandTotal: totals.grandTotal,
      customer: customer?._id || undefined,
      note: `${items.length} items`,
    };
    try {
      await api.post('/pos/hold', payload);
      toast.success('Bill held');
      resetBill();
      refreshHeldCount();
    } catch (err) {
      toast.error(apiError(err));
    }
  }

  function handleRetrieve(bill) {
    // Rebuild cart lines from the held sale's item snapshots.
    const restored = (bill.items || []).map((it) => ({
      product: typeof it.product === 'object' ? it.product._id : it.product,
      name: it.name,
      sku: it.sku,
      unit: it.unit || '',
      sellingPrice: it.unitPrice,
      unitPrice: it.unitPrice,
      gstRate: it.taxRate || 0,
      stock: Infinity, // unknown after round-trip; server re-validates on sale
      trackInventory: true,
      quantity: it.quantity,
      discountValue: it.discount?.value || 0,
      discountType: it.discount?.type || 'flat',
    }));
    setItems(restored);
    setBillDiscount(EMPTY_BILL_DISCOUNT);
    setCustomer(bill.customer || null);
    setHeldOpen(false);
    refreshHeldCount();
    toast.success('Bill resumed');
  }

  // ─── Checkout ──────────────────────────────────────────────────────────────
  function openPayment(totals) {
    if (items.length === 0) return;
    setPayTotals(totals);
    setPayOpen(true);
  }

  async function confirmPayment({ payments }) {
    const payload = {
      items: items.map((it) => ({
        product: it.product,
        quantity: Number(it.quantity) || 1,
        unitPrice: Number(it.unitPrice ?? it.sellingPrice) || undefined,
        discountValue: Number(it.discountValue) || 0,
        discountType: it.discountType || 'flat',
      })),
      billDiscount: Number(billDiscount.value) > 0
        ? { type: billDiscount.type, value: Number(billDiscount.value) }
        : undefined,
      customer: customer?._id || undefined,
      payments,
    };
    try {
      const { data } = await api.post('/pos/sale', payload);
      setPayOpen(false);
      resetBill();
      setReceipt(data);
      toast.success(`Sale ${data.invoiceNumber} complete`);
    } catch (err) {
      toast.error(apiError(err));
      throw err; // keep the modal open so the cashier can retry
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-7rem)] lg:grid-cols-[1fr_22rem] xl:grid-cols-[1fr_26rem]">
      {/* Left: product search — bounded height on mobile so its result grid
          scrolls inside the card; fills the row on desktop. */}
      <div className="h-[58vh] min-h-0 rounded-2xl border border-ink-100 bg-white p-4 shadow-card lg:h-auto">
        <ProductSearch onPick={addItem} />
      </div>

      {/* Right: cart — taller on mobile so totals + Charge stay reachable. */}
      <div className="h-[70vh] min-h-0 rounded-2xl border border-ink-100 bg-white shadow-card lg:h-auto">
        <CartPanel
          items={items}
          billDiscount={billDiscount}
          customer={customer}
          heldCount={heldCount}
          onSelectCustomer={setCustomer}
          onClearCustomer={() => setCustomer(null)}
          onChangeQty={changeQty}
          onChangeLineDiscount={changeLineDiscount}
          onRemove={removeItem}
          onChangeBillDiscount={changeBillDiscount}
          onClear={resetBill}
          onHold={handleHold}
          onRetrieve={() => setHeldOpen(true)}
          onCharge={openPayment}
        />
      </div>

      {/* Modals */}
      {payOpen && (
        <PaymentModal
          grandTotal={payTotals.grandTotal}
          customer={customer}
          onClose={() => setPayOpen(false)}
          onConfirm={confirmPayment}
        />
      )}
      {receipt && (
        <ReceiptModal
          sale={receipt}
          shopName={tenant?.name}
          onNewSale={() => setReceipt(null)}
          onClose={() => setReceipt(null)}
        />
      )}
      {heldOpen && (
        <HeldBillsModal
          onClose={() => setHeldOpen(false)}
          onRetrieve={handleRetrieve}
          onCountChange={setHeldCount}
        />
      )}
    </div>
  );
}
