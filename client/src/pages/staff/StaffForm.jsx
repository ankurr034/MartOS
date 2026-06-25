import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Input from '../../components/ui/Input.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import api, { apiError } from '../../lib/api.js';
import { toDateInput } from '../../lib/format.js';

export default function StaffForm({ staff, onClose, onDone }) {
  const isEdit = !!staff;
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: staff
      ? {
          name: staff.name, phone: staff.phone || '', email: staff.email || '',
          designation: staff.designation || '', monthlySalary: staff.monthlySalary || 0,
          joiningDate: toDateInput(staff.joiningDate),
        }
      : { monthlySalary: 0, joiningDate: toDateInput(new Date()) },
  });

  async function onSubmit(values) {
    const payload = { ...values, monthlySalary: Number(values.monthlySalary) || 0 };
    try {
      if (isEdit) {
        await api.put(`/staff/${staff._id}`, payload);
        toast.success('Staff updated');
      } else {
        await api.post('/staff', payload);
        toast.success('Staff added');
      }
      onDone();
    } catch (err) { toast.error(apiError(err)); }
  }

  return (
    <Modal
      title={isEdit ? 'Edit staff' : 'Add staff'}
      onClose={onClose}
      footer={(
        <>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="staff-form" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : isEdit ? 'Save changes' : 'Add staff'}
          </Button>
        </>
      )}
    >
      <form id="staff-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Name *" placeholder="Suresh" error={errors.name?.message} {...register('name', { required: 'Required' })} />
          <Input label="Designation" placeholder="Cashier / Helper" {...register('designation')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Phone" {...register('phone')} />
          <Input label="Email" type="email" {...register('email')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Monthly salary (₹)" type="number" {...register('monthlySalary')} />
          <Input label="Joining date" type="date" {...register('joiningDate')} />
        </div>
      </form>
    </Modal>
  );
}
