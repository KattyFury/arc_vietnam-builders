import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { BASE_FILE } from '@/data/types'
import { safeHref } from '@/lib/favicon'
import { REPORT_REASONS, type ReportReason } from '@/lib/reportReasons'

const STORAGE_KEY = 'avnb.admin.key'

interface Report {
  id: number
  member_id: string
  member_name: string
  reason: ReportReason
  website: string | null
  created_at: number
}

const button = 'min-h-[40px] rounded-xl border-2 border-[#c4dcff] bg-white px-4 text-sm font-medium'

export default function Admin() {
  const [key, setKey] = useState(() => localStorage.getItem(STORAGE_KEY) ?? '')
  const [draft, setDraft] = useState('')
  const [reports, setReports] = useState<Report[] | null>(null)
  const [error, setError] = useState('')

  const call = useCallback(
    (path: string, method = 'GET') =>
      fetch(`/api/admin/${path}`, { method, headers: { authorization: `Bearer ${key}` } }),
    [key],
  )

  const load = useCallback(async () => {
    setError('')
    const res = await call('reports').catch(() => null)
    if (res?.ok) {
      localStorage.setItem(STORAGE_KEY, key)
      setReports(((await res.json()) as { reports: Report[] }).reports)
    } else if (res?.status === 401) {
      localStorage.removeItem(STORAGE_KEY)
      setKey('')
      setError('Sai mật khẩu.')
    } else {
      setError('Không tải được report.')
    }
  }, [call, key])

  useEffect(() => {
    if (key) void load()
  }, [key, load])

  const login = (e: FormEvent) => {
    e.preventDefault()
    setKey(draft.trim())
  }

  const remove = async (id: number) => {
    const res = await call(`reports/${id}`, 'DELETE').catch(() => null)
    if (res?.ok) setReports((list) => list?.filter((r) => r.id !== id) ?? null)
    else setError('Không xoá được.')
  }

  return (
    <main className="h-dvh overflow-y-auto px-4 py-6">
      <div className="mx-auto max-w-2xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h1 className="display text-2xl font-extrabold">
            Reports {reports ? <span className="text-arc-accent">{reports.length}</span> : null}
          </h1>
          {reports ? (
            <button type="button" className={button} onClick={() => void load()}>
              Tải lại
            </button>
          ) : null}
        </div>
        {error ? (
          <p role="alert" className="mb-3 text-sm text-[#c62f45]">
            {error}
          </p>
        ) : null}

        {!key ? (
          <form onSubmit={login} className="flex gap-2">
            <input
              type="password"
              aria-label="Mật khẩu admin"
              placeholder="Mật khẩu admin"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="h-11 min-w-0 flex-1 rounded-xl border-2 border-[#c4dcff] bg-white px-3 text-sm"
            />
            <button type="submit" className={button}>
              Vào
            </button>
          </form>
        ) : null}

        {reports?.length === 0 ? <p className="text-sm text-arc-subtle">Chưa có report nào.</p> : null}
        <ul className="grid gap-2.5">
          {reports?.map((r) => {
            const member = BASE_FILE.members?.find((m) => m.id === r.member_id)
            return (
              <li key={r.id} className="soft rounded-2xl border-2 border-white bg-white/90 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="display text-base font-semibold">{r.member_name}</p>
                    <p className="text-xs text-arc-subtle">{new Date(r.created_at).toLocaleString('vi-VN')}</p>
                  </div>
                  <button type="button" className={button} onClick={() => void remove(r.id)}>
                    Xoá
                  </button>
                </div>
                <p className="mt-2 text-sm">{REPORT_REASONS[r.reason] ?? r.reason}</p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 break-all text-xs font-medium text-arc-accent">
                  {[
                    r.website ? { label: r.website, url: r.website } : null,
                    member?.arcHouse ? { label: 'Arc House', url: member.arcHouse } : null,
                    member?.x ? { label: 'X', url: member.x } : null,
                    ...(member?.projects ?? []).map((p) => ({ label: p.name ?? '', url: p.url ?? '' })),
                  ].map((link) =>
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
      </div>
    </main>
  )
}
