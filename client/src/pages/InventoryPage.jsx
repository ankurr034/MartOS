import { useState, useEffect, useCallback } from 'react';
import {
  Search, Plus, Upload, FilterX, ChevronLeft, ChevronRight,
  Loader2, AlertTriangle, Pencil, Trash2, PackageOpen,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import api, { apiError } from '../lib/api.js';
import { formatCurrency } from '../lib/format.js';
import ProductForm from './inventory/ProductForm.jsx';
import StockAdjust from './inventory/StockAdjust.jsx';
import CSVImport from './inventory/CSVImport.jsx';
import CategoryManager from './inventory/CategoryManager.jsx';

export default function InventoryPage() {
  const [products, setProducts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('-createdAt');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [catOpen, setCatOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(null);
  const [csvOpen, setCsvOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (category) params.set('category', category);
      if (lowStockOnly) params.set('lowStock', 'true');
      params.set('page', page);
      params.set('limit', 20);
      params.set('sort', sort);

      const { data } = await api.get(`/inventory/products?${params}`);
      setProducts(data);
      setError('');
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, [search, category, lowStockOnly, page, sort]);

  const fetchCategories = useCallback(async () => {
    try {
      const { data } = await api.get('/inventory/categories');
      setCategories(data);
    } catch { /* silent */ }
  }, []);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);
  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  async function handleDelete(product) {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/inventory/products/${product._id}`);
      toast.success('Product deleted');
      fetchProducts();
    } catch (err) {
      toast.error(apiError(err));
    }
  }

  function handleEdit(p) {
    setEditing(p);
    setFormOpen(true);
  }

  function handleAdd() {
    setEditing(null);
    setFormOpen(true);
  }

  function onFormDone() {
    setFormOpen(false);
    setEditing(null);
    fetchProducts();
    fetchCategories();
  }

  function onAdjustDone() {
    setAdjustOpen(null);
    fetchProducts();
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            type="text"
            placeholder="Search by name, SKU or barcode…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full rounded-lg border border-ink-200 bg-white py-2.5 pl-9 pr-3 text-sm placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-400"
          />
        </div>

        <select
          value={category}
          onChange={(e) => { setCategory(e.target.value); setPage(1); }}
          className="rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm"
        >
          <option value="">All categories</option>
          {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm"
        >
          <option value="-createdAt">Newest first</option>
          <option value="name">Name A–Z</option>
          <option value="-sellingPrice">Price ↓</option>
          <option value="stock">Stock ↓</option>
        </select>

        <label className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm font-medium text-amber-800 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => { setLowStockOnly(e.target.checked); setPage(1); }}
            className="accent-amber-600"
          />
          <AlertTriangle size={14} /> Low stock
        </label>

        <div className="flex items-center gap-2 ml-auto">
          <Button size="sm" variant="secondary" onClick={() => setCatOpen(true)}>
            Categories
          </Button>
          <Button size="sm" variant="secondary" onClick={() => { setCsvOpen(true); }}>
            <Upload size={14} /> CSV
          </Button>
          <Button size="sm" onClick={handleAdd}>
            <Plus size={14} /> Add product
          </Button>
        </div>
      </div>

      {/* Table */}
      <Card className="overflow-x-auto">
        {loading && (
          <div className="grid place-items-center py-16">
            <Loader2 className="animate-spin text-brand-600" size={28} />
          </div>
        )}
        {error && <div className="p-4 text-rose-600">{error}</div>}
        {products && products.total === 0 && (
          <div className="py-16 text-center">
            <PackageOpen className="mx-auto text-ink-300" size={40} />
            <p className="mt-3 text-ink-500">No products found.</p>
            <Button size="sm" className="mt-3" onClick={handleAdd}>
              <Plus size={14} /> Add your first product
            </Button>
          </div>
        )}
        {products && products.total > 0 && (
          <>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-100 text-xs font-semibold uppercase text-ink-500">
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3 hidden md:table-cell">SKU</th>
                  <th className="px-4 py-3 hidden sm:table-cell">Category</th>
                  <th className="px-4 py-3 text-right">Cost</th>
                  <th className="px-4 py-3 text-right">Selling</th>
                  <th className="px-4 py-3 text-right">Stock</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {products.rows.map((p) => {
                  const low = p.trackInventory && p.stock <= p.lowStockThreshold;
                  return (
                    <tr key={p._id} className={`hover:bg-ink-50 ${low ? 'bg-amber-50/40' : ''}`}>
                      <td className="px-4 py-3">
                        <div className="font-medium text-ink-900">{p.name}</div>
                        {p.barcode && <div className="text-xs text-ink-400">{p.barcode}</div>}
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell text-ink-500 font-mono text-xs">
                        {p.sku}
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell text-ink-600">
                        {p.category?.name || '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs">
                        {formatCurrency(p.costPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium">
                        {formatCurrency(p.sellingPrice)}
                        {p.mrp && p.mrp !== p.sellingPrice && (
                          <span className="ml-1 text-xs text-ink-400 line-through">
                            {formatCurrency(p.mrp)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold
                            ${low ? 'bg-amber-100 text-amber-700' : 'bg-ink-100 text-ink-600'}`}
                        >
                          {low && <AlertTriangle size={10} />}
                          {p.stock}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleEdit(p)}
                            className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-brand-600"
                            title="Edit"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => setAdjustOpen(p)}
                            className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-accent-600"
                            title="Adjust stock"
                          >
                            <PackageOpen size={15} />
                          </button>
                          <button
                            onClick={() => handleDelete(p)}
                            className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-rose-600"
                            title="Delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Pagination */}
            <div className="flex items-center justify-between border-t border-ink-100 px-4 py-3">
              <span className="text-sm text-ink-500">
                Showing {(products.page - 1) * products.perPage + 1}–{Math.min(products.page * products.perPage, products.total)} of {products.total}
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100 disabled:opacity-30"
                >
                  <ChevronLeft size={18} />
                </button>
                <span className="text-sm font-medium text-ink-700">{page} / {products.pages}</span>
                <button
                  disabled={page >= products.pages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100 disabled:opacity-30"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Modals */}
      {formOpen && (
        <ProductForm product={editing} categories={categories} onClose={() => { setFormOpen(false); setEditing(null); }} onDone={onFormDone} />
      )}
      {adjustOpen && (
        <StockAdjust product={adjustOpen} onClose={() => setAdjustOpen(null)} onDone={onAdjustDone} />
      )}
      {csvOpen && (
        <CSVImport onClose={() => setCsvOpen(false)} onDone={() => { setCsvOpen(false); fetchProducts(); fetchCategories(); }} />
      )}
      {catOpen && (
        <CategoryManager categories={categories} onClose={() => setCatOpen(false)} onDone={() => { setCatOpen(false); fetchCategories(); }} />
      )}
    </div>
  );
}
