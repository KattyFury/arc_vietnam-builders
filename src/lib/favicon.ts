/** Make sure a user-entered URL has a protocol so it can be opened and parsed. */
export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  return /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

/** Only http(s) links are ever rendered as anchors. */
export function safeHref(raw: string): string | undefined {
  try {
    const url = new URL(normalizeUrl(raw))
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined
  } catch {
    return undefined
  }
}

export function domainOf(raw: string): string {
  try {
    return new URL(normalizeUrl(raw)).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

export function faviconUrl(raw: string, size = 128): string | undefined {
  const domain = domainOf(raw)
  return domain
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=${size}`
    : undefined
}

/**
 * For a site without an icon the service answers 404 with a 16px globe. That body is still
 * a valid image, so onError does not fire; the size is the only sign in an <img>.
 */
export function isMissingFavicon(img: HTMLImageElement, logo?: string): boolean {
  return img.getAttribute('src') !== logo && img.naturalWidth <= 16
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function hueOf(seed: string): number {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  return hash % 360
}

export function tileColor(seed: string): string {
  return `hsl(${hueOf(seed)} 80% 86%)`
}

export function dotColor(seed: string): string {
  return `hsl(${hueOf(seed)} 85% 68%)`
}

/** A readable project name guessed from a site address, e.g. arc-broadcast.vercel.app -> Arc Broadcast. */
export function projectNameFromUrl(raw: string): string {
  const label = domainOf(raw).split('.')[0] ?? ''
  return label
    .replace(/[-_]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

/**
 * Accepts "@handle", "handle" or an x.com / twitter.com link.
 * Returns undefined for empty input and null when the input is not a valid X profile.
 */
export function xUrlFromInput(input: string): string | undefined | null {
  const v = input.trim()
  if (!v) return undefined
  const bare = /^@?([A-Za-z0-9_]{1,15})$/.exec(v)
  if (bare) return `https://x.com/${bare[1]}`
  const link = /^(?:https?:\/\/)?(?:www\.)?(?:x|twitter)\.com\/@?([A-Za-z0-9_]{1,15})\/?(?:[?#].*)?$/i.exec(v)
  return link ? `https://x.com/${link[1]}` : null
}
