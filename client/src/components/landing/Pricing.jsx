import { Check } from 'lucide-react';
import Section from '../ui/Section.jsx';
import Button from '../ui/Button.jsx';

// Mirrors PLAN_LIMITS in the backend (basic / pro / enterprise).
const PLANS = [
  {
    name: 'Basic',
    price: '₹499',
    period: '/mo',
    tagline: 'For a single counter',
    features: ['1 user', 'Up to 500 products', 'POS billing', 'Inventory', 'Basic reports', 'Owner dashboard'],
    cta: 'Start free trial',
    highlight: false,
  },
  {
    name: 'Pro',
    price: '₹999',
    period: '/mo',
    tagline: 'For a growing shop',
    features: ['Up to 5 users', '10,000 products', 'Everything in Basic', 'CRM + loyalty + khata', 'Suppliers & purchases', 'GST reports + WhatsApp'],
    cta: 'Start free trial',
    highlight: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    tagline: 'For multi-store chains',
    features: ['Unlimited users', 'Unlimited products', 'Everything in Pro', 'Staff & HR module', 'Advanced analytics', 'Priority support'],
    cta: 'Contact sales',
    highlight: false,
  },
];

export default function Pricing() {
  return (
    <Section
      id="pricing"
      eyebrow="Pricing"
      title="Simple plans that grow with you"
      subtitle="Start free for 14 days. Upgrade, downgrade or cancel anytime."
    >
      <div className="grid gap-6 lg:grid-cols-3">
        {PLANS.map((p) => (
          <div
            key={p.name}
            className={`relative rounded-2xl border bg-white p-8 shadow-card ${
              p.highlight ? 'border-brand-300 ring-2 ring-brand-200' : 'border-ink-100'
            }`}
          >
            {p.highlight && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white">
                Most popular
              </span>
            )}
            <h3 className="text-lg">{p.name}</h3>
            <p className="mt-1 text-sm text-ink-500">{p.tagline}</p>
            <div className="mt-5 flex items-end gap-1">
              <span className="text-4xl font-extrabold text-ink-900">{p.price}</span>
              <span className="mb-1 text-ink-500">{p.period}</span>
            </div>
            <ul className="mt-6 space-y-3">
              {p.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-ink-600">
                  <Check size={18} className="mt-0.5 shrink-0 text-accent-600" /> {f}
                </li>
              ))}
            </ul>
            <Button
              to="/register"
              variant={p.highlight ? 'primary' : 'secondary'}
              size="lg"
              className="mt-8 w-full"
            >
              {p.cta}
            </Button>
          </div>
        ))}
      </div>
    </Section>
  );
}
