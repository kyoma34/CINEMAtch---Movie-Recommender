import { useEffect, useState } from 'react'

/** Returns `value` only after it stopped changing for `delay` ms (avoids one request per keystroke). */
export function useDebouncedValue(value, delay = 200) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return debounced
}
