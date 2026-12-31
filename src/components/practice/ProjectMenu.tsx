import { useEffect, useRef, useState } from 'react'
import { MoreIcon } from '../icons'

export function ProjectMenu({
  label,
  exportLabel,
  deleteLabel,
  disabled,
  exportDisabled,
  onExport,
  onDelete,
}: {
  label: string
  exportLabel?: string
  deleteLabel: string
  disabled?: boolean
  exportDisabled?: boolean
  onExport?: () => void
  onDelete?: () => void
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    function onPointer(event: PointerEvent) {
      if (rootRef.current?.contains(event.target as Node)) return
      setOpen(false)
    }

    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
    }

    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className={`relative ${open ? 'z-20' : ''}`}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((value) => !value)}
        className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-sand text-ink transition-colors hover:border-ink/30 disabled:opacity-40"
      >
        <MoreIcon />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute top-full right-0 z-20 mt-1 min-w-32 rounded-md border border-line bg-paper py-1 shadow-sm"
        >
          {onExport && exportLabel && (
            <button
              type="button"
              role="menuitem"
              disabled={exportDisabled}
              onClick={() => {
                if (exportDisabled) return
                setOpen(false)
                onExport()
              }}
              className="block w-full px-3 py-1.5 text-left text-sm text-ink hover:bg-sand disabled:opacity-40"
            >
              {exportLabel}
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onDelete()
              }}
              className="block w-full px-3 py-1.5 text-left text-sm text-ink hover:bg-sand"
            >
              {deleteLabel}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export function DeleteProjectDialog({
  title,
  body,
  cancelLabel,
  deleteLabel,
  deleting,
  error,
  onCancel,
  onDelete,
}: {
  title: string
  body: string
  cancelLabel: string
  deleteLabel: string
  deleting?: boolean
  error?: string | null
  onCancel: () => void
  onDelete: () => void
}) {
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    cancelRef.current?.focus()
  }, [])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      if (deleting) return
      onCancel()
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [deleting, onCancel])

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/25 px-5">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        className="absolute inset-0 cursor-default"
        onClick={() => {
          if (deleting) return
          onCancel()
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-project-title"
        aria-describedby="delete-project-body"
        className="relative w-full max-w-sm rounded-lg border border-line/70 bg-paper p-5 shadow-sm"
      >
        <h2 id="delete-project-title" className="font-display text-xl leading-tight font-semibold text-ink">
          {title}
        </h2>
        <p id="delete-project-body" className="mt-2 text-sm leading-relaxed text-ink/65">
          {body}
        </p>
        {error && (
          <p className="mt-3 text-sm text-clay" role="alert">
            {error}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="rounded-full bg-ink px-4 py-2 text-sm text-paper transition-colors hover:bg-clay disabled:opacity-40"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onDelete}
            className="rounded-full border border-line bg-sand px-4 py-2 text-sm text-ink transition-colors hover:border-ink/30 disabled:opacity-40"
          >
            {deleteLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
