import { Zap, GraduationCap, Sparkles } from 'lucide-react';
import Section from '../ui/Section.jsx';

const PROPS = [
  {
    icon: Zap,
    title: 'Fast at the counter',
    desc: 'A POS built for speed — scan or search, bill, take Cash/UPI/Card, and print or WhatsApp the receipt in seconds.',
  },
  {
    icon: GraduationCap,
    title: 'Easy for any staff',
    desc: 'Clean, simple screens your cashiers learn in minutes. Role-based access keeps each person to what they need.',
  },
  {
    icon: Sparkles,
    title: 'GST &amp; reports built-in',
    desc: 'Automatic GST slabs, profit & loss, top products and daily summaries — no spreadsheets, no accountant required.',
  },
];

export default function ValueProps() {
  return (
    <Section
      eyebrow="Why MartOS"
      title="An ERP unlike the spreadsheets you use today"
      subtitle="Everything a growing Indian shop needs to sell more and waste less — in one place."
    >
      <div className="grid gap-6 md:grid-cols-3">
        {PROPS.map((p) => (
          <div key={p.title} className="text-center md:text-left">
            <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl bg-brand-50 md:mx-0">
              <p.icon className="text-brand-600" />
            </div>
            <h3 className="text-lg" dangerouslySetInnerHTML={{ __html: p.title }} />
            <p className="mt-2 text-ink-500" dangerouslySetInnerHTML={{ __html: p.desc }} />
          </div>
        ))}
      </div>
    </Section>
  );
}
