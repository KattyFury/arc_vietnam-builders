import { useEffect, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import type { Member } from '@/data/types'
import { domainOf, safeHref, xUrlFromInput } from '@/lib/favicon'

const inputClass =
  'h-11 w-full rounded-xl border-2 border-[#c4dcff] bg-white px-3 text-sm text-arc-ink focus:border-[#1e6df7] focus:outline-none'
const label = 'mb-1.5 block text-xs font-medium text-arc-ink/85'

/** Visitor's suggested profile edit. It is sent to /admin and shows on the board once approved. */
export default function EditDialog({ member, onClose }: { member: Member; onClose: () => void }) {
  const [name, setName] = useState(member.name)
  const [x, setX] = useState(member.x ?? '')
  const [arcHouse, setArcHouse] = useState(member.arcHouse ?? '')
  const [projects, setProjects] = useState(member.projects.map((p) => ({ name: p.name, url: p.url })))
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const setProject = (i: number, key: 'name' | 'url', value: string) =>
    setProjects((list) => list.map((p, j) => (j === i ? { ...p, [key]: value } : p)))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const xUrl = xUrlFromInput(x)
    const list = projects.filter((p) => p.name.trim() || p.url.trim())
    if (!name.trim()) return setError('Nhập tên.')
    if (xUrl === null) return setError('Nhập @tên hoặc link X hợp lệ.')
    if (arcHouse.trim() && !safeHref(arcHouse)) return setError('Nhập link Arc House hợp lệ.')
    if (list.length === 0) return setError('Cần ít nhất một dự án.')
    if (list.some((p) => !p.name.trim() || !safeHref(p.url) || !domainOf(p.url).includes('.'))) {
      return setError('Mỗi dự án cần tên và website hợp lệ.')
    }
    setState('sending')
    setError('')
    const res = await fetch('/api/submit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        kind: 'edit',
        memberId: member.id,
        person: { name: name.trim(), x: xUrl, arcHouse: arcHouse.trim() || undefined, projects: list },
      }),
    }).catch(() => null)
    if (res?.ok) return setState('sent')
    setError(res?.status === 429 ? 'Bạn đã gửi nhiều lần. Thử lại sau 1 giờ.' : 'Không gửi được. Thử lại sau.')
    setState('idle')
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#16335f]/30 backdrop-blur-sm sm:items-center sm:p-6"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Sửa ${member.name}`}
        className="card-in max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border-2 border-white bg-[#f7fbff] p-5 shadow-[0_20px_50px_rgba(45,105,195,0.28)] sm:rounded-3xl"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="display min-w-0 truncate text-xl font-semibold">Sửa {member.name}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-arc-subtle hover:bg-[#dcebff] hover:text-arc-ink"
          >
            <X size={18} />
          </button>
        </div>

        {state === 'sent' ? (
          <p role="status" className="text-sm text-arc-ink">
            Đã gửi. Admin duyệt xong sẽ hiện trên bảng.
          </p>
        ) : (
          <form onSubmit={(e) => void submit(e)} className="grid gap-3.5" noValidate>
            <label className="block">
              <span className={label}>Tên</span>
              <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="block">
              <span className={label}>X (không bắt buộc)</span>
              <input className={inputClass} value={x} onChange={(e) => setX(e.target.value)} placeholder="@ten hoặc https://x.com/ten" />
            </label>
            <label className="block">
              <span className={label}>Link Arc House (không bắt buộc)</span>
              <input className={inputClass} value={arcHouse} onChange={(e) => setArcHouse(e.target.value)} />
            </label>
            <fieldset className="grid gap-2">
              <legend className={label}>Dự án</legend>
              {projects.map((p, i) => (
                <div key={i} className="grid gap-1.5 rounded-xl bg-[#eef6ff] p-2.5">
                  <input
                    className={inputClass}
                    value={p.name}
                    onChange={(e) => setProject(i, 'name', e.target.value)}
                    placeholder="Tên dự án"
                    aria-label="Tên dự án"
                  />
                  <div className="flex gap-2">
                    <input
                      className={inputClass}
                      value={p.url}
                      onChange={(e) => setProject(i, 'url', e.target.value)}
                      placeholder="https://"
                      aria-label="Website dự án"
                    />
                    <button
                      type="button"
                      onClick={() => setProjects((list) => list.filter((_, j) => j !== i))}
                      className="min-h-[44px] shrink-0 rounded-xl border-2 border-[#c4dcff] bg-white px-3 text-sm font-medium"
                    >
                      Bỏ
                    </button>
                  </div>
                </div>
              ))}
              {projects.length < 10 ? (
                <button
                  type="button"
                  onClick={() => setProjects((list) => [...list, { name: '', url: '' }])}
                  className="min-h-[44px] rounded-xl border-2 border-dashed border-[#c4dcff] text-sm font-medium text-arc-subtle"
                >
                  + Thêm dự án
                </button>
              ) : null}
            </fieldset>
            {error ? (
              <p role="alert" className="text-xs text-[#c62f45]">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={state === 'sending'}
              className="mt-1 h-12 rounded-full puff border-2 border-arc-accent bg-arc-surface text-sm font-extrabold text-arc-ink"
            >
              {state === 'sending' ? 'Đang gửi…' : 'Gửi admin duyệt'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
