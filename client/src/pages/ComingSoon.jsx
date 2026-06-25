import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Button from '../components/ui/Button.jsx';

// Temporary placeholder so landing-page CTAs (Sign in / Start trial) resolve
// until the auth pages are built next.
export default function ComingSoon({ title = 'Coming soon' }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-hero-mesh px-6 text-center">
      <span className="eyebrow mb-3">MartOS</span>
      <h1 className="text-3xl sm:text-4xl">{title}</h1>
      <p className="mt-3 max-w-md text-ink-500">
        This screen is being built next. The marketing site is live — the app and
        authentication flow are on the way.
      </p>
      <div className="mt-8">
        <Button to="/" variant="secondary">
          <ArrowLeft size={18} /> Back to home
        </Button>
      </div>
    </div>
  );
}
