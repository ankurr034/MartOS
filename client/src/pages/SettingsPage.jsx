import { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import {
  Loader2, Store, Users2, Plus, Pencil, Trash2, ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Input, { Select } from '../components/ui/Input.jsx';
import api, { apiError } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import UserFormModal from './settings/UserFormModal.jsx';

const BUSINESS_TYPES = ['mart', 'grocery', 'retail', 'wholesale', 'other'];
const ROLE_STYLES = {
  owner: 'bg-amber-100 text-amber-700', manager: 'bg-brand-50 text-brand-700',
  cashier: 'bg-accent-50 text-accent-700', staff: 'bg-ink-100 text-ink-600',
};

export default function SettingsPage() {
  const { user } = useAuth();
  const isOwner = user?.role === 'owner';
  const [tab, setTab] = useState('profile');

  return (
    <div className="space-y-4">
      <div className="flex gap-2 border-b border-ink-100">
        <TabBtn active={tab === 'profile'} onClick={() => setTab('profile')} icon={Store}>Shop profile</TabBtn>
        <TabBtn active={tab === 'team'} onClick={() => setTab('team')} icon={Users2}>Team</TabBtn>
      </div>
      {tab === 'profile' ? <ProfileTab /> : <TeamTab isOwner={isOwner} currentUserId={user?._id} />}
    </div>
  );
}

function TabBtn({ active, onClick, icon: Icon, children }) {
  return (
    <button
      onClick={onClick}
      className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
        active ? 'border-brand-600 text-brand-700' : 'border-transparent text-ink-500 hover:text-ink-700'
      }`}
    >
      <Icon size={15} /> {children}
    </button>
  );
}

function ProfileTab() {
  const [loading, setLoading] = useState(true);
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  useEffect(() => {
    api.get('/settings/profile')
      .then((res) => {
        const t = res.data;
        reset({
          name: t.name, businessType: t.businessType, ownerName: t.ownerName || '',
          email: t.email || '', phone: t.phone || '', gstin: t.gstin || '',
          'address.line1': t.address?.line1 || '', 'address.city': t.address?.city || '',
          'address.state': t.address?.state || '', 'address.pincode': t.address?.pincode || '',
          'settings.receipt.footerMessage': t.settings?.receipt?.footerMessage || '',
        });
      })
      .catch((err) => toast.error(apiError(err)))
      .finally(() => setLoading(false));
  }, [reset]);

  async function onSubmit(values) {
    const payload = {
      name: values.name, businessType: values.businessType, ownerName: values.ownerName,
      email: values.email, phone: values.phone, gstin: values.gstin,
      address: {
        line1: values['address.line1'], city: values['address.city'],
        state: values['address.state'], pincode: values['address.pincode'],
      },
      settings: { receipt: { footerMessage: values['settings.receipt.footerMessage'] } },
    };
    try {
      await api.put('/settings/profile', payload);
      toast.success('Shop profile saved');
    } catch (err) { toast.error(apiError(err)); }
  }

  if (loading) return <Card className="grid place-items-center py-16"><Loader2 className="animate-spin text-brand-600" size={26} /></Card>;

  return (
    <Card>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Shop name" {...register('name')} />
          <Select label="Business type" {...register('businessType')}>
            {BUSINESS_TYPES.map((b) => <option key={b} value={b}>{b}</option>)}
          </Select>
          <Input label="Owner name" {...register('ownerName')} />
          <Input label="GSTIN" {...register('gstin')} />
          <Input label="Email" type="email" {...register('email')} />
          <Input label="Phone" {...register('phone')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Address line" {...register('address.line1')} />
          <Input label="City" {...register('address.city')} />
          <Input label="State" {...register('address.state')} />
          <Input label="Pincode" {...register('address.pincode')} />
        </div>
        <Input label="Receipt footer message" {...register('settings.receipt.footerMessage')} />
        <div className="flex justify-end">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : 'Save changes'}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function TeamTab({ isOwner, currentUserId }) {
  const [users, setUsers] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/settings/users');
      setUsers(res.data);
    } catch (err) { toast.error(apiError(err)); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  async function handleRemove(u) {
    if (!window.confirm(`Remove ${u.name}'s login?`)) return;
    try {
      await api.delete(`/settings/users/${u._id}`);
      toast.success('User removed');
      fetchUsers();
    } catch (err) { toast.error(apiError(err)); }
  }

  return (
    <Card className="p-0">
      <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
        <div className="flex items-center gap-1.5 text-sm font-semibold text-ink-700"><ShieldCheck size={15} /> Team logins</div>
        {isOwner && <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={14} /> Add user</Button>}
      </div>
      {loading && <div className="grid place-items-center py-12"><Loader2 className="animate-spin text-brand-600" size={24} /></div>}
      {users && (
        <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="text-xs uppercase text-ink-500">
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2 hidden sm:table-cell">Email</th>
              <th className="px-4 py-2 text-center">Role</th>
              <th className="px-4 py-2 text-center">Status</th>
              {isOwner && <th className="px-4 py-2 text-center">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {users.map((u) => (
              <tr key={u._id} className="hover:bg-ink-50">
                <td className="px-4 py-2.5 font-medium text-ink-900">{u.name}</td>
                <td className="px-4 py-2.5 hidden sm:table-cell text-ink-500">{u.email}</td>
                <td className="px-4 py-2.5 text-center"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${ROLE_STYLES[u.role] || 'bg-ink-100'}`}>{u.role}</span></td>
                <td className="px-4 py-2.5 text-center">
                  {u.isActive ? <span className="text-accent-600 text-xs">Active</span> : <span className="text-ink-400 text-xs">Inactive</span>}
                </td>
                {isOwner && (
                  <td className="px-4 py-2.5">
                    <div className="flex items-center justify-center gap-1">
                      {u.role !== 'owner' && (
                        <>
                          <button onClick={() => { setEditing(u); setFormOpen(true); }} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-brand-600"><Pencil size={15} /></button>
                          {String(u._id) !== String(currentUserId) && (
                            <button onClick={() => handleRemove(u)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 hover:text-rose-600"><Trash2 size={15} /></button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}

      {formOpen && (
        <UserFormModal user={editing} onClose={() => { setFormOpen(false); setEditing(null); }} onDone={() => { setFormOpen(false); setEditing(null); fetchUsers(); }} />
      )}
    </Card>
  );
}
