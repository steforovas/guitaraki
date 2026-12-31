import { useEffect, useRef, useState } from 'react'

export function InlineRename({
  value,
  draftValue,
  label,
  disabled,
  className,
  inputClassName,
  onCommit,
}: {
  value: string
  draftValue: string
  label: string
  disabled?: boolean
  className: string
  inputClassName: string
  onCommit: (next: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(draftValue)
  const inputRef = useRef<HTMLInputElement>(null)
  const skipCommitRef = useRef(false)

  useEffect(() => {
    if (!editing) return
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [editing])

  function commit() {
    const next = draft.trim()
    setEditing(false)
    if (!next || next === value) return
    onCommit(next)
  }

  function cancel() {
    skipCommitRef.current = true
    setDraft(draftValue)
    setEditing(false)
  }

  if (!editing) {
    return (
      <button
        type="button"
        disabled={disabled}
        aria-label={label}
        onClick={() => {
          skipCommitRef.current = false
          setDraft(draftValue)
          setEditing(true)
        }}
        className={`${className} disabled:opacity-40`}
      >
        {value}
      </button>
    )
  }

  return (
    <input
      ref={inputRef}
      value={draft}
      aria-label={label}
      disabled={disabled}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        if (skipCommitRef.current) {
          skipCommitRef.current = false
          return
        }
        commit()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault()
          commit()
          return
        }
        if (event.key !== 'Escape') return
        event.preventDefault()
        cancel()
      }}
      className={inputClassName}
    />
  )
}
