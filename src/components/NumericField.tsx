import { useRef, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatRawNumberWithCommas, formatWithCommas } from '@/lib/format'

export interface NumericFieldProps {
  id: string
  label: string
  value: number
  onCommit: (val: number) => void
  min?: number
  max?: number
  prefix?: string
  suffix?: string
  integerOnly?: boolean
  useCommas?: boolean
  disabled?: boolean
  helperText?: string
  headerAction?: React.ReactNode
  className?: string
}

export function NumericField({
  id,
  label,
  value,
  onCommit,
  min = 0,
  max,
  prefix,
  suffix,
  integerOnly = false,
  useCommas = false,
  disabled = false,
  helperText,
  headerAction,
  className = '',
}: NumericFieldProps) {
  const formatDisplay = (num: number) =>
    useCommas ? formatWithCommas(num) : String(num)

  const [draft, setDraft] = useState(() => formatDisplay(value))
  const [isFocused, setIsFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const displayValue = isFocused ? draft : formatDisplay(value)

  const clampValue = (num: number) => {
    let next = Math.max(min, num)
    if (max !== undefined) next = Math.min(max, next)
    if (integerOnly) next = Math.round(next)
    return next
  }

  const handleFocus = () => {
    setDraft(formatDisplay(value))
    setIsFocused(true)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    const cursorPos = e.target.selectionStart ?? raw.length

    let nextDraft = raw
    if (useCommas) {
      const sanitizedRaw = integerOnly ? raw.replace(/\./g, '') : raw
      const nonCommaBeforeCursor = sanitizedRaw
        .slice(0, cursorPos)
        .replace(/,/g, '').length
      nextDraft = formatRawNumberWithCommas(sanitizedRaw)

      requestAnimationFrame(() => {
        const el = inputRef.current
        if (!el) return
        let seen = 0
        let pos = 0
        while (pos < nextDraft.length && seen < nonCommaBeforeCursor) {
          if (nextDraft[pos] !== ',') seen++
          pos++
        }
        el.setSelectionRange(pos, pos)
      })
    } else if (integerOnly) {
      nextDraft = raw.replace(/\D/g, '')
    } else {
      const cleaned = raw.replace(/[^\d.]/g, '')
      const dotIdx = cleaned.indexOf('.')
      nextDraft =
        dotIdx === -1
          ? cleaned
          : `${cleaned.slice(0, dotIdx + 1)}${cleaned.slice(dotIdx + 1).replace(/\./g, '')}`
    }

    setDraft(nextDraft)
    const stripped = nextDraft.replace(/,/g, '').trim()
    if (stripped === '') return
    const parsed = Number(stripped)
    if (Number.isFinite(parsed) && parsed >= min) {
      onCommit(clampValue(parsed))
    }
  }

  const handleBlur = () => {
    setIsFocused(false)
    const stripped = draft.replace(/,/g, '').trim()
    const parsed = Number(stripped)
    if (!Number.isFinite(parsed) || stripped === '') return
    onCommit(clampValue(parsed))
  }

  return (
    <div className={`min-w-0 space-y-1 ${className}`}>
      <div className="flex min-h-6 items-center justify-between gap-1.5">
        <Label
          htmlFor={id}
          className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase"
        >
          {label}
        </Label>
        {headerAction}
      </div>
      <div className="relative flex items-center">
        {prefix && (
          <span className="pointer-events-none absolute left-3 text-sm font-medium text-muted-foreground sm:left-2.5 sm:text-xs">
            {prefix}
          </span>
        )}
        <Input
          ref={inputRef}
          id={id}
          name={id}
          type="text"
          disabled={disabled}
          autoComplete="off"
          enterKeyHint="done"
          inputMode={integerOnly ? 'numeric' : 'decimal'}
          value={displayValue}
          onFocus={handleFocus}
          onChange={handleChange}
          onBlur={handleBlur}
          className={`h-11 text-base font-medium tabular-nums sm:h-9 sm:text-sm ${prefix ? 'pl-7 sm:pl-6' : ''} ${suffix ? 'pr-8 sm:pr-7' : ''}`}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3 text-sm font-medium text-muted-foreground sm:right-2.5 sm:text-xs">
            {suffix}
          </span>
        )}
      </div>
      {helperText && (
        <p className="text-[11px] text-muted-foreground tabular-nums">
          {helperText}
        </p>
      )}
    </div>
  )
}
