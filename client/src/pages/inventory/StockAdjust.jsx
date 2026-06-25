import { useForm } from 'react-hook-form';
import { X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Input, { Select } from '../../components/ui/Input.jsx';
import Button from '../../components/ui/Button.jsx';
import api, { apiError } from '../../lib/api.js';

const TYPES = [
  { value: 'recount', label: 'Stock recount (replace)' },
  { value: 'received', label: 'Received / returned' },
  { value: 'damage', label: 'Damaged / expired' },
  { value: 'loss', label: 'Loss / theft' },
];

// Quick stock adjustment with a reason.
export default function StockAdjust({ product, onClose, onDone }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { type: 'recount', delta: 0, note: '' },
  });

  async function onSubmit(values) {
    try {
      await api.post(`/inventory/products/${product._id}/stock`, {
        type: values.type,
        delta: Number(values.delta),
        note: values.note,
      });
      toast.success(`Stock adjusted: ${product.name}`);
      onDone();
    } catch (err) {
      toast.error(apiError(err));
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white shadow-lift">
        <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
          <h3 className="text-base">Adjust stock: {product.name}</h3>
          <button onClick={onClose} className="text-ink-400 hover:text-ink-700"><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 px-5 py-4">
          <div className="rounded-lg bg-ink-50 px-3 py-2 text-sm text-ink-600">
            Current stock: <strong>{product.stock}</strong>
          </div>

          <Select label="Reason" {...register('type')}>
            {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>

          <Input label="Change (+/−)" type="number" placeholder="10 or -5" error={errors.delta?.message} {...register('delta', { required: 'Enter a number', validate: (v) => Number(v) !== 0 || 'Must not be 0' })} />

          <Input label="Note (optional)" placeholder="e.g. Found 3 missing" {...register('note')} />

          <div className="flex gap-3 pt-1">
            <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="flex-1" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : 'Confirm'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
