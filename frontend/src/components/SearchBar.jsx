import { ArrowRight, FilmStrip, MagnifyingGlass } from '@phosphor-icons/react'
import { useEffect, useId, useRef, useState } from 'react'
import { searchMovies } from '../api/client.js'
import { useDebouncedValue } from '../hooks/useDebouncedValue.js'

/** Small poster next to a suggestion; a film icon when there's none (or it fails to load). */
function Thumb({ url }) {
  const [failed, setFailed] = useState(false)
  // Decorative: the title is read right next to it, so screen readers skip it (alt="").
  if (!url || failed) {
    return (
      <span className="search__thumb search__thumb--empty" aria-hidden="true">
        <FilmStrip weight="duotone" />
      </span>
    )
  }
  return (
    <img
      className="search__thumb"
      src={url}
      alt=""
      width="32"
      height="48"
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}

/**
 * Search box with autocomplete, following the WAI-ARIA "combobox" pattern:
 * ↑/↓ move through suggestions, Enter picks one, Escape closes the list.
 */
export function SearchBar({ value, onValueChange, onSearch, loading }) {
  const [suggestions, setSuggestions] = useState([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const debounced = useDebouncedValue(value, 200)
  const inputRef = useRef(null)
  const id = useId()
  const listId = `${id}-list`
  const optionId = (i) => `${id}-option-${i}`

  const tooShort = debounced.trim().length < 2

  useEffect(() => {
    if (tooShort) return
    const controller = new AbortController()
    searchMovies(debounced.trim(), { signal: controller.signal })
      .then((items) => {
        if (controller.signal.aborted) return
        setSuggestions(items)
        setActive(-1)
      })
      .catch(() => {}) // suggestions are a bonus; a failure here should stay silent
    return () => controller.abort()
  }, [debounced, tooShort])

  const showList = open && !tooShort && suggestions.length > 0

  // movieId is known only when a suggestion was picked; typed text sends the title alone.
  function submit(title, movieId) {
    const t = title.trim()
    if (!t) {
      inputRef.current?.focus()
      return
    }
    setOpen(false)
    onValueChange(t)
    onSearch(t, movieId)
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((i) => (suggestions.length ? (i + 1) % suggestions.length : -1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (suggestions.length ? (i <= 0 ? suggestions.length - 1 : i - 1) : -1))
    } else if (e.key === 'Escape') {
      setOpen(false)
      setActive(-1)
    }
  }

  return (
    <form
      className="search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        if (showList && active >= 0) submit(suggestions[active].title, suggestions[active].movie_id)
        else submit(value)
      }}
    >
      <label htmlFor={`${id}-input`} className="visually-hidden">
        Search for a movie
      </label>
      <MagnifyingGlass className="search__icon" weight="bold" aria-hidden="true" />
      <input
        ref={inputRef}
        id={`${id}-input`}
        className="search__input"
        type="text"
        placeholder="Search for a movie…"
        autoComplete="off"
        spellCheck="false"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
        value={value}
        onChange={(e) => {
          onValueChange(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      <button type="submit" className="button button--accent search__submit" disabled={loading}>
        Search
        <ArrowRight weight="bold" aria-hidden="true" />
      </button>

      <ul
        id={listId}
        role="listbox"
        aria-label="Movie suggestions"
        className="search__list"
        hidden={!showList}
        // Keep focus in the input when clicking an option (otherwise blur closes the list first).
        onMouseDown={(e) => e.preventDefault()}
      >
        {suggestions.map((m, i) => (
          <li
            key={m.movie_id}
            id={optionId(i)}
            role="option"
            aria-selected={i === active}
            className="search__option"
            onClick={() => submit(m.title, m.movie_id)}
            onMouseEnter={() => setActive(i)}
          >
            <Thumb url={m.poster_url} />
            <span className="search__option-title">{m.title}</span>
            {m.year && <span className="search__option-year">{m.year}</span>}
          </li>
        ))}
      </ul>
    </form>
  )
}
