// One dropdown for the whole site, so every list looks the same.
//   <Select value={v} onChange={setV} options={['A', 'B']} placeholder="Choose one" />
//   options can also be [{ value: 'PUBLISHED', label: 'Published' }]
//   creatable  → the admin can also type a value that is not in the list (category, audience)
//   name / required → works inside a normal <form> (FormData and the browser's "required" check)
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import Icon from './Icons.jsx'

const norm = (o) => (typeof o === 'object' && o !== null ? { value: String(o.value), label: o.label ?? String(o.value), hint: o.hint } : { value: String(o), label: String(o) })

export default function Select({
  value = '', onChange, options = [], placeholder = 'Choose…', creatable = false, name, required = false,
  size, invalid = false, disabled = false, id, 'aria-label': ariaLabel, className = '',
}) {
  const opts = useMemo(() => options.map(norm), [options])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [typed, setTyped] = useState(null) // text while typing in a creatable box
  const [up, setUp] = useState(false)
  const box = useRef(null)
  const list = useRef(null)
  const input = useRef(null)
  const listId = useId()
  const v = String(value ?? '')
  const current = opts.find((o) => o.value === v)
  const query = typed ?? ''
  const shown = creatable && typed ? opts.filter((o) => o.label.toLowerCase().includes(query.toLowerCase())) : opts

  // Close when clicking outside
  useEffect(() => {
    if (!open) return
    const off = (e) => { if (!box.current?.contains(e.target)) close() }
    document.addEventListener('mousedown', off)
    return () => document.removeEventListener('mousedown', off)
  }, [open, typed])

  // Keep the highlighted option in view
  useEffect(() => { list.current?.querySelector('.is-active')?.scrollIntoView({ block: 'nearest' }) }, [active, open])

  const openList = () => {
    if (disabled) return
    const r = box.current.getBoundingClientRect()
    setUp(window.innerHeight - r.bottom < 280 && r.top > 300)
    setActive(Math.max(0, shown.findIndex((o) => o.value === v)))
    setOpen(true)
  }
  const close = () => {
    if (creatable && typed !== null && typed.trim() !== v) onChange?.(typed.trim())
    setTyped(null); setOpen(false)
  }
  const pick = (o) => { onChange?.(o.value); setTyped(null); setOpen(false); (creatable ? input : box).current?.focus?.() }

  const onKey = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) return openList()
      const n = shown.length
      if (n) setActive((a) => (e.key === 'ArrowDown' ? (a + 1) % n : (a - 1 + n) % n))
    } else if (e.key === 'Enter') {
      if (!open) { if (!creatable) { e.preventDefault(); openList() } return }
      e.preventDefault()
      if (shown[active]) pick(shown[active]); else close()
    } else if (e.key === 'Escape') {
      if (open) { e.preventDefault(); e.stopPropagation(); setTyped(null); setOpen(false) }
    } else if (e.key === 'Tab') {
      if (open) close()
    } else if (!creatable && e.key.length === 1) {
      // type a letter to jump to the first option starting with it
      const i = shown.findIndex((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase()))
      if (i >= 0) { if (open) setActive(i); else pick(shown[i]) }
    } else if (!creatable && (e.key === ' ')) {
      e.preventDefault(); open ? close() : openList()
    }
  }

  const label = current?.label || (creatable && v) || ''
  return (
    <div ref={box} className={`select${size === 'sm' ? ' select--sm' : ''}${open ? ' is-open' : ''}${invalid ? ' is-invalid' : ''}${disabled ? ' is-disabled' : ''} ${className}`}
      tabIndex={creatable ? undefined : (disabled ? -1 : 0)} role={creatable ? undefined : 'combobox'} id={creatable ? undefined : id}
      aria-label={creatable ? undefined : ariaLabel} aria-expanded={creatable ? undefined : open} aria-controls={listId} aria-haspopup="listbox"
      aria-invalid={invalid || undefined}
      onKeyDown={creatable ? undefined : onKey} onClick={creatable ? undefined : () => (open ? close() : openList())}>
      {creatable ? (
        <input ref={input} id={id} className="select__input" value={typed ?? v} placeholder={placeholder} aria-label={ariaLabel}
          role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list" disabled={disabled}
          onChange={(e) => { setTyped(e.target.value); if (!open) openList(); setActive(0) }}
          onFocus={openList} onKeyDown={onKey} />
      ) : (
        <span className={`select__value${label ? '' : ' is-placeholder'}`}>{label || placeholder}</span>
      )}
      <span className="select__chev" aria-hidden="true"
        onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); open ? close() : (openList(), input.current?.focus()) }}>
        <Icon name="chevron" size={16} />
      </span>
      {name !== undefined && <input className="select__native" tabIndex={-1} aria-hidden="true" aria-label={ariaLabel} name={name} required={required} value={v} onChange={() => {}} />}
      {open && (
        <ul ref={list} id={listId} role="listbox" className={`select__list${up ? ' select__list--up' : ''}`} onMouseDown={(e) => e.preventDefault()}>
          {shown.map((o, i) => (
            <li key={o.value} role="option" aria-selected={o.value === v} className={`${i === active ? 'is-active' : ''}${o.value === v ? ' is-selected' : ''}`}
              onMouseEnter={() => setActive(i)} onClick={(e) => { e.stopPropagation(); pick(o) }}>
              <span>{o.label}{o.hint && <small>{o.hint}</small>}</span>
              {o.value === v && <Icon name="check" size={15} strokeWidth={2.6} />}
            </li>
          ))}
          {creatable && typed && !opts.some((o) => o.label.toLowerCase() === typed.trim().toLowerCase()) && (
            <li role="option" aria-selected="false" className={`select__new${active >= shown.length ? ' is-active' : ''}`} onClick={(e) => { e.stopPropagation(); onChange?.(typed.trim()); setTyped(null); setOpen(false) }}>
              <span><Icon name="plus" size={13} /> Use “{typed.trim()}”</span>
            </li>
          )}
          {!shown.length && !(creatable && typed) && <li className="select__none">No options</li>}
        </ul>
      )}
    </div>
  )
}
