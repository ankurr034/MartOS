import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Input from '../../components/ui/Input.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import api, { apiError } from '../../lib/api.js';

export default function SupplierForm({ supplier, onClose, onDone }) {
  const isEdit = !!supplier;
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: supplier
      ? {
          name: supplier.name, contactPerson: supplier.contactPerson || '',
          phone: supplier.phone || '', email: supplier.email || '',
          gstin: supplier.gstin || '', paymentTerms: supplier.paymentTerms || '',
          openingBalance: supplier.openingBalance || 0, notes: supplier.notes || '',
        }
      : { openingBalance: 0 },
  });

  async function onSubmit(values) {
    const payload = { ...values, openingBalance: Number(values.openingBalance) || 0 };
    try {
      if (isEdit) {
        await api.put(`/suppliers/${supplier._id}`, payload);
        toast.success('Supplier updated');
      } else {
        await api.post('/suppliers', payload);
        toast.success('Supplier added');
      }
      onDone();
    } catch (err) { toast.error(apiError(err)); }
  }

  return (
    <Modal
      title={isEdit ? 'Edit supplier' : 'Add supplier'}
      onClose={onClose}
      footer={(
        <>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="supplier-form" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : isEdit ? 'Save changes' : 'Add supplier'}
          </Button>
        </>
      )}
    >
      <form id="supplier-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Supplier name *" placeholder="Sharma Wholesale" error={errors.name?.message} {...register('name', { required: 'Required' })} />
          <Input label="Contact person" placeholder="Mr. Sharma" {...register('contactPerson')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Phone" placeholder="9876543210" {...register('phone')} />
          <Input label="Email" type="email" {...register('email')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="GSTIN" placeholder="22AAAAA0000A1Z5" {...register('gstin')} />
          <Input label="Payment terms" placeholder="Net 30" {...register('paymentTerms')} />
        </div>
        <Input label="Opening balance (₹ you owe)" type="number" {...register('openingBalance')} />
        <Input label="Notes" {...register('notes')} />
      </form>
    </Modal>
  );
}
