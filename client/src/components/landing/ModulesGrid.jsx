import {
  Boxes, ScanLine, BarChart3, Users, Truck, ShoppingCart,
  Wallet, UserCog, Bell, CreditCard, Settings, LayoutDashboard, ArrowRight,
} from 'lucide-react';
import Section from '../ui/Section.jsx';
import Card from '../ui/Card.jsx';

// Maps 1:1 to the 12 backend modules.
const MODULES = [
  { icon: Boxes, title: 'Inventory', desc: 'Products, variants, batches, expiry, low-stock alerts and Excel import.' },
  { icon: ScanLine, title: 'POS Billing', desc: 'Lightning-fast billing with barcode, discounts, split payments and holds.' },
  { icon: BarChart3, title: 'Sales & Reports', desc: 'Daily/monthly sales, profit & loss, top products and GST reports.' },
  { icon: Users, title: 'Customers (CRM)', desc: 'Loyalty points, khata/credit, segments and WhatsApp reminders.' },
  { icon: Truck, title: 'Suppliers', desc: 'Vendor profiles, purchase orders, goods receipt and payables.' },
  { icon: ShoppingCart, title: 'Purchases', desc: 'Create POs, receive stock automatically and track pending dues.' },
  { icon: Wallet, title: 'Expenses', desc: 'Log rent, salary and bills; see net profit after expenses.' },
  { icon: UserCog, title: 'Staff (HR)', desc: 'Roles, attendance, salary tracking and an activity log.' },
  { icon: Bell, title: 'Notifications', desc: 'Low-stock, due-payment and daily summary alerts in-app & WhatsApp.' },
  { icon: CreditCard, title: 'Subscription', desc: 'Plans, Razorpay billing, invoices and plan upgrade/downgrade.' },
  { icon: Settings, title: 'Settings', desc: 'Shop profile, GST slabs, receipt branding, theme and backups.' },
  { icon: LayoutDashboard, title: 'Dashboard', desc: 'Real-time sales, profit, dues and goals at a single glance.' },
];

export default function ModulesGrid() {
  return (
    <Section
      id="modules"
      eyebrow="Solutions"
      title="One platform for the whole shop"
      subtitle="Twelve connected modules — turn on what you need as you grow."
      className="bg-ink-50/60"
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((m) => (
          <Card key={m.title} hover>
            <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-brand-50">
              <m.icon className="text-brand-600" size={22} />
            </div>
            <h3 className="text-lg">{m.title}</h3>
            <p className="mt-2 text-sm text-ink-500">{m.desc}</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-600">
              Explore <ArrowRight size={15} />
            </span>
          </Card>
        ))}
      </div>
    </Section>
  );
}
