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

const STORAGE_KEY = 'arcvn.additions.v1'

interface Additions {
  people: RawMember[]
  projects: { memberId: string; project: RawProject }[]
}

const EMPTY: Additions = { people: [], projects: [] }

function load(): Additions {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<Additions> | null
    if (!parsed) return EMPTY
    return {
      people: Array.isArray(parsed.people) ? parsed.people : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
    }
  } catch {
    return EMPTY
  }
}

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

function slug(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return base || 'member'
}

export interface Roster {
  /** Everyone in the file, including members who have no project yet. */
  everyone: Member[]
  /** Members with at least one project: the ones that get a bubble. */
  builders: Member[]
  /** Number of people and projects added in this browser. */
  localCount: number
  addPerson: (person: Omit<RawMember, 'id'>) => string
  addProject: (memberId: string, project: RawProject) => void
  clearLocal: () => void
  /** The full members.json, base file plus local additions. */
  exportJson: () => string
}

export function useRoster(): Roster {
  const [additions, setAdditions] = useState<Additions>(load)

  useEffect(() => {
    try {
      if (additions.people.length === 0 && additions.projects.length === 0) {
        localStorage.removeItem(STORAGE_KEY)
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(additions))
      }
    } catch {
      // Storage can be unavailable (private mode); additions then last for this session only.
    }
  }, [additions])

  const merged = useMemo(() => merge(BASE_FILE, additions), [additions])
  const everyone = useMemo(() => parseMembers(merged), [merged])
  const builders = useMemo(() => builderList(everyone), [everyone])

  const addPerson = useCallback(
    (person: Omit<RawMember, 'id'>) => {
      const taken = new Set(everyone.map((m) => m.id))
      let id = slug(person.name ?? '')
      while (taken.has(id)) id = `${slug(person.name ?? '')}-${Math.random().toString(36).slice(2, 8)}`
      setAdditions((prev) => ({ ...prev, people: [...prev.people, { ...person, id }] }))
      return id
    },
    [everyone],
  )

  const addProject = useCallback((memberId: string, project: RawProject) => {
    setAdditions((prev) => {
      const ownPerson = prev.people.some((p) => p.id === memberId)
      return ownPerson
        ? {
            ...prev,
            people: prev.people.map((p) =>
              p.id === memberId ? { ...p, projects: [...(p.projects ?? []), project] } : p,
            ),
          }
        : { ...prev, projects: [...prev.projects, { memberId, project }] }
    })
  }, [])

  const clearLocal = useCallback(() => setAdditions(EMPTY), [])
  const exportJson = useCallback(() => `${JSON.stringify(merged, null, 2)}\n`, [merged])

  return {
    everyone,
    builders,
    localCount: additions.people.length + additions.projects.length,
    addPerson,
    addProject,
    clearLocal,
    exportJson,
  }
}
