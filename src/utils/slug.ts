export const slugify = (input: string): string => {
  const s = (input || '').toLowerCase().trim()
  // replace spaces and underscores with hyphen
  let slug = s.replace(/\s+/g, '-').replace(/_/g, '-')
  // remove invalid chars
  slug = slug.replace(/[^a-z0-9-]/g, '')
  // collapse multiple hyphens
  slug = slug.replace(/-+/g, '-')
  // trim hyphens
  slug = slug.replace(/^-+|-+$/g, '')
  return slug || 'workspace'
}

