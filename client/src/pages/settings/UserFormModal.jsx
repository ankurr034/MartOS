import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Input, { Select } from '../../components/ui/Input.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import api, { apiError } from '../../lib/api.js';

const ROLES = ['manager', 'cashier', 'staff'];

// Add a new team member, or edit an existing one's name/role/active.
export default function UserFormModal({ user, onClose, onDone }) {
  const isEdit = !!user;
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: isEdit
      ? { name: user.name, phone: user.phone || '', role: user.role, isActive: user.isActive !== false }
      : { role: 'cashier' },
  });

  async function onSubmit(values) {
    try {
      if (isEdit) {
        await api.put(`/settings/users/${user._id}`, {
          name: values.name, phone: values.phone, role: values.role, isActive: values.isActive,
        });
        toast.success('User updated');
      } else {
        await api.post('/settings/users', values);
        toast.success('User added');
      }
      onDone();
    } catch (err) { toast.error(apiError(err)); }
  }

  return (
    <Modal
      title={isEdit ? 'Edit user' : 'Add team member'}
      onClose={onClose}
      footer={(
        <>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="user-form" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : isEdit ? 'Save' : 'Add user'}
          </Button>
        </>
      )}
    >
      <form id="user-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input label="Name *" placeholder="Staff name" error={errors.name?.message} {...register('name', { required: 'Required' })} />
        {!isEdit && (
          <>
            <Input label="Email *" type="email" placeholder="name@example.com" error={errors.email?.message} {...register('email', { required: 'Required' })} />
            <Input label="Password *" type="password" placeholder="At least 6 characters" error={errors.password?.message} {...register('password', { required: 'Required', minLength: { value: 6, message: 'Min 6 chars' } })} />
          </>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Phone" {...register('phone')} />
          <Select label="Role" {...register('role')}>
            {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </Select>
        </div>
        {isEdit && (
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" className="accent-brand-600" {...register('isActive')} /> Active
          </label>
        )}
      </form>
    </Modal>
  );
}
