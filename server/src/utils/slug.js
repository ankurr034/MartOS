/**
 * Turn a shop name into a URL-safe, unique slug used as the tenant handle.
 *   "Sharma's Mart!" -> "sharma-s-mart"  (and "-1", "-2" ... if taken)
 */
function slugify(str) {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-') // non-alphanumeric -> dash
    .replace(/^-+|-+$/g, '');    // trim leading/trailing dashes
}

async function generateUniqueSlug(TenantModel, name) {
  const base = slugify(name) || 'shop';
  let slug = base;
  let n = 0;
  // Loop until we find a free slug. The unique index is the real safety net.
  while (await TenantModel.exists({ slug })) {
    n += 1;
    slug = `${base}-${n}`;
  }
  return slug;
}

module.exports = { slugify, generateUniqueSlug };
