import Container from '../ui/Container.jsx';
import Logo from './Logo.jsx';

const COLUMNS = [
  {
    title: 'Product',
    links: ['Inventory', 'POS Billing', 'Reports', 'CRM', 'Subscription'],
  },
  {
    title: 'Verticals',
    links: ['Kirana & Grocery', 'Supermarket', 'Retail', 'Wholesale'],
  },
  {
    title: 'Company',
    links: ['About', 'Pricing', 'Contact', 'Careers'],
  },
  {
    title: 'Resources',
    links: ['Help center', 'Blog', 'API docs', 'Status'],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-ink-100 bg-ink-900 text-ink-400">
      <Container className="py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <Logo dark />
            <p className="mt-4 max-w-xs text-sm text-ink-400">
              ERP + CRM + POS billing software built for Indian marts, grocery
              and retail shops. GST-ready.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-semibold text-white">{col.title}</h4>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l}>
                    <a href="#" className="text-sm text-ink-400 hover:text-white">{l}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-sm sm:flex-row">
          <p>© {new Date().getFullYear()} MartOS. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-white">Privacy</a>
            <a href="#" className="hover:text-white">Terms</a>
            <a href="#" className="hover:text-white">Security</a>
          </div>
        </div>
      </Container>
    </footer>
  );
}
