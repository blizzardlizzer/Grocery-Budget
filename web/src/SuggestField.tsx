import { createContext, type KeyboardEvent, useContext, useId, useState } from 'react'
import { nameKey } from './prices'

/** Names already in use, offered while typing so the same thing is spelled the same way. */
export const Suggestions = createContext<{ products: string[]; stores: string[] }>({
  products: [],
  stores: [],
})

/**
 * A required text field with suggestions listed directly under it. Used instead of <datalist>,
 * whose popup the browser positions itself and can put far from the field.
 */
export function SuggestField({
  label,
  from,
  value,
  onChange,
  className = '',
}: {
  label: string
  from: 'products' | 'stores'
  value: string
  onChange: (value: string) => void
  className?: string
}) {
  const names = useContext(Suggestions)[from]
  const id = useId()
  const listId = `${id}-list`
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)

  const typed = nameKey(value)
  // A complete name shows every option again, so it is easy to switch to another one.
  const complete = names.some((name) => nameKey(name) === typed)
  const matches = complete ? names : names.filter((name) => nameKey(name).includes(typed))
  const shown = open && matches.length > 0

  function choose(name: string) {
    onChange(name)
    setOpen(false)
    setActive(-1)
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((i) => {
        if (matches.length === 0) return -1
        if (i < 0) return step > 0 ? 0 : matches.length - 1
        return (i + step + matches.length) % matches.length
      })
    } else if (event.key === 'Enter' && shown && matches[active]) {
      event.preventDefault()
      choose(matches[active])
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        required
        role="combobox"
        aria-expanded={shown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={shown && matches[active] ? `${id}-${active}` : undefined}
        autoComplete="off"
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
          setOpen(true)
          setActive(-1)
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      <ul id={listId} role="listbox" aria-label={label} className="suggestions" hidden={!shown}>
        {matches.map((name, i) => (
          <li
            key={name}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === active}
            // Keeps focus in the field, so the list is still there when the click lands.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => choose(name)}
          >
            {name}
          </li>
        ))}
      </ul>
    </div>
  )
}
