import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Check, Copy, X } from 'lucide-react'
import { toast } from 'sonner'
import type { Member } from '@/data/types'
import type { Roster } from '@/data/useRoster'
import { domainOf, projectNameFromUrl, safeHref } from '@/lib/favicon'
import { parseProfile } from '@/lib/profile'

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

function validateProject(name: string, url: string, errors: Errors, prefix: string): void {
  if (!url.trim()) errors[`${prefix}Url`] = 'Enter the project website.'
  else if (!safeHref(url) || !domainOf(url).includes('.')) errors[`${prefix}Url`] = 'Enter a valid website address.'
  if (!name.trim() && !projectNameFromUrl(url)) errors[`${prefix}Name`] = 'Enter a project name.'
}

const siteKey = (u: string) => (safeHref(u) ?? u).replace(/\/$/, '').toLowerCase()
const handleOf = (x?: string) => x?.split('/').pop()?.toLowerCase()
const slugOf = (arcHouse?: string) => /\/users\/([^/?#]+)/.exec(arcHouse ?? '')?.[1]?.toLowerCase()

function ProfileForm({ roster, onDone }: { roster: Roster; onDone: () => void }) {
  const [link, setLink] = useState('')
  const [text, setText] = useState('')
  const [captured, setCaptured] = useState<string[]>([])
  const [nameEdit, setNameEdit] = useState<string | null>(null)
  const [extra, setExtra] = useState<string[]>([])
  const [off, setOff] = useState<string[]>([])
  const [manual, setManual] = useState('')
  const [error, setError] = useState('')

  const parsed = useMemo(
    () => parseProfile([link, text, ...captured].join('\n')),
    [link, text, captured],
  )
  const name = (nameEdit ?? parsed.name ?? '').trim()
  const hasInput = Boolean(link.trim() || text.trim())

  /** Copying a web page puts link targets in the clipboard's HTML; plain text drops them. */
  const onPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const html = e.clipboardData.getData('text/html')
    if (!html) return
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const hrefs = [...doc.querySelectorAll('a[href]')]
      .map((a) => a.getAttribute('href') ?? '')
      .filter((h) => /^https?:\/\//i.test(h))
    if (hrefs.length > 0) setCaptured((prev) => [...new Set([...prev, ...hrefs])])
  }
  const sites = useMemo(() => {
    const seen = new Set<string>()
    return [...parsed.websites, ...extra].filter((u) => {
      const k = siteKey(u)
      if (seen.has(k)) return false
      seen.add(k)
      return true
    })
  }, [parsed.websites, extra])
  const chosen = sites.filter((u) => !off.includes(siteKey(u)))

  const existing = useMemo(
    () =>
      roster.everyone.find(
        (m) =>
          (parsed.arcSlug !== undefined && slugOf(m.arcHouse) === parsed.arcSlug.toLowerCase()) ||
          (parsed.x !== undefined && handleOf(m.x) === handleOf(parsed.x)),
      ),
    [roster.everyone, parsed.arcSlug, parsed.x],
  )

  const addManual = () => {
    const href = safeHref(manual)
    if (!href || !domainOf(href).includes('.')) {
      setError('Enter a valid website address.')
      return
    }
    setError('')
    setExtra((prev) => [...prev, href])
    setOff((prev) => prev.filter((k) => k !== siteKey(href)))
    setManual('')
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name) {
      setError('Paste the profile text or add the profile link, then check the name.')
      return
    }
    if (chosen.length === 0) {
      setError('Add at least one project website.')
      return
    }
    if (existing) {
      const fresh = chosen.filter((u) => !existing.projects.some((p) => siteKey(p.url) === siteKey(u)))
      if (fresh.length === 0) {
        setError(`${existing.name} already has these projects.`)
        return
      }
      for (const url of fresh) roster.addProject(existing.id, { name: projectNameFromUrl(url), url })
      toast.success(`Added ${fresh.length} ${fresh.length === 1 ? 'project' : 'projects'} to ${existing.name}`)
    } else {
      roster.addPerson({
        name,
        x: parsed.x,
        arcHouse: parsed.arcHouse,
        projects: chosen.map((url) => ({ name: projectNameFromUrl(url), url })),
      })
      toast.success(`Added ${name}`)
    }
    onDone()
  }

  return (
    <form onSubmit={submit} className="grid gap-3.5" noValidate>
      <Field
        label="Profile text"
        hint="Open the Arc House profile, select everything (Ctrl+A or Cmd+A), copy, and paste here. Links on the page are captured too."
      >
        <textarea
          className={`${inputClass} h-28 resize-none py-2.5 leading-snug`}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            if (!e.target.value.trim()) setCaptured([])
            setError('')
          }}
          onPaste={onPaste}
          placeholder="Paste the copied profile page"
          autoFocus
        />
      </Field>
      {captured.length > 0 ? (
        <p className="-mt-2 text-xs text-arc-subtle">
          {captured.length} {captured.length === 1 ? 'link' : 'links'} captured from the page.
        </p>
      ) : null}

      <Field
        label="Profile link"
        hint="Optional. Saved on the profile and used to read the name. A link alone cannot be read, so the text above is what finds the X account and websites."
      >
        <input
          className={inputClass}
          value={link}
          onChange={(e) => {
            setLink(e.target.value)
            setError('')
          }}
          placeholder="https://community.arc.io/home/users/..."
        />
      </Field>

      {hasInput ? (
        <div className="rounded-2xl bg-[#eef6ff] p-3.5">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-arc-ink/85">Name found</span>
            <input
              className={inputClass}
              value={nameEdit ?? parsed.name ?? ''}
              onChange={(e) => setNameEdit(e.target.value)}
              placeholder="Type the name if it was not found"
            />
          </label>
          <p className="mt-2 truncate text-xs text-arc-subtle">
            {parsed.x ? `X: @${handleOf(parsed.x)}` : 'No X account found, initials will be used'}
          </p>
          {existing ? (
            <p className="mt-2 text-xs text-arc-accent">Already on the board. New websites are added to them.</p>
          ) : null}
        </div>
      ) : null}

      {sites.length > 0 ? (
        <fieldset className="grid gap-1.5">
          <legend className="mb-1.5 text-xs font-medium text-arc-ink/85">Project websites</legend>
          {sites.map((u) => {
            const k = siteKey(u)
            return (
              <label
                key={k}
                className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl bg-[#eef6ff] px-3 py-2"
              >
                <input
                  type="checkbox"
                  checked={!off.includes(k)}
                  onChange={(e) => setOff((prev) => (e.target.checked ? prev.filter((x) => x !== k) : [...prev, k]))}
                  className="h-4 w-4 accent-[#1e6df7]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium">{projectNameFromUrl(u)}</span>
                  <span className="block truncate text-[11px] text-arc-subtle">{domainOf(u)}</span>
                </span>
              </label>
            )
          })}
        </fieldset>
      ) : null}

      <Field
        label={sites.length > 0 ? 'Add another website' : 'Project website'}
        hint={sites.length === 0 && hasInput ? 'No website found. Add it here.' : undefined}
      >
        <div className="flex gap-2">
          <input
            className={inputClass}
            value={manual}
            onChange={(e) => {
              setManual(e.target.value)
              setError('')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addManual()
              }
            }}
            placeholder="https://"
          />
          <button
            type="button"
            onClick={addManual}
            className="min-h-[44px] shrink-0 rounded-xl border-2 border-[#c4dcff] bg-white px-4 text-sm font-medium hover:bg-[#dcebff]"
          >
            Add
          </button>
        </div>
      </Field>

      {error ? (
        <p role="alert" className="text-xs text-[#c62f45]">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        className="mt-1 h-12 rounded-full puff border-2 border-arc-accent bg-arc-surface text-sm font-extrabold text-arc-ink transition-colors hover:bg-[#c9defc]"
      >
        {existing ? `Add to ${existing.name}` : 'Add person'}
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

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const next: Errors = {}
    const member = roster.everyone.find((m) => m.id === memberId)
    if (!member) next.member = 'Choose a person.'
    validateProject(pName, pUrl, next, 'p')
    if (logo.trim() && !safeHref(logo)) next.logo = 'Enter a valid image link.'
    if (member && !next.pUrl) {
      const norm = (u: string) => (safeHref(u) ?? '').replace(/\/$/, '').toLowerCase()
      const dup = member.projects.some((p) => norm(p.url) === norm(pUrl))
      if (dup) next.pUrl = `${member.name} already has this project.`
    }
    setErrors(next)
    if (!member || Object.keys(next).length > 0) return

    roster.addProject(member.id, {
      name: pName.trim() || projectNameFromUrl(pUrl),
      url: pUrl.trim(),
      logo: logo.trim() ? safeHref(logo) : undefined,
    })
    toast.success(`Added a project to ${member.name}`)
    onDone()
  }

  return (
    <form onSubmit={submit} className="grid gap-3.5" noValidate>
      <Field label="Person" error={errors.member}>
        <select
          className={`${inputClass} appearance-none`}
          value={memberId}
          onChange={(e) => setMemberId(e.target.value)}
          autoFocus
        >
          <option value="" className="bg-white">
            Choose a person
          </option>
          {sorted.map((m) => (
            <option key={m.id} value={m.id} className="bg-white">
              {m.name}
              {m.projects.length > 0 ? ` (${m.projects.length})` : ' (no project yet)'}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Website" error={errors.pUrl}>
        <input className={inputClass} value={pUrl} onChange={(e) => setPUrl(e.target.value)} placeholder="https://" />
      </Field>
      <Field label="Project name" hint="Left blank, it is taken from the website." error={errors.pName}>
        <input
          className={inputClass}
          value={pName}
          onChange={(e) => setPName(e.target.value)}
          placeholder={projectNameFromUrl(pUrl) || 'Project name'}
        />
      </Field>
      <Field label="Logo link (optional)" hint="Left blank, the site favicon is used." error={errors.logo}>
        <input className={inputClass} value={logo} onChange={(e) => setLogo(e.target.value)} placeholder="https://" />
      </Field>
      <button
        type="submit"
        className="mt-1 h-12 rounded-full puff border-2 border-arc-accent bg-arc-surface text-sm font-extrabold text-arc-ink transition-colors hover:bg-[#c9defc]"
      >
        Add project
      </button>
    </form>
  )
}

export default function AddDialog({ roster, onClose }: Props) {
  const [tab, setTab] = useState<Tab>('person')
  const [copied, setCopied] = useState(false)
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

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(roster.exportJson())
      setCopied(true)
      toast.success('Copied members.json')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Copy failed. Allow clipboard access and try again.')
    }
  }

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
        aria-label="Add to the board"
        className="card-in max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border-2 border-white bg-[#f7fbff] p-5 shadow-[0_20px_50px_rgba(45,105,195,0.28)] sm:rounded-3xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="display text-xl font-semibold">Add to the board</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 items-center justify-center rounded-full text-arc-subtle hover:bg-[#dcebff] hover:text-arc-ink"
          >
            <X size={18} />
          </button>
        </div>

        <div role="tablist" className="mb-4 grid grid-cols-2 rounded-full soft border-2 border-white bg-white/80 p-1">
          {(
            [
              ['person', 'By profile'],
              ['project', 'Project for a person'],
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
          <ProfileForm roster={roster} onDone={onClose} />
        ) : (
          <ProjectForm roster={roster} onDone={onClose} />
        )}

        <div className="mt-5 border-t border-[#d5e6ff] pt-4">
          <p className="text-pretty text-xs leading-relaxed text-arc-subtle">
            Additions are saved in this browser only. To publish them for everyone, copy the updated file and paste it
            over <span className="text-arc-ink/80">src/data/members.json</span>.
            {roster.localCount > 0 ? ` You have ${roster.localCount} local ${roster.localCount === 1 ? 'addition' : 'additions'}.` : ''}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void copyJson()}
              disabled={roster.localCount === 0}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-[#c4dcff] bg-white px-4 text-sm font-medium text-arc-ink hover:bg-[#dcebff] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              Copy members.json
            </button>
            {roster.localCount > 0 ? (
              <button
                type="button"
                onClick={() => {
                  roster.clearLocal()
                  toast.success('Cleared local additions')
                }}
                className="min-h-[44px] rounded-full px-4 text-sm font-medium text-arc-subtle hover:text-arc-ink"
              >
                Clear local additions
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
