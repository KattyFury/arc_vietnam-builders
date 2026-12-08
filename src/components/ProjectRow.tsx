import { useState } from 'react'
import type { Project } from '@/data/types'
import { safeHref } from '@/lib/favicon'

const button = 'min-h-[36px] rounded-xl border-2 border-[#c4dcff] bg-white px-3 text-xs font-medium'
const input = 'h-9 w-full rounded-lg border-2 border-[#c4dcff] bg-white px-2.5 text-sm'

/** One project on the board, with admin edit and remove. Changes apply to the live board. */
export default function ProjectRow({ project, onDone }: { project: Project; onDone: () => void }) {
  const [mode, setMode] = useState<'view' | 'edit' | 'confirm'>('view')
  const [name, setName] = useState(project.name)
  const [url, setUrl] = useState(project.url)
  const [error, setError] = useState('')

  const save = async (action: 'remove' | 'update') => {
    setError('')
    const res = await fetch('/api/admin/changes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ memberId: project.ownerId, url: project.url, action, name: name.trim(), newUrl: url.trim() }),
    }).catch(() => null)
    if (!res?.ok) return setError(action === 'remove' ? 'Không xoá được.' : 'Không lưu được. Kiểm tra tên và link.')
    setMode('view')
    onDone()
  }

  if (mode === 'edit') {
    return (
      <div className="grid gap-1.5 rounded-xl bg-[#eef6ff] p-2.5">
        <input className={input} value={name} onChange={(e) => setName(e.target.value)} aria-label="Tên dự án" />
        <input className={input} value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Website dự án" />
        {error ? <p className="text-xs text-[#c62f45]">{error}</p> : null}
        <div className="flex gap-2">
          <button type="button" className={`${button} border-arc-accent`} onClick={() => void save('update')}>
            Lưu
          </button>
          <button type="button" className={button} onClick={() => setMode('view')}>
            Huỷ
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2 rounded-xl bg-[#eef6ff] px-2.5 py-1.5">
      <a
        href={safeHref(project.url)}
        target="_blank"
        rel="noopener noreferrer"
        className="min-w-0 flex-1 truncate text-xs font-medium text-arc-accent"
      >
        {project.name} · {project.url}
      </a>
      {error ? <span className="text-xs text-[#c62f45]">{error}</span> : null}
      {mode === 'confirm' ? (
        <>
          <button type="button" className={`${button} border-[#c62f45] text-[#c62f45]`} onClick={() => void save('remove')}>
            Xoá khỏi bảng
          </button>
          <button type="button" className={button} onClick={() => setMode('view')}>
            Huỷ
          </button>
        </>
      ) : (
        <>
          <button type="button" className={button} onClick={() => setMode('edit')}>
            Sửa
          </button>
          <button type="button" className={button} onClick={() => setMode('confirm')}>
            Xoá
          </button>
        </>
      )}
    </div>
  )
}
