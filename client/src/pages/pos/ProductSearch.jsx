import { useState, useEffect, useRef, useCallback } from 'react';
import { Search, Loader2, PackageOpen, ScanLine } from 'lucide-react';
import api, { apiError } from '../../lib/api.js';
import { formatCurrency } from '../../lib/format.js';

/**
 * Product search + clickable result grid for the billing screen.
 * - Autofocuses so a USB barcode scanner (acts as a keyboard) "just works".
 * - On Enter with an exact single result, adds it immediately and clears —
 *   the scan-scan-scan flow a cashier expects.
 * - Debounced live search as you type.
 */
export default function ProductSearch({ onPick }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  const runSearch = useCallback(async (q) => {
    setLoading(true);
    try {
      const { data } = await api.get('/pos/search', { params: { q } });
      setResults(data);
      return data;
    } catch (err) {
      setResults([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load + debounced live search.
  useEffect(() => {
    const t = setTimeout(() => { runSearch(query); }, query ? 200 : 0);
    return () => clearTimeout(t);
  }, [query, runSearch]);

  // Keep focus on the search box for uninterrupted scanning.
  useEffect(() => { inputRef.current?.focus(); }, []);

  async function handleKeyDown(e) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    // Resolve the freshest results for this exact term, then auto-add if unique.
    const data = await runSearch(query.trim());
    if (data.length === 1) {
      onPick(data[0]);
      setQuery('');
      inputRef.current?.focus();
    }
  }

  return (
    <div className="flex h-full flex-col">
      {/* Search bar */}
      <div className="relative mb-3">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Scan barcode or search by name / SKU…"
          className="w-full rounded-xl border border-ink-200 bg-white py-3 pl-11 pr-10 text-sm
            placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-400"
        />
        {loading && (
          <Loader2 size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin text-brand-500" />
        )}
      </div>

      {/* Results */}
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {results.length === 0 && !loading && (
          <div className="grid place-items-center py-20 text-center">
            <PackageOpen className="text-ink-300" size={40} />
            <p className="mt-3 text-sm text-ink-500">
              {query ? 'No matching products.' : 'No products yet — add some in Inventory.'}
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
          {results.map((p) => {
            const out = p.trackInventory !== false && p.stock <= 0;
            return (
              <button
                key={p._id}
                disabled={out}
                onClick={() => onPick(p)}
                className={`flex flex-col rounded-xl border border-ink-200 bg-white p-3 text-left
                  transition-colors hover:border-brand-300 hover:bg-brand-50/40
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400
                  disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white`}
                title={out ? 'Out of stock' : `Add ${p.name}`}
              >
                <div className="line-clamp-2 min-h-[2.5rem] text-sm font-medium text-ink-900">{p.name}</div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-sm font-semibold text-brand-700">{formatCurrency(p.sellingPrice)}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold
                      ${out ? 'bg-rose-50 text-rose-600' : 'bg-ink-100 text-ink-500'}`}
                  >
                    {p.stock} {p.unit || ''}
                  </span>
                </div>
                {p.barcode && (
                  <div className="mt-1 flex items-center gap-1 text-[11px] text-ink-400">
                    <ScanLine size={11} /> {p.barcode}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
