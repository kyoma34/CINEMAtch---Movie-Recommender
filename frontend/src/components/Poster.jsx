import { FilmStrip } from '@phosphor-icons/react'
import { useState } from 'react'

/** The movie poster, or a styled placeholder when there's no poster (or it fails to load). */
export function Poster({ movie, eager = false }) {
  const [failed, setFailed] = useState(false)

  if (!movie.poster_url || failed) {
    return (
      // aria-hidden: the title is already read right next to it, so screen readers skip this copy.
      <div className="poster poster--placeholder" aria-hidden="true">
        <FilmStrip weight="duotone" aria-hidden="true" />
        <span>{movie.title}</span>
      </div>
    )
  }
  return (
    <img
      className="poster"
      src={movie.poster_url}
      alt={`Poster for ${movie.title}`}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      width="500"
      height="750"
      onError={() => setFailed(true)}
    />
  )
}
