import { useCallback, useEffect, useMemo, useState } from 'react'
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
}

const EMPTY: Additions = { people: [], projects: [] }

function merge(base: RawFile, add: Additions): RawFile {
  const members: RawMember[] = [...(base.members ?? []), ...add.people].map((m) => ({
    ...m,
    projects: [...(m.projects ?? [])],
  }))
  for (const { memberId, project } of add.projects) {
    members.find((m) => m.id === memberId)?.projects?.push(project)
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

  useEffect(() => {
    // Left over from when additions were kept in the visitor's browser.
    localStorage.removeItem('arcvn.additions.v1')
    fetch('/api/additions')
      .then((r) => (r.ok ? (r.json() as Promise<Additions>) : EMPTY))
      .then(setAdditions)
      .catch(() => {})
  }, [])

  const merged = useMemo(() => merge(BASE_FILE, additions), [additions])
  const everyone = useMemo(() => parseMembers(merged), [merged])
  const builders = useMemo(() => builderList(everyone), [everyone])

  const submitPerson = useCallback((person: Omit<RawMember, 'id'>) => submit({ kind: 'person', person }), [])
  const submitProject = useCallback(
    (memberId: string, project: RawProject) => submit({ kind: 'project', memberId, project }),
    [],
  )

  return { everyone, builders, submitPerson, submitProject }
}
