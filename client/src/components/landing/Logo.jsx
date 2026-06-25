import { Link } from 'react-router-dom';

// Wordmark + glyph used in the navbar and footer.
export default function Logo({ dark = false }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white font-extrabold">
        M
      </span>
      <span className={`text-lg font-extrabold tracking-tight ${dark ? 'text-white' : 'text-ink-900'}`}>
        Mart<span className="text-brand-600">OS</span>
      </span>
    </Link>
  );
}
