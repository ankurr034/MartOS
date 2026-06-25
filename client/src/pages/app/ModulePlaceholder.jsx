import { Hammer } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';

// Shown for modules not yet built, so every sidebar link resolves cleanly.
export default function ModulePlaceholder({ title }) {
  return (
    <Card className="mx-auto mt-8 max-w-lg text-center">
      <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl bg-brand-50">
        <Hammer className="text-brand-600" />
      </div>
      <h2 className="text-xl">{title}</h2>
      <p className="mt-2 text-ink-500">
        This module is on the roadmap. The dashboard is live — billing, inventory
        and the rest are coming next.
      </p>
    </Card>
  );
}
