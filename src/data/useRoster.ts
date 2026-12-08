import { useCallback, useEffect, useMemo, useState } from 'react'
import { normalizeUrl } from '@/lib/favicon'
import {
  BASE_FILE,
  builderList,
  parseMembers,
  type Member,
  type RawFile,
  type RawMember,
  type RawProject,
} from './types'

/** Approved visitor additions, served by the worker from D1. */
interface Additions {
  people: RawMember[]
  projects: { memberId: string; project: RawProject }[]
  /** Applied in order: add a project, remove or update one (matched by URL), or replace the profile. */
  changes: {
    memberId: string
    url: string
    action: 'add' | 'remove' | 'update' | 'replace'
    name?: string
    newUrl?: string
    data?: RawMember & RawProject
  }[]
}

const EMPTY: Additions = { people: [], projects: [], changes: [] }

function merge(base: RawFile, add: Additions): RawFile {
  const members: RawMember[] = [...(base.members ?? []), ...add.people].map((m) => ({
    ...m,
    projects: [...(m.projects ?? [])],
  }))
  for (const { memberId, project } of add.projects) {
    members.find((m) => m.id === memberId)?.projects?.push(project)
  }
  const same = (a?: string, b?: string) => normalizeUrl(a ?? '').replace(/\/$/, '') === normalizeUrl(b ?? '').replace(/\/$/, '')
  for (const c of add.changes ?? []) {
    const m = members.find((x) => x.id === c.memberId)
    if (!m?.projects) continue
    if (c.action === 'add' && c.data) m.projects.push({ name: c.data.name, url: c.data.url, logo: c.data.logo })
    else if (c.action === 'remove') m.projects = m.projects.filter((p) => !same(p.url, c.url))
    else if (c.action === 'update') {
      m.projects = m.projects.map((p) => (same(p.url, c.url) ? { ...p, name: c.name, url: c.newUrl, logo: undefined } : p))
    } else if (c.action === 'replace' && c.data) {
      // A new X account means the stored picture belongs to the old one.
      if (c.data.x !== m.x) m.avatar = undefined
      Object.assign(m, { name: c.data.name, x: c.data.x, arcHouse: c.data.arcHouse, projects: c.data.projects ?? [] })
    }
  }
  return { ...base, members }
}

export type SubmitResult = 'ok' | 'too_many' | 'error'

export interface Roster {
  /** Everyone on the board, including members who have no project yet. */
  everyone: Member[]
  /** Members with at least one project: the ones that get a bubble. */
  builders: Member[]
  /** Sends a new person to /admin; it shows on the board once approved. */
  submitPerson: (person: Omit<RawMember, 'id'>) => Promise<SubmitResult>
  submitProject: (memberId: string, project: RawProject) => Promise<SubmitResult>
  /** Fetch approved additions and admin edits again. */
  reload: () => void
}

async function submit(body: unknown): Promise<SubmitResult> {
  const res = await fetch('/api/submit', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => null)
  if (res?.ok) return 'ok'
  return res?.status === 429 ? 'too_many' : 'error'
}

export function useRoster(): Roster {
  const [additions, setAdditions] = useState<Additions>(EMPTY)

  const reload = useCallback(() => {
    fetch('/api/additions')
      .then((r) => (r.ok ? (r.json() as Promise<Additions>) : EMPTY))
      .then(setAdditions)
      .catch(() => {})
  }, [])

  useEffect(() => {
    // Left over from when additions were kept in the visitor's browser.
    localStorage.removeItem('arcvn.additions.v1')
    reload()
  }, [reload])

  const merged = useMemo(() => merge(BASE_FILE, additions), [additions])
  const everyone = useMemo(() => parseMembers(merged), [merged])
  const builders = useMemo(() => builderList(everyone), [everyone])

  const submitPerson = useCallback((person: Omit<RawMember, 'id'>) => submit({ kind: 'person', person }), [])
  const submitProject = useCallback(
    (memberId: string, project: RawProject) => submit({ kind: 'project', memberId, project }),
    [],
  )

  return { everyone, builders, submitPerson, submitProject, reload }
}
