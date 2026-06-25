import { useForm } from 'react-hook-form';
import { X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Input, { Select } from '../../components/ui/Input.jsx';
import Button from '../../components/ui/Button.jsx';
import api, { apiError } from '../../lib/api.js';

const UNITS = ['pcs', 'kg', 'g', 'ltr', 'ml', 'box', 'pack', 'dozen'];
const GST_RATES = [0, 5, 12, 18, 28];

// Modal overlay for add/edit. On "edit" the form is pre-filled.
export default function ProductForm({ product, categories, onClose, onDone }) {
  const isEdit = !!product;
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: product
      ? {
          name: product.name, description: product.description || '',
          sku: product.sku, barcode: product.barcode || '',
          category: product.category?._id || '', supplier: product.supplier || '',
          unit: product.unit, gstRate: product.gstRate,
          costPrice: product.costPrice, sellingPrice: product.sellingPrice,
          mrp: product.mrp || '', hsnCode: product.hsnCode || '',
          trackInventory: product.trackInventory !== false,
          stock: product.stock, lowStockThreshold: product.lowStockThreshold,
          isActive: product.isActive !== false,
        }
      : {
          unit: 'pcs', gstRate: 0,
          trackInventory: true, stock: 0, lowStockThreshold: 5,
          isActive: true, costPrice: 0, sellingPrice: 0,
        },
  });

  async function onSubmit(values) {
    const payload = {
      ...values,
      category: values.category || null,
      costPrice: Number(values.costPrice),
      sellingPrice: Number(values.sellingPrice),
      mrp: values.mrp ? Number(values.mrp) : 0,
      gstRate: Number(values.gstRate),
      stock: Number(values.stock),
      lowStockThreshold: Number(values.lowStockThreshold),
    };

    try {
      if (isEdit) {
        await api.put(`/inventory/products/${product._id}`, payload);
        toast.success('Product updated');
      } else {
        await api.post('/inventory/products', payload);
        toast.success('Product created');
      }
      onDone();
    } catch (err) {
      toast.error(apiError(err));
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/30 px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-lift">
        <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
          <h2 className="text-lg">{isEdit ? 'Edit product' : 'Add product'}</h2>
          <button onClick={onClose} className="text-ink-400 hover:text-ink-700"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 px-6 py-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Input label="Product name *" placeholder="Basmati Rice 1kg" error={errors.name?.message} {...register('name', { required: 'Required' })} />
            </div>
            <Input label="SKU *" placeholder="RICE-001" error={errors.sku?.message} {...register('sku', { required: 'Required' })} />
            <Input label="Barcode" placeholder="8901234567890" error={errors.barcode?.message} {...register('barcode')} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Category" {...register('category')}>
              <option value="">None</option>
              {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </Select>
            <Input label="HSN Code" placeholder="e.g. 10063010" {...register('hsnCode')} />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Cost (₹)" type="number" step="0.01" error={errors.costPrice?.message} {...register('costPrice', { valueAsNumber: true })} />
            <Input label="Selling price (₹) *" type="number" step="0.01" error={errors.sellingPrice?.message} {...register('sellingPrice', { required: 'Required', valueAsNumber: true })} />
            <Input label="MRP (₹)" type="number" step="0.01" {...register('mrp', { valueAsNumber: true })} />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Select label="Unit" {...register('unit')}>
              {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
            </Select>
            <Select label="GST rate" {...register('gstRate')}>
              {GST_RATES.map((r) => <option key={r} value={r}>{r}%</option>)}
            </Select>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" className="accent-brand-600" {...register('trackInventory')} />
                Track stock
              </label>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Stock" type="number" {...register('stock', { valueAsNumber: true })} />
            <Input label="Low threshold" type="number" {...register('lowStockThreshold', { valueAsNumber: true })} />
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" className="accent-brand-600" {...register('isActive')} />
                Active
              </label>
            </div>
          </div>

          <div>
            <Input label="Description" placeholder="Short note about this product…" {...register('description')} />
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="flex-1" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : isEdit ? 'Save changes' : 'Add product'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
