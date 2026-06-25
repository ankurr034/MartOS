import { Link } from 'react-router-dom';

// One button, three looks. Renders as a router <Link> when `to` is given,
// an <a> when `href` is given, otherwise a <button>.
const VARIANTS = {
  primary:
    'bg-brand-600 text-white hover:bg-brand-700 shadow-sm',
  secondary:
    'bg-white text-ink-800 ring-1 ring-inset ring-ink-200 hover:bg-ink-50',
  ghost:
    'text-ink-700 hover:text-brand-600',
  white:
    'bg-white text-brand-700 hover:bg-brand-50 shadow-sm',
};

const SIZES = {
  sm: 'px-3.5 py-2 text-sm',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3 text-base',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  to,
  href,
  className = '',
  children,
  ...props
}) {
  const classes = `inline-flex items-center justify-center gap-2 rounded-lg font-semibold
    transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400
    focus-visible:ring-offset-2 ${VARIANTS[variant]} ${SIZES[size]} ${className}`;

  if (to) return <Link to={to} className={classes} {...props}>{children}</Link>;
  if (href) return <a href={href} className={classes} {...props}>{children}</a>;
  return <button className={classes} {...props}>{children}</button>;
}
