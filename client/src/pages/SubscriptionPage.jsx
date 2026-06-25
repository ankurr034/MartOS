import { useState, useEffect, useCallback } from 'react';
import {
  Loader2, Check, Crown, Clock, Users, Package,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import api, { apiError } from '../lib/api.js';
import { formatCurrency, formatDate } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';

const FEATURE_LABELS = {
  inventory: 'Inventory', pos: 'POS billing', basic_reports: 'Basic reports',
  dashboard: 'Dashboard', crm: 'Customers / CRM', suppliers: 'Suppliers',
  purchases: 'Purchases', expenses: 'Expenses', gst_reports: 'GST reports',
  whatsapp: 'WhatsApp alerts', '*': 'Everything, unlimited',
};

export default function SubscriptionPage() {
  const { user } = useAuth();
  const isOwner = user?.role === 'owner';
  const [current, setCurrent] = useState(null);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState('');
  const [cycle, setCycle] = useState('monthly');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [c, p] = await Promise.all([api.get('/subscription'), api.get('/subscription/plans')]);
      setCurrent(c.data);
      setPlans(p.data);
      setCycle(c.data.billingCycle || 'monthly');
    } catch (err) { toast.error(apiError(err)); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  async function changePlan(plan) {
    if (!isOwner) return toast.error('Only the shop owner can change the plan');
    if (plan === current.plan) return;
    if (!window.confirm(`Switch to the ${plan} plan (${cycle})?`)) return;
    setSwitching(plan);
    try {
      const res = await api.post('/subscription/change-plan', { plan, billingCycle: cycle });
      toast.success(res.data.message || 'Plan changed');
      await fetchAll();
    } catch (err) { toast.error(apiError(err)); }
    finally { setSwitching(''); }
  }

  if (loading) {
    return <div className="grid place-items-center py-20"><Loader2 className="animate-spin text-brand-600" size={28} /></div>;
  }

  const limitText = (limit) => (limit == null ? 'Unlimited' : limit);

  return (
    <div className="space-y-5">
      {/* Current status */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-ink-500"><Crown size={14} /> Current plan</div>
          <div className="mt-1 text-2xl font-bold capitalize text-ink-900">{current.label}</div>
          <div className="mt-0.5 text-xs capitalize text-ink-400">{current.status}</div>
        </Card>
        {current.status === 'trialing' && (
          <Card className="p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase text-ink-500"><Clock size={14} /> Trial</div>
            <div className="mt-1 text-2xl font-bold text-amber-600">{current.trialDaysLeft} days</div>
            <div className="mt-0.5 text-xs text-ink-400">Ends {formatDate(current.trialEndsAt)}</div>
          </Card>
        )}
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-ink-500"><Users size={14} /> Users</div>
          <div className="mt-1 text-2xl font-bold text-ink-900">{current.usage.users.used}<span className="text-base font-normal text-ink-400"> / {limitText(current.usage.users.limit)}</span></div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-ink-500"><Package size={14} /> Products</div>
          <div className="mt-1 text-2xl font-bold text-ink-900">{current.usage.products.used}<span className="text-base font-normal text-ink-400"> / {limitText(current.usage.products.limit)}</span></div>
        </Card>
      </div>

      {/* Billing cycle toggle */}
      <div className="flex items-center justify-center gap-2">
        <span className={`text-sm ${cycle === 'monthly' ? 'font-semibold text-ink-900' : 'text-ink-400'}`}>Monthly</span>
        <button
          onClick={() => setCycle((c) => (c === 'monthly' ? 'annual' : 'monthly'))}
          className={`relative h-6 w-11 rounded-full transition-colors ${cycle === 'annual' ? 'bg-brand-600' : 'bg-ink-300'}`}
        >
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${cycle === 'annual' ? 'translate-x-5' : 'translate-x-0.5'}`} />
        </button>
        <span className={`text-sm ${cycle === 'annual' ? 'font-semibold text-ink-900' : 'text-ink-400'}`}>Annual <span className="text-accent-600">(2 months free)</span></span>
      </div>

      {/* Plan cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((p) => {
          const isCurrent = p.plan === current.plan;
          const price = p.pricing[cycle];
          return (
            <Card key={p.plan} className={`flex flex-col p-5 ${isCurrent ? 'ring-2 ring-brand-500' : ''}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold capitalize text-ink-900">{p.label}</h3>
                {isCurrent && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">Current</span>}
              </div>
              <div className="mt-2">
                <span className="text-3xl font-bold text-ink-900">{price === 0 ? 'Free' : formatCurrency(price)}</span>
                {price > 0 && <span className="text-sm text-ink-400">/{cycle === 'annual' ? 'yr' : 'mo'}</span>}
              </div>
              <ul className="mt-4 flex-1 space-y-2 text-sm">
                <li className="flex items-center gap-2 text-ink-600"><Check size={15} className="text-accent-600" /> {limitText(p.maxUsers)} users</li>
                <li className="flex items-center gap-2 text-ink-600"><Check size={15} className="text-accent-600" /> {limitText(p.maxProducts)} products</li>
                {p.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-ink-600"><Check size={15} className="text-accent-600" /> {FEATURE_LABELS[f] || f}</li>
                ))}
              </ul>
              <Button
                className="mt-5 w-full"
                variant={isCurrent ? 'secondary' : 'primary'}
                disabled={isCurrent || !isOwner || switching === p.plan}
                onClick={() => changePlan(p.plan)}
              >
                {switching === p.plan ? <Loader2 className="animate-spin" size={18} /> : isCurrent ? 'Active plan' : `Switch to ${p.label}`}
              </Button>
            </Card>
          );
        })}
      </div>

      {!isOwner && <p className="text-center text-sm text-ink-400">Only the shop owner can change the plan.</p>}
      <p className="text-center text-xs text-ink-400">Payments are mocked in this build — switching takes effect immediately without a real charge.</p>
    </div>
  );
}
