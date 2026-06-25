import { Store, ShoppingBasket, Shirt, Warehouse } from 'lucide-react';
import Section from '../ui/Section.jsx';

const VERTICALS = [
  { icon: ShoppingBasket, name: 'Kirana & Grocery', tags: ['Batch & expiry', 'Khata/credit', 'Quick billing'] },
  { icon: Store, name: 'Supermarket & Mart', tags: ['Barcode POS', 'Multi-cashier', 'Loyalty points'] },
  { icon: Shirt, name: 'Retail Shops', tags: ['Variants (size/color)', 'Discounts', 'GST invoices'] },
  { icon: Warehouse, name: 'Wholesale', tags: ['Bulk pricing', 'Suppliers', 'Purchase orders'] },
];

export default function Verticals() {
  return (
    <Section
      id="verticals"
      eyebrow="Verticals"
      title="Built for how Indian shops actually work"
      subtitle="From a single kirana counter to a multi-cashier supermarket."
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {VERTICALS.map((v) => (
          <div
            key={v.name}
            className="group rounded-2xl border border-ink-100 bg-white p-6 shadow-card transition-colors hover:border-brand-200"
          >
            <div className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white">
              <v.icon size={22} />
            </div>
            <h3 className="text-base">{v.name}</h3>
            <ul className="mt-3 space-y-1.5">
              {v.tags.map((t) => (
                <li key={t} className="text-sm text-ink-500">• {t}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  );
}
