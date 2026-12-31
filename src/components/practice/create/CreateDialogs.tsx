import { useEffect, useRef, useState } from 'react'
import { track } from '@vercel/analytics'

export function ProjectLimitDialog({
  title,
  body,
  closeLabel,
  upgradeLabel,
  noPlansLabel,
  onClose,
}: {
  title: string
  body: string
  closeLabel: string
  upgradeLabel: string
  noPlansLabel: string
  onClose: () => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const [noPlans, setNoPlans] = useState(false)

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onClose()
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/25 px-5">
      <button type="button" tabIndex={-1} aria-hidden="true" className="absolute inset-0 cursor-default" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-limit-title"
        aria-describedby="project-limit-body"
        className="relative w-full max-w-sm rounded-lg border border-line/70 bg-paper p-5 shadow-sm"
      >
        <h2 id="project-limit-title" className="font-display text-xl leading-tight font-semibold text-ink">
          {title}
        </h2>
        <p id="project-limit-body" className="mt-2 text-sm leading-relaxed text-ink/65">
          {body}
        </p>
        {noPlans && (
          <p className="mt-3 text-sm leading-relaxed text-ink" role="status">
            {noPlansLabel}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              track('upgrade')
              setNoPlans(true)
            }}
            className="rounded-full border border-line bg-sand px-4 py-2 text-sm text-ink transition-colors hover:border-ink/30"
          >
            {upgradeLabel}
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-full bg-ink px-4 py-2 text-sm text-paper transition-colors hover:bg-clay"
          >
            {closeLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export function SaveTitleDialog({
  title,
  value,
  placeholder,
  cancelLabel,
  saveLabel,
  onChange,
  onCancel,
  onSave,
}: {
  title: string
  value: string
  placeholder: string
  cancelLabel: string
  saveLabel: string
  onChange: (value: string) => void
  onCancel: () => void
  onSave: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onCancel()
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/25 px-5">
      <button type="button" tabIndex={-1} aria-hidden="true" className="absolute inset-0 cursor-default" onClick={onCancel} />
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-title"
        className="relative w-full max-w-sm rounded-lg border border-line/70 bg-paper p-5 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault()
          onSave()
        }}
      >
        <h2 id="save-title" className="font-display text-xl leading-tight font-semibold text-ink">
          {title}
        </h2>
        <input
          ref={inputRef}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className="mt-4 w-full rounded-md border border-line bg-sand/60 px-3 py-2.5 text-ink outline-none transition-colors focus:border-ink/30"
        />
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full px-3 py-1.5 text-sm text-ink/60 transition-colors hover:text-ink"
          >
            {cancelLabel}
          </button>
          <button type="submit" className="rounded-full bg-ink px-3 py-1.5 text-sm text-paper transition-colors hover:bg-clay">
            {saveLabel}
          </button>
        </div>
      </form>
    </div>
  )
}

export function LeaveWarning({
  title,
  body,
  stayLabel,
  leaveLabel,
  onStay,
  onLeave,
}: {
  title: string
  body: string
  stayLabel: string
  leaveLabel: string
  onStay: () => void
  onLeave: () => void
}) {
  const stayRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    stayRef.current?.focus()
  }, [])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onStay()
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onStay])

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/25 px-5">
      <button type="button" tabIndex={-1} aria-hidden="true" className="absolute inset-0 cursor-default" onClick={onStay} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="leave-title"
        aria-describedby="leave-body"
        className="relative w-full max-w-sm rounded-lg border border-line/70 bg-paper p-5 shadow-sm"
      >
        <h2 id="leave-title" className="font-display text-xl leading-tight font-semibold text-ink">
          {title}
        </h2>
        <p id="leave-body" className="mt-2 text-sm leading-relaxed text-ink/65">
          {body}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            ref={stayRef}
            type="button"
            onClick={onStay}
            className="rounded-full bg-ink px-4 py-2 text-sm text-paper transition-colors hover:bg-clay"
          >
            {stayLabel}
          </button>
          <button
            type="button"
            onClick={onLeave}
            className="rounded-full border border-line bg-sand px-4 py-2 text-sm text-ink transition-colors hover:border-ink/30"
          >
            {leaveLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export function BlockingSave({ label }: { label: string }) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-ink/25 px-5"
      role="alertdialog"
      aria-modal="true"
      aria-busy="true"
      aria-live="polite"
      aria-labelledby="save-loading-title"
    >
      <div className="flex items-center gap-3 rounded-lg border border-line/70 bg-paper px-5 py-4 shadow-sm">
        <span className="size-4 shrink-0 animate-spin rounded-full border-2 border-line border-t-ink" aria-hidden="true" />
        <p id="save-loading-title" className="text-sm text-ink">
          {label}
        </p>
      </div>
    </div>
  )
}
