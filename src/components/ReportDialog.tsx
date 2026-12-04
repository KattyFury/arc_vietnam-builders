import { useEffect, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import type { Member } from '@/data/types'
import { REPORT_REASONS, type ReportReason } from '@/lib/reportReasons'

const inputClass =
  'h-11 w-full rounded-xl border-2 border-[#c4dcff] bg-white px-3 text-sm text-arc-ink focus:border-[#1e6df7] focus:outline-none'

const ERRORS: Record<string, string> = {
  bad_website: 'Nhập địa chỉ website hợp lệ.',
  too_many: 'Bạn đã gửi nhiều report. Thử lại sau 1 giờ.',
}

export default function ReportDialog({ member, onClose }: { member: Member; onClose: () => void }) {
  const [reason, setReason] = useState<ReportReason | ''>('')
  const [website, setWebsite] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!reason) return setError('Chọn một lý do.')
    if (reason === 'more_projects' && !website.trim()) return setError(ERRORS.bad_website)
    setState('sending')
    setError('')
    const res = await fetch('/api/report', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ memberId: member.id, reason, website }),
    }).catch(() => null)
    if (res?.ok) return setState('sent')
    const code = ((await res?.json().catch(() => null)) as { error?: string } | null)?.error
    setError(ERRORS[code ?? ''] ?? 'Không gửi được. Thử lại sau.')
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
        aria-label={`Report ${member.name}`}
        className="card-in max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border-2 border-white bg-[#f7fbff] p-5 shadow-[0_20px_50px_rgba(45,105,195,0.28)] sm:rounded-3xl"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="display min-w-0 truncate text-xl font-semibold">Report {member.name}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-arc-subtle hover:bg-[#dcebff] hover:text-arc-ink"
          >
            <X size={18} />
          </button>
        </div>

        {state === 'sent' ? (
          <p role="status" className="text-sm text-arc-ink">
            Đã gửi report. Cảm ơn bạn!
          </p>
        ) : (
          <form onSubmit={submit} className="grid gap-3.5" noValidate>
            <select
              aria-label="Lý do"
              className={inputClass}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value as ReportReason | '')
                setError('')
              }}
            >
              <option value="">Chọn lý do</option>
              {Object.entries(REPORT_REASONS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            {/* The select cuts long labels on narrow screens, so repeat the long one in full. */}
            {reason === 'not_vietnamese' ? <p className="-mt-2 text-xs text-arc-subtle">{REPORT_REASONS[reason]}</p> : null}
            {reason === 'more_projects' ? (
              <input
                aria-label="Website"
                className={inputClass}
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://"
                inputMode="url"
              />
            ) : null}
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
              {state === 'sending' ? 'Đang gửi…' : 'Gửi report'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
