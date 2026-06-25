// Indian-style formatting helpers used across the app.

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatCurrency(n) {
  return inr.format(Number(n) || 0);
}

export function formatDateTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// For <input type="date"> values (YYYY-MM-DD).
export function toDateInput(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('en-CA');
}

// Join the parts of an address sub-document into a single readable line.
// Returns '' when no parts are present.
export function formatAddress(addr) {
  if (!addr) return '';
  return [addr.line1, addr.line2, addr.city, addr.state, addr.pincode]
    .filter(Boolean)
    .join(', ');
}
