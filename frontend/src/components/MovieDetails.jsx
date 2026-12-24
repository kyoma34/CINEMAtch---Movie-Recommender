import { ArrowSquareOut, MagnifyingGlass, Star, X } from '@phosphor-icons/react'
import { useEffect, useRef } from 'react'
import { Poster } from './Poster.jsx'

/**
 * Details panel built on the native <dialog> element: it traps keyboard focus,
 * closes with Escape and returns focus to the card that opened it, for free.
 */
export function MovieDetails({ movie, onClose, onFindSimilar }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (movie && !dialog.open) dialog.showModal()
    if (!movie && dialog.open) dialog.close()
  }, [movie])

  return (
    <dialog
      ref={dialogRef}
      className="details"
      aria-labelledby="details-title"
      onClose={onClose}
      // A click on the dark backdrop (outside the panel) closes it.
      onClick={(e) => e.target === dialogRef.current && onClose()}
    >
      {movie && (
        <div className="details__panel">
          <button type="button" className="icon-button details__close" onClick={onClose} aria-label="Close details">
            <X weight="bold" aria-hidden="true" />
          </button>

          <div className="details__poster">
            <Poster movie={movie} eager />
          </div>

          <div className="details__body">
            <h2 id="details-title" className="details__title">
              {movie.title}
            </h2>
            <p className="details__meta">
              {movie.year && <span>{movie.year}</span>}
              {movie.rating > 0 && (
                <span className="details__rating">
                  <Star weight="fill" aria-hidden="true" />
                  {movie.rating.toFixed(1)}
                  <span className="visually-hidden"> out of 10</span>
                </span>
              )}
              {typeof movie.score === 'number' && <span>{Math.round(movie.score * 100)}% match</span>}
            </p>

            {movie.genres?.length > 0 && (
              <ul className="details__genres" aria-label="Genres">
                {movie.genres.map((g) => (
                  <li key={g} className="tag">
                    {g}
                  </li>
                ))}
              </ul>
            )}

            <p className="details__overview">{movie.overview || 'No summary available.'}</p>

            <div className="details__actions">
              <button type="button" className="button button--accent" onClick={() => onFindSimilar(movie.title, movie.movie_id)}>
                <MagnifyingGlass weight="bold" aria-hidden="true" />
                Find movies like this
              </button>
              <a
                className="button button--outline"
                href={`https://www.themoviedb.org/movie/${movie.movie_id}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                View on TMDB
                <ArrowSquareOut weight="bold" aria-hidden="true" />
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </dialog>
  )
}
