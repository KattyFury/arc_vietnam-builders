import raw from './members.json'
import { normalizeUrl } from '@/lib/favicon'

export interface Project {
  id: string
  name: string
  url: string
  logo?: string
  ownerId: string
}

export interface Member {
  id: string
  name: string
  avatar?: string
  bio: string
  tags: string[]
  /** Arc House Architect badge tier shown as stars, 0 to 3. */
  tier: number
  arcHouse?: string
  x?: string
  projects: Project[]
}

export type ViewMode = 'people' | 'projects'

export interface BoardItem {
  key: string
  kind: 'member' | 'project'
  member: Member
  project?: Project
  /** Other builders listing the same project URL (one bubble per project). */
  coOwners?: Member[]
}

export interface RawProject {
  name?: string
  url?: string
  logo?: string
}

export interface RawMember {
  id?: string
  name?: string
  avatar?: string
  bio?: string
  tags?: string[]
  tier?: number
  arcHouse?: string
  x?: string
  projects?: RawProject[]
}

export interface RawFile {
  community?: string
  isSample?: boolean
  members?: RawMember[]
}

/** Default profile picture from an X profile URL, via unavatar.io. */
function xAvatar(x?: string): string | undefined {
  const handle = x?.match(/(?:x|twitter)\.com\/@?([A-Za-z0-9_]{1,15})/i)?.[1]
  return handle ? `https://unavatar.io/x/${handle}` : undefined
}

/** Parse every member in a file, builders or not. */
export function parseMembers(file: RawFile): Member[] {
  const seen = new Set<string>()
  const out: Member[] = []
  for (const [index, m] of (file.members ?? []).entries()) {
    const name = (m.name ?? '').trim()
    if (!name) continue
    let id = (m.id ?? '').trim() || `member-${index}`
    while (seen.has(id)) id = `${id}-${index}`
    seen.add(id)
    const projects: Project[] = (m.projects ?? [])
      .filter((p) => (p.name ?? '').trim() && (p.url ?? '').trim())
      .map((p, pi) => ({
        id: `${id}:${pi}`,
        name: (p.name ?? '').trim(),
        url: normalizeUrl(p.url ?? ''),
        logo: p.logo?.trim() || undefined,
        ownerId: id,
      }))
    const x = m.x?.trim() || undefined
    out.push({
      id,
      name,
      avatar: m.avatar?.trim() || xAvatar(x),
      x,
      tier: Math.min(3, Math.max(0, Math.trunc(Number(m.tier) || 0))),
      bio: (m.bio ?? '').trim(),
      tags: (m.tags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean),
      arcHouse: m.arcHouse?.trim() || undefined,
      projects,
    })
  }
  return out
}

/** The members.json that ships with the app. */
export const BASE_FILE = raw as RawFile

export const COMMUNITY = BASE_FILE.community ?? 'Arc Vietnam'
export const IS_SAMPLE = BASE_FILE.isSample === true

/** Only builders (members with at least one project) get a bubble. */
export const builderList = (members: Member[]): Member[] => members.filter((m) => m.projects.length > 0)

export function buildItems(builders: Member[], mode: ViewMode): BoardItem[] {
  if (mode === 'people') {
    return builders.map((member) => ({ key: `m:${member.id}`, kind: 'member', member }))
  }
  const byUrl = new Map<string, BoardItem>()
  for (const member of builders) {
    for (const project of member.projects) {
      const url = project.url.toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '')
      const first = byUrl.get(url)
      if (!first) byUrl.set(url, { key: `p:${project.id}`, kind: 'project', member, project })
      else if (first.member.id !== member.id && !first.coOwners?.some((m) => m.id === member.id))
        first.coOwners = [...(first.coOwners ?? []), member]
    }
  }
  return [...byUrl.values()]
}

export function matchesQuery(item: BoardItem, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const hay: string[] = [item.member.name, item.member.bio, ...item.member.tags]
  if (item.project) hay.push(item.project.name, item.project.url, ...(item.coOwners ?? []).map((m) => m.name))
  else for (const p of item.member.projects) hay.push(p.name, p.url)
  return hay.some((h) => h.toLowerCase().includes(q))
}
