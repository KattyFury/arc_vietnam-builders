import { useCallback, useEffect, useState } from 'react'
import { BASE_FILE } from '@/data/types'
import { safeHref } from '@/lib/favicon'

interface Submission {
  id: number
  kind: 'person' | 'project' | 'edit'
  member_id: string | null
  data: string
  created_at: number
}

interface Project {
  name: string
  url: string
  logo?: string
}

interface Person {
  name: string
  x?: string
  arcHouse?: string
  projects: Project[]
}

const button = 'min-h-[40px] rounded-xl border-2 border-[#c4dcff] bg-white px-4 text-sm font-medium'

/** Visitor additions waiting for approval in /admin. */
export default function Pending() {
  const [items, setItems] = useState<Submission[] | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/submissions').catch(() => null)
    if (res?.ok) setItems(((await res.json()) as { submissions: Submission[] }).submissions)
    else setError('Không tải được danh sách chờ duyệt.')
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const act = async (id: number, approve: boolean) => {
    const res = await fetch(`/api/admin/submissions/${id}${approve ? '/approve' : ''}`, {
      method: approve ? 'POST' : 'DELETE',
    }).catch(() => null)
    if (res?.ok) setItems((list) => list?.filter((s) => s.id !== id) ?? null)
    else setError(approve ? 'Không duyệt được.' : 'Không xoá được.')
  }

  return (
    <section className="mb-8">
      <h2 className="display mb-3 text-2xl font-extrabold">
        Chờ duyệt {items ? <span className="text-arc-accent">{items.length}</span> : null}
      </h2>
      {error ? (
        <p role="alert" className="mb-3 text-sm text-[#c62f45]">
          {error}
        </p>
      ) : null}
      {items?.length === 0 ? <p className="text-sm text-arc-subtle">Không có gì chờ duyệt.</p> : null}
      <ul className="grid gap-2.5">
        {items?.map((s) => {
          const data = JSON.parse(s.data) as Person & Project
          const owner = BASE_FILE.members?.find((m) => m.id === s.member_id)?.name ?? s.member_id
          const links =
            s.kind !== 'project'
              ? [
                  ...data.projects.map((p) => ({ label: `${p.name} · ${p.url}`, url: p.url })),
                  data.x ? { label: 'X', url: data.x } : null,
                  data.arcHouse ? { label: 'Arc House', url: data.arcHouse } : null,
                ]
              : [{ label: data.url, url: data.url }, data.logo ? { label: 'Logo', url: data.logo } : null]
          return (
            <li key={s.id} className="soft rounded-2xl border-2 border-white bg-white/90 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-arc-subtle">
                    {s.kind === 'person' ? 'Người mới' : s.kind === 'edit' ? `Sửa hồ sơ ${owner} thành:` : `Dự án mới cho ${owner}`}
                  </p>
                  <p className="display text-base font-semibold">{data.name}</p>
                  <p className="text-xs text-arc-subtle">{new Date(s.created_at).toLocaleString('vi-VN')}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" className={`${button} border-arc-accent`} onClick={() => void act(s.id, true)}>
                    Duyệt
                  </button>
                  <button type="button" className={button} onClick={() => void act(s.id, false)}>
                    Xoá
                  </button>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 break-all text-xs font-medium text-arc-accent">
                {links.map((link) =>
                  link && safeHref(link.url) ? (
                    <a key={link.url} href={safeHref(link.url)} target="_blank" rel="noopener noreferrer">
                      {link.label}
                    </a>
                  ) : null,
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
