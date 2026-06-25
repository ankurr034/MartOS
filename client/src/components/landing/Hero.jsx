import { ShieldCheck, ArrowRight, TrendingUp, Package, IndianRupee } from 'lucide-react';
import Container from '../ui/Container.jsx';
import Button from '../ui/Button.jsx';

// Hero: headline + CTAs on the left, a faux product dashboard on the right
// (pure CSS/JSX — mimics Zoho's screenshot-on-hero without needing images).
export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-hero-mesh">
      <Container className="grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-2">
        {/* Copy */}
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink-600 shadow-card ring-1 ring-ink-100">
            <ShieldCheck size={14} className="text-accent-600" />
            GST-ready · Secure · Multi-store
          </span>

          <h1 className="mt-6 text-4xl leading-tight sm:text-5xl">
            A new era of ERP &amp; POS for{' '}
            <span className="text-brand-600">Indian marts</span> and retail
          </h1>

          <p className="mt-5 max-w-xl text-lg text-ink-500">
            Run billing, inventory, customers, suppliers and reports from one
            simple dashboard. Built for grocery stores, supermarkets and
            wholesale — fast enough for your busiest counter.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button to="/register" size="lg">
              Start free trial <ArrowRight size={18} />
            </Button>
            <Button href="#modules" variant="secondary" size="lg">
              Explore modules
            </Button>
          </div>

          <p className="mt-4 text-sm text-ink-400">
            14-day free trial · No credit card required
          </p>
        </div>

        {/* Faux dashboard */}
        <div className="relative">
          <div className="rounded-2xl border border-ink-100 bg-white p-5 shadow-lift">
            {/* window chrome */}
            <div className="mb-4 flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-red-400" />
              <span className="h-3 w-3 rounded-full bg-amber-400" />
              <span className="h-3 w-3 rounded-full bg-emerald-400" />
              <span className="ml-3 text-xs font-medium text-ink-400">MartOS · Dashboard</span>
            </div>

            {/* stat cards */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { icon: IndianRupee, label: "Today's sales", value: '₹12,480', tone: 'brand' },
                { icon: TrendingUp, label: 'Profit', value: '₹3,140', tone: 'accent' },
                { icon: Package, label: 'Low stock', value: '6', tone: 'amber' },
              ].map((s) => (
                <div key={s.label} className="rounded-xl bg-ink-50 p-3">
                  <s.icon
                    size={18}
                    className={
                      s.tone === 'brand' ? 'text-brand-600'
                      : s.tone === 'accent' ? 'text-accent-600'
                      : 'text-amber-500'
                    }
                  />
                  <div className="mt-2 text-lg font-bold text-ink-900">{s.value}</div>
                  <div className="text-[11px] text-ink-500">{s.label}</div>
                </div>
              ))}
            </div>

            {/* faux bar chart */}
            <div className="mt-4 rounded-xl border border-ink-100 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-600">This week</span>
                <span className="text-xs text-accent-600">▲ 18%</span>
              </div>
              <div className="flex h-24 items-end gap-2">
                {[40, 65, 50, 80, 60, 95, 72].map((h, i) => (
                  <div key={i} className="flex-1 rounded-t bg-brand-200" style={{ height: `${h}%` }}>
                    <div className="h-1/2 w-full rounded-t bg-brand-500" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* floating chip */}
          <div className="absolute -left-4 bottom-6 hidden rounded-xl bg-white px-3 py-2 shadow-lift ring-1 ring-ink-100 sm:block">
            <div className="text-[11px] text-ink-500">Invoice</div>
            <div className="text-sm font-bold text-ink-900">INV-000043 · ₹540</div>
          </div>
        </div>
      </Container>
    </section>
  );
}
