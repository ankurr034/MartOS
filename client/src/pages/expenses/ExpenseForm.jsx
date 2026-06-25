import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Input, { Select } from '../../components/ui/Input.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import api, { apiError } from '../../lib/api.js';
import { toDateInput } from '../../lib/format.js';

const CATEGORIES = ['rent', 'electricity', 'salary', 'supplies', 'maintenance', 'marketing', 'transport', 'misc'];
const MODES = ['cash', 'upi', 'card', 'credit'];

export default function ExpenseForm({ expense, onClose, onDone }) {
  const isEdit = !!expense;
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: expense
      ? {
          title: expense.title, category: expense.category || 'misc',
          amount: expense.amount, date: toDateInput(expense.date),
          paymentMode: expense.paymentMode || 'cash', notes: expense.notes || '',
        }
      : { category: 'misc', paymentMode: 'cash', date: toDateInput(new Date()), amount: '' },
  });

  async function onSubmit(values) {
    const payload = { ...values, amount: Number(values.amount) };
    try {
      if (isEdit) {
        await api.put(`/expenses/${expense._id}`, payload);
        toast.success('Expense updated');
      } else {
        await api.post('/expenses', payload);
        toast.success('Expense added');
      }
      onDone();
    } catch (err) { toast.error(apiError(err)); }
  }

  return (
    <Modal
      title={isEdit ? 'Edit expense' : 'Add expense'}
      onClose={onClose}
      footer={(
        <>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="expense-form" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : isEdit ? 'Save changes' : 'Add expense'}
          </Button>
        </>
      )}
    >
      <form id="expense-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input label="Title *" placeholder="June shop rent" error={errors.title?.message} {...register('title', { required: 'Required' })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Category" {...register('category')}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Input label="Amount (₹) *" type="number" step="0.01" error={errors.amount?.message} {...register('amount', { required: 'Required' })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Date" type="date" {...register('date')} />
          <Select label="Paid via" {...register('paymentMode')}>
            {MODES.map((m) => <option key={m} value={m}>{m}</option>)}
          </Select>
        </div>
        <Input label="Notes" {...register('notes')} />
      </form>
    </Modal>
  );
}
