import { CheckCircle2 } from 'lucide-react';
import Logo from '../landing/Logo.jsx';

// Zoho-style split screen: brand/marketing panel on the left (desktop only),
// the form on the right. Used by both Login and Register.
const BULLETS = [
  'Bill in seconds with Cash / UPI / Card',
  'Live inventory, low-stock & expiry alerts',
  'Customer khata, loyalty & WhatsApp reminders',
  'GST reports and profit at a glance',
];

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left brand panel */}
      <div className="relative hidden flex-col justify-between bg-gradient-to-br from-brand-700 to-brand-900 p-12 text-white lg:flex">
        <Logo dark />
        <div>
          <h2 className="text-3xl font-bold leading-snug text-white">
            Run your shop from one simple dashboard.
          </h2>
          <ul className="mt-8 space-y-4">
            {BULLETS.map((b) => (
              <li key={b} className="flex items-start gap-3 text-brand-100">
                <CheckCircle2 className="mt-0.5 shrink-0 text-accent-500" size={20} />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-brand-200">
          14-day free trial · No credit card required
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h1 className="text-2xl sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 text-ink-500">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
