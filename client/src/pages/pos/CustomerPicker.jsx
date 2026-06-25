import { useState, useEffect, useRef, useCallback } from 'react';
import { Search, UserPlus, User, X, Loader2, Phone } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { apiError } from '../../lib/api.js';

/**
 * Attach a customer to the current bill. Cashier-friendly search over
 * /customers (name / phone), plus a quick "Add new customer" form so a name &
 * details can be captured right at the counter. When a customer is picked we
 * show a compact chip; otherwise the bill stays "Walk-in". Hides itself if the
 * CRM feature isn't on the current plan (the endpoint answers 403).
 */
export default function CustomerPicker({ customer, onSelect, onClear }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [adding, setAdding] = useState(false); // quick-add form open?
  const boxRef = useRef(null);

  const runSearch = useCallback(async (q) => {
    setLoading(true);
    try {
      const { data } = await api.get('/customers', { params: { search: q, limit: 8 } });
      setResults(data.rows || []);
    } catch (err) {
      // CRM not in plan (or forbidden) — disable the picker entirely.
      if (err.response?.status === 403) setUnavailable(true);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced live search while the dropdown is open and no customer is picked.
  useEffect(() => {
    if (customer || unavailable || !open) return;
    const t = setTimeout(() => runSearch(query.trim()), query ? 200 : 0);
    return () => clearTimeout(t);
  }, [query, open, customer, unavailable, runSearch]);

  // Close the dropdown on outside click.
  useEffect(() => {
    function onClick(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  if (unavailable) return null;

  function pick(c) {
    onSelect(c);
    setQuery('');
    setResults([]);
    setOpen(false);
    setAdding(false);
  }

  // Selected state — compact chip with a clear button.
  if (customer) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white">
          {(customer.name || '?').charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-ink-900">{customer.name}</div>
          {customer.phone && (
            <div className="flex items-center gap-1 text-xs text-ink-500">
              <Phone size={11} /> {customer.phone}
            </div>
          )}
        </div>
        <button
          onClick={onClear}
          className="rounded-md p-1 text-ink-400 hover:bg-white hover:text-rose-600"
          title="Remove customer (walk-in)"
        >
          <X size={15} />
        </button>
      </div>
    );
  }

  // Empty state — search box with a results dropdown.
  return (
    <div className="relative" ref={boxRef}>
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          placeholder="Add customer (name / phone)…"
          className="w-full rounded-lg border border-ink-200 bg-white py-2 pl-9 pr-8 text-sm placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-400"
        />
        {loading && (
          <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-brand-500" />
        )}
      </div>

      {open && !adding && (
        <div className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-ink-100 bg-white py-1 shadow-lift">
          {results.length === 0 && !loading && (
            <div className="flex items-center gap-2 px-3 py-3 text-xs text-ink-400">
              <UserPlus size={14} />
              {query ? 'No matching customer.' : 'Type a name or phone to search.'}
            </div>
          )}
          {results.map((c) => (
            <button
              key={c._id}
              onClick={() => pick(c)}
              className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-brand-50"
            >
              <User size={15} className="shrink-0 text-ink-400" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink-900">{c.name}</span>
                <span className="block text-xs text-ink-500">{c.phone}</span>
              </span>
              {c.creditBalance > 0 && (
                <span className="shrink-0 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-600">
                  Due ₹{c.creditBalance}
                </span>
              )}
            </button>
          ))}

          {/* Quick-add: capture a brand-new customer's details on the bill. */}
          <button
            onClick={() => setAdding(true)}
            className="mt-1 flex w-full items-center gap-2 border-t border-ink-100 px-3 py-2.5 text-left text-sm font-medium text-brand-700 hover:bg-brand-50"
          >
            <UserPlus size={15} /> Add new customer{query ? ` “${query}”` : ''}
          </button>
        </div>
      )}

      {open && adding && (
        <QuickAddForm
          query={query}
          onCancel={() => setAdding(false)}
          onCreated={pick}
        />
      )}
    </div>
  );
}

/**
 * Inline new-customer form shown inside the picker dropdown. Name + phone are
 * required by the API; address is optional but lands on the printed bill.
 */
function QuickAddForm({ query, onCancel, onCreated }) {
  const digits = /^\d+$/.test(query.trim());
  const [form, setForm] = useState({
    name: digits ? '' : query.trim(),
    phone: digits ? query.trim() : '',
    line1: '', city: '',
  });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function save() {
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error('Name and phone are required');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.post('/customers', {
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: { line1: form.line1.trim(), city: form.city.trim() },
      });
      toast.success('Customer added');
      onCreated(data.data || data);
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="absolute z-30 mt-1 w-full space-y-2 rounded-lg border border-ink-100 bg-white p-3 shadow-lift">
      <div className="text-xs font-semibold uppercase tracking-wide text-ink-500">New customer</div>
      <input
        autoFocus value={form.name} onChange={set('name')} placeholder="Name *"
        className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
      />
      <input
        value={form.phone} onChange={set('phone')} placeholder="Phone *" inputMode="numeric"
        className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
      />
      <div className="grid grid-cols-2 gap-2">
        <input
          value={form.line1} onChange={set('line1')} placeholder="Address (optional)"
          className="rounded-lg border border-ink-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
        />
        <input
          value={form.city} onChange={set('city')} placeholder="City (optional)"
          className="rounded-lg border border-ink-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
        />
      </div>
      <div className="flex gap-2 pt-1">
        <button
          onClick={onCancel} disabled={saving}
          className="flex-1 rounded-lg border border-ink-200 px-3 py-2 text-sm font-medium text-ink-600 hover:bg-ink-50"
        >
          Cancel
        </button>
        <button
          onClick={save} disabled={saving}
          className="flex-[2] inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {saving ? <Loader2 size={15} className="animate-spin" /> : 'Save & attach'}
        </button>
      </div>
    </div>
  );
}
