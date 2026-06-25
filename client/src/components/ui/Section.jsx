import Container from './Container.jsx';

// A vertical page section with consistent padding + optional centered header
// (eyebrow label + title + subtitle), the repeating Zoho layout pattern.
export default function Section({
  id,
  eyebrow,
  title,
  subtitle,
  className = '',
  containerClassName = '',
  children,
}) {
  return (
    <section id={id} className={`py-16 sm:py-24 ${className}`}>
      <Container className={containerClassName}>
        {(eyebrow || title || subtitle) && (
          <div className="mx-auto mb-12 max-w-2xl text-center">
            {eyebrow && <span className="eyebrow mb-3">{eyebrow}</span>}
            {title && <h2 className="mt-3 text-3xl sm:text-4xl">{title}</h2>}
            {subtitle && <p className="mt-4 text-lg text-ink-500">{subtitle}</p>}
          </div>
        )}
        {children}
      </Container>
    </section>
  );
}
