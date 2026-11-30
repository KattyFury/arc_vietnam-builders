import { domainOf, safeHref, xUrlFromInput } from './favicon'

export interface ParsedProfile {
  /** Canonical Arc House profile link, when one was found. */
  arcHouse?: string
  /** Last path segment of the Arc House link, e.g. "hey-fab-n3wwbr1hvy". */
  arcSlug?: string
  name?: string
  /** https://x.com/handle */
  x?: string
  /** Project website candidates found in the text, in order. */
  websites: string[]
}

const ARC_USER = /community\.arc\.io\/home\/users\/([A-Za-z0-9-]+)/i
const URL_PATTERN = /(?:https?:\/\/|www\.)[^\s<>()[\]"']+/gi

/** Domains that are never a project website. */
const NOT_A_PROJECT = [
  'arc.io',
  'x.com',
  'twitter.com',
  't.co',
  't.me',
  'telegram.me',
  'discord.com',
  'discord.gg',
  'linkedin.com',
  'facebook.com',
  'instagram.com',
  'youtube.com',
  'youtu.be',
  'tiktok.com',
  'medium.com',
  'google.com',
]

function isNotProject(url: string): boolean {
  const d = domainOf(url)
  return !d || NOT_A_PROJECT.some((bad) => d === bad || d.endsWith(`.${bad}`))
}

/** Lowercase ASCII slug that also folds Vietnamese letters, e.g. "Bảo Trần" -> "bao-tran". */
export function foldSlug(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function titleCase(words: string): string {
  return words.replace(/\b\w/g, (c) => c.toUpperCase())
}

function trimUrl(raw: string): string {
  return raw.replace(/[.,;:!?]+$/, '')
}

/**
 * Reads a pasted Arc House profile link, or the full text copied from a profile page,
 * and pulls out the name, X account and project websites.
 */
export function parseProfile(input: string): ParsedProfile {
  const text = input.trim()
  if (!text) return { websites: [] }

  const arcMatch = ARC_USER.exec(text)
  const arcSlug = arcMatch?.[1]
  const arcHouse = arcSlug ? `https://community.arc.io/home/users/${arcSlug}` : undefined

  const urls = (text.match(URL_PATTERN) ?? []).map(trimUrl)

  let x: string | undefined
  for (const u of urls) {
    const candidate = xUrlFromInput(u)
    if (candidate) {
      x = candidate
      break
    }
  }
  if (!x) {
    const at = /(?:^|\s)@([A-Za-z0-9_]{2,15})\b/.exec(text)
    if (at) x = `https://x.com/${at[1]}`
  }

  const websites: string[] = []
  const seen = new Set<string>()
  for (const u of urls) {
    const href = safeHref(u)
    if (!href || isNotProject(href)) continue
    const key = href.replace(/\/$/, '').toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    websites.push(href)
  }

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && l.length <= 60 && !/^(?:https?:\/\/|www\.)/i.test(l))

  let name: string | undefined
  if (arcSlug) {
    const base = arcSlug.replace(/-[a-z0-9]{10}$/i, '')
    // Prefer the real spelling from the pasted text (keeps Vietnamese accents).
    name = lines.find((l) => foldSlug(l) === base) ?? titleCase(base.replace(/-/g, ' ')).trim()
  } else {
    name = lines.find((l) => !l.startsWith('@') && /\p{L}/u.test(l))
  }
  if (!name && x) name = x.split('/').pop()

  return { arcHouse, arcSlug, name: name || undefined, x, websites }
}
