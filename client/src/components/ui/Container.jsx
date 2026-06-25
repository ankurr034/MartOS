// Centered max-width wrapper used by every section (keeps content aligned).
export default function Container({ className = '', children }) {
  return (
    <div className={`mx-auto w-full max-w-[1200px] px-6 ${className}`}>{children}</div>
  );
}
