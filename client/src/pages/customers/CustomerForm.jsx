import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Input, { Select } from '../../components/ui/Input.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import api, { apiError } from '../../lib/api.js';

const SEGMENTS = ['new', 'regular', 'vip'];

export default function CustomerForm({ customer, onClose, onDone }) {
  const isEdit = !!customer;
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: customer
      ? {
          name: customer.name, phone: customer.phone, email: customer.email || '',
          segment: customer.segment || 'new', creditLimit: customer.creditLimit || 0,
          notes: customer.notes || '',
        }
      : { segment: 'new', creditLimit: 0 },
  });

  async function onSubmit(values) {
    const payload = { ...values, creditLimit: Number(values.creditLimit) || 0 };
    try {
      if (isEdit) {
        await api.put(`/customers/${customer._id}`, payload);
        toast.success('Customer updated');
      } else {
        await api.post('/customers', payload);
        toast.success('Customer added');
      }
      onDone();
    } catch (err) {
      toast.error(apiError(err));
    }
  }

  return (
    <Modal
      title={isEdit ? 'Edit customer' : 'Add customer'}
      onClose={onClose}
      footer={(
        <>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="customer-form" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : isEdit ? 'Save changes' : 'Add customer'}
          </Button>
        </>
      )}
    >
      <form id="customer-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Name *" placeholder="Ramesh Kumar" error={errors.name?.message} {...register('name', { required: 'Required' })} />
          <Input label="Phone *" placeholder="9876543210" error={errors.phone?.message} {...register('phone', { required: 'Required' })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Email" type="email" placeholder="name@example.com" {...register('email')} />
          <Select label="Segment" {...register('segment')}>
            {SEGMENTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>
        <Input label="Credit limit (₹)" type="number" placeholder="0 = no khata allowed" {...register('creditLimit')} />
        <Input label="Notes" placeholder="Any note about this customer…" {...register('notes')} />
      </form>
    </Modal>
  );
}
