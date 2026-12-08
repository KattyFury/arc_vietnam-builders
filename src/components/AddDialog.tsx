import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { toast } from 'sonner'
import type { Member } from '@/data/types'
import type { Roster, SubmitResult } from '@/data/useRoster'
import { domainOf, projectNameFromUrl, safeHref, xUrlFromInput } from '@/lib/favicon'

interface Props {
  roster: Roster
  onClose: () => void
}

type Tab = 'person' | 'project'

const inputClass =
  'h-11 w-full rounded-xl soft border-2 border-white bg-white/80 px-3.5 text-sm text-arc-ink placeholder:text-arc-subtle focus:border-[#1e6df7] focus:outline-none'

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string
  hint?: string
  error?: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-arc-ink/85">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="mt-1 block text-xs text-[#c62f45]">
          {error}
        </span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-arc-subtle">{hint}</span>
      ) : null}
    </label>
  )
}

type Errors = Record<string, string>

const SENT = 'Đã gửi. Admin duyệt xong sẽ hiện trên bảng.'

/** True when sent; shows the error otherwise. */
function sent(result: SubmitResult): boolean {
  if (result === 'ok') toast.success(SENT)
  else toast.error(result === 'too_many' ? 'Bạn đã gửi nhiều lần. Thử lại sau 1 giờ.' : 'Không gửi được. Thử lại sau.')
  return result === 'ok'
}

function validateProject(name: string, url: string, errors: Errors, prefix: string): void {
  if (!url.trim()) errors[`${prefix}Url`] = 'Nhập website dự án.'
  else if (!safeHref(url) || !domainOf(url).includes('.')) errors[`${prefix}Url`] = 'Nhập địa chỉ website hợp lệ.'
  if (!name.trim() && !projectNameFromUrl(url)) errors[`${prefix}Name`] = 'Nhập tên dự án.'
}

const siteKey = (u: string) => (safeHref(u) ?? u).replace(/\/$/, '').toLowerCase()
const handleOf = (x?: string) => x?.split('/').pop()?.toLowerCase()
const slugOf = (arcHouse?: string) => /\/users\/([^/?#]+)/.exec(arcHouse ?? '')?.[1]?.toLowerCase()

function PersonForm({ roster, onDone }: { roster: Roster; onDone: () => void }) {
  const [name, setName] = useState('')
  const [x, setX] = useState('')
  const [arcHouse, setArcHouse] = useState('')
  const [pUrl, setPUrl] = useState('')
  const [pName, setPName] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [sending, setSending] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const next: Errors = {}
    if (!name.trim()) next.name = 'Nhập tên.'
    const xUrl = xUrlFromInput(x)
    if (xUrl === null) next.x = 'Nhập @tên hoặc link X hợp lệ.'
    const arcLink = arcHouse.trim() ? safeHref(arcHouse) : undefined
    if (arcHouse.trim() && !arcLink) next.arcHouse = 'Nhập link Arc House hợp lệ.'
    validateProject(pName, pUrl, next, 'p')
    const existing = roster.everyone.find(
      (m) =>
        (xUrl && handleOf(m.x) === handleOf(xUrl)) ||
        (arcLink && slugOf(arcLink) !== undefined && slugOf(m.arcHouse) === slugOf(arcLink)),
    )
    if (existing) next.name = `${existing.name} đã có trên bảng. Dùng tab "Thêm dự án".`
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSending(true)
    const result = await roster.submitPerson({
      name: name.trim(),
      x: xUrl ?? undefined,
      arcHouse: arcLink,
      projects: [{ name: pName.trim() || projectNameFromUrl(pUrl), url: pUrl.trim() }],
    })
    setSending(false)
    if (sent(result)) onDone()
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="grid gap-3.5" noValidate>
      <Field label="Tên" error={errors.name}>
        <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      </Field>
      <Field label="X (không bắt buộc)" hint="Dùng ảnh đại diện X. Bỏ trống thì hiện chữ cái đầu." error={errors.x}>
        <input className={inputClass} value={x} onChange={(e) => setX(e.target.value)} placeholder="@ten hoặc https://x.com/ten" />
      </Field>
      <Field label="Link Arc House (không bắt buộc)" error={errors.arcHouse}>
        <input
          className={inputClass}
          value={arcHouse}
          onChange={(e) => setArcHouse(e.target.value)}
          placeholder="https://community.arc.io/home/users/..."
        />
      </Field>
      <Field label="Website dự án" error={errors.pUrl}>
        <input className={inputClass} value={pUrl} onChange={(e) => setPUrl(e.target.value)} placeholder="https://" />
      </Field>
      <Field label="Tên dự án" hint="Bỏ trống thì lấy từ website." error={errors.pName}>
        <input
          className={inputClass}
          value={pName}
          onChange={(e) => setPName(e.target.value)}
          placeholder={projectNameFromUrl(pUrl) || 'Tên dự án'}
        />
      </Field>
      <button
        type="submit"
        disabled={sending}
        className="mt-1 h-12 rounded-full puff border-2 border-arc-accent bg-arc-surface text-sm font-extrabold text-arc-ink transition-colors hover:bg-[#c9defc]"
      >
        {sending ? 'Đang gửi…' : 'Gửi admin duyệt'}
      </button>
    </form>
  )
}

function ProjectForm({ roster, onDone }: { roster: Roster; onDone: () => void }) {
  const sorted = useMemo(
    () => [...roster.everyone].sort((a: Member, b: Member) => a.name.localeCompare(b.name)),
    [roster.everyone],
  )
  const [memberId, setMemberId] = useState('')
  const [pName, setPName] = useState('')
  const [pUrl, setPUrl] = useState('')
  const [logo, setLogo] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [sending, setSending] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const next: Errors = {}
    const member = roster.everyone.find((m) => m.id === memberId)
    if (!member) next.member = 'Chọn một người.'
    validateProject(pName, pUrl, next, 'p')
    if (logo.trim() && !safeHref(logo)) next.logo = 'Nhập link ảnh hợp lệ.'
    if (member && !next.pUrl) {
      const norm = (u: string) => (safeHref(u) ?? '').replace(/\/$/, '').toLowerCase()
      const dup = member.projects.some((p) => norm(p.url) === norm(pUrl))
      if (dup) next.pUrl = `${member.name} đã có dự án này.`
    }
    setErrors(next)
    if (!member || Object.keys(next).length > 0) return

    setSending(true)
    const result = await roster.submitProject(member.id, {
      name: pName.trim() || projectNameFromUrl(pUrl),
      url: pUrl.trim(),
      logo: logo.trim() ? safeHref(logo) : undefined,
    })
    setSending(false)
    if (sent(result)) onDone()
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="grid gap-3.5" noValidate>
      <Field label="Người" error={errors.member}>
        <select
          className={`${inputClass} appearance-none`}
          value={memberId}
          onChange={(e) => setMemberId(e.target.value)}
          autoFocus
        >
          <option value="" className="bg-white">
            Chọn một người
          </option>
          {sorted.map((m) => (
            <option key={m.id} value={m.id} className="bg-white">
              {m.name}
              {m.projects.length > 0 ? ` (${m.projects.length})` : ' (chưa có dự án)'}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Website dự án" error={errors.pUrl}>
        <input className={inputClass} value={pUrl} onChange={(e) => setPUrl(e.target.value)} placeholder="https://" />
      </Field>
      <Field label="Tên dự án" hint="Bỏ trống thì lấy từ website." error={errors.pName}>
        <input
          className={inputClass}
          value={pName}
          onChange={(e) => setPName(e.target.value)}
          placeholder={projectNameFromUrl(pUrl) || 'Tên dự án'}
        />
      </Field>
      <Field label="Link logo (không bắt buộc)" hint="Bỏ trống thì dùng icon của website." error={errors.logo}>
        <input className={inputClass} value={logo} onChange={(e) => setLogo(e.target.value)} placeholder="https://" />
      </Field>
      <button
        type="submit"
        disabled={sending}
        className="mt-1 h-12 rounded-full puff border-2 border-arc-accent bg-arc-surface text-sm font-extrabold text-arc-ink transition-colors hover:bg-[#c9defc]"
      >
        {sending ? 'Đang gửi…' : 'Gửi admin duyệt'}
      </button>
    </form>
  )
}

export default function AddDialog({ roster, onClose }: Props) {
  const [tab, setTab] = useState<Tab>('person')
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#16335f]/30 backdrop-blur-sm sm:items-center sm:p-6"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Thêm vào bảng"
        className="card-in max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border-2 border-white bg-[#f7fbff] p-5 shadow-[0_20px_50px_rgba(45,105,195,0.28)] sm:rounded-3xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="display text-xl font-semibold">Thêm vào bảng</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-10 w-10 items-center justify-center rounded-full text-arc-subtle hover:bg-[#dcebff] hover:text-arc-ink"
          >
            <X size={18} />
          </button>
        </div>

        <div role="tablist" className="mb-4 grid grid-cols-2 rounded-full soft border-2 border-white bg-white/80 p-1">
          {(
            [
              ['person', 'Thêm người'],
              ['project', 'Thêm dự án'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`min-h-[40px] rounded-full px-3 text-sm font-semibold transition-colors ${
                tab === id ? 'bg-arc-surface text-arc-ink ring-2 ring-arc-accent' : 'text-arc-subtle hover:text-arc-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'person' ? (
          <PersonForm roster={roster} onDone={onClose} />
        ) : (
          <ProjectForm roster={roster} onDone={onClose} />
        )}
      </div>
    </div>
  )
}
