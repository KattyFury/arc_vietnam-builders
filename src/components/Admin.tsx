import { useCallback, useEffect, useState } from 'react'
import { useRoster } from '@/data/useRoster'
import { safeHref } from '@/lib/favicon'
import { REPORT_REASONS, type ReportReason } from '@/lib/reportReasons'
import Pending from './Pending'
import ProjectRow from './ProjectRow'

interface Report {
  id: number
  member_id: string
  member_name: string
  reason: ReportReason
  website: string | null
  note: string | null
  created_at: number
}

const call = (path: string, method = 'GET') => fetch(`/api/admin/${path}`, { method })

const button = 'min-h-[40px] rounded-xl border-2 border-[#c4dcff] bg-white px-4 text-sm font-medium'

export default function Admin() {
  const [reports, setReports] = useState<Report[] | null>(null)
  const [error, setError] = useState('')
  const roster = useRoster()

  const load = useCallback(async () => {
    setError('')
    const res = await call('reports').catch(() => null)
    if (res?.ok) {
      setReports(((await res.json()) as { reports: Report[] }).reports)
    } else {
      setError('Không tải được báo cáo.')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const remove = async (id: number) => {
    const res = await call(`reports/${id}`, 'DELETE').catch(() => null)
    if (res?.ok) setReports((list) => list?.filter((r) => r.id !== id) ?? null)
    else setError('Không xoá được.')
  }

  return (
    <main className="h-dvh overflow-y-auto px-4 py-6">
      <div className="mx-auto max-w-2xl">
        <Pending />
        <div className="mb-4 flex items-center justify-between gap-3">
          <h1 className="display text-2xl font-extrabold">
            Báo cáo {reports ? <span className="text-arc-accent">{reports.length}</span> : null}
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

        {reports?.length === 0 ? <p className="text-sm text-arc-subtle">Chưa có báo cáo nào.</p> : null}
        <ul className="grid gap-2.5">
          {reports?.map((r) => {
            const member = roster.everyone.find((m) => m.id === r.member_id)
            const onBoard = (u: string) => member?.projects.some((p) => p.url.replace(/\/$/, '') === u.replace(/\/$/, ''))
            return (
              <li key={r.id} className="soft rounded-2xl border-2 border-white bg-white/90 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="display text-base font-semibold">{r.member_name}</p>
                    <p className="text-xs text-arc-subtle">{new Date(r.created_at).toLocaleString('vi-VN')}</p>
                  </div>
                  <button type="button" className={button} onClick={() => void remove(r.id)}>
                    Bỏ qua
                  </button>
                </div>
                <p className="mt-2 text-sm">{REPORT_REASONS[r.reason] ?? r.reason}</p>
                {r.note ? <p className="mt-1 whitespace-pre-wrap break-words text-sm text-arc-ink/80">{r.note}</p> : null}
                <div className="mt-3 grid gap-1.5">
                  {/* Fixing a project settles its report, so it leaves the list. */}
                  {member?.projects.map((p) => (
                    <ProjectRow
                      key={p.url}
                      project={p}
                      onDone={() => {
                        roster.reload()
                        void remove(r.id)
                      }}
                    />
                  ))}
                  {member && member.projects.length === 0 ? (
                    <p className="text-xs text-arc-subtle">Không còn dự án nào trên bảng.</p>
                  ) : null}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 break-all text-xs font-medium text-arc-accent">
                  {[
                    r.website && !onBoard(r.website) ? { label: `Website được báo: ${r.website}`, url: r.website } : null,
                    member?.arcHouse ? { label: 'Arc House', url: member.arcHouse } : null,
                    member?.x ? { label: 'X', url: member.x } : null,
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
