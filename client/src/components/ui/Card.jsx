// Generic surface card with a subtle border + hover lift, the building block
// for module/feature/vertical grids.
export default function Card({ className = '', hover = false, children }) {
  return (
    <div
      className={`rounded-2xl border border-ink-100 bg-white p-6 shadow-card
        ${hover ? 'transition-all hover:-translate-y-1 hover:shadow-lift' : ''} ${className}`}
    >
      {children}
    </div>
  );
}
