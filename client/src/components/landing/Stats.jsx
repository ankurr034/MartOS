import Container from '../ui/Container.jsx';

const STATS = [
  { value: '14-day', label: 'Free trial' },
  { value: '5 GST', label: 'Slabs supported' },
  { value: '3', label: 'Payment modes + split' },
  { value: '100%', label: 'Data isolated per shop' },
];

// Trust bar — Zoho's "150M users / 30 years" pattern, scaled to a new product.
export default function Stats() {
  return (
    <section className="bg-brand-700">
      <Container className="grid grid-cols-2 gap-8 py-12 text-center md:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.label}>
            <div className="text-3xl font-extrabold text-white sm:text-4xl">{s.value}</div>
            <div className="mt-1 text-sm text-brand-200">{s.label}</div>
          </div>
        ))}
      </Container>
    </section>
  );
}
