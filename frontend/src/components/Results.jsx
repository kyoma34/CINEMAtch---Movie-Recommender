import { ArrowClockwise, FilmStrip, WarningCircle } from '@phosphor-icons/react'
import { forwardRef } from 'react'
import { MovieCard, MovieCardSkeleton } from './MovieCard.jsx'

export const Results = forwardRef(function Results(
  { status, query, data, error, suggestions, feedback, onOpen, onFeedback, onSearch, onRetry },
  ref,
) {
  const sourceTitle = data?.movie.title ?? query

  return (
    <section ref={ref} className="results" aria-labelledby="results-title" aria-busy={status === 'loading'} tabIndex={-1}>
      <div className="container">
        <p className="eyebrow">Your watchlist starts here</p>
        <div className="results__head">
          <h2 id="results-title" className="results__title">
            {status === 'error' ? (
              'No match this time'
            ) : (
              <>
                Because you liked <span className="results__source">{sourceTitle}</span>
              </>
            )}
          </h2>
          {status === 'success' && (
            <span className="picks-badge">
              <FilmStrip weight="bold" aria-hidden="true" />
              {data.results.length} picks
            </span>
          )}
        </div>

        {status === 'loading' && (
          <div className="grid">
            <span className="visually-hidden" role="status">
              Finding movies like {query}…
            </span>
            {Array.from({ length: 5 }, (_, i) => (
              <MovieCardSkeleton key={i} />
            ))}
          </div>
        )}

        {status === 'success' && (
          <ul className="grid" aria-label={`Five movies like ${sourceTitle}`}>
            {data.results.map((movie, i) => (
              <li key={movie.movie_id}>
                <MovieCard
                  movie={movie}
                  rank={i + 1}
                  feedback={feedback[movie.movie_id] ?? 0}
                  onOpen={onOpen}
                  onFeedback={onFeedback}
                />
              </li>
            ))}
          </ul>
        )}

        {status === 'error' && (
          <div className="notice" role="alert">
            <WarningCircle className="notice__icon" weight="duotone" aria-hidden="true" />
            <div>
              <p className="notice__message">{error.message}</p>
              {suggestions.length > 0 ? (
                <div className="notice__suggestions">
                  <span>Did you mean:</span>
                  {suggestions.map((m) => (
                    <button key={m.movie_id} type="button" className="chip" onClick={() => onSearch(m.title, m.movie_id)}>
                      {m.title}
                    </button>
                  ))}
                </div>
              ) : (
                error.status !== 404 && (
                  <button type="button" className="button button--outline" onClick={onRetry}>
                    <ArrowClockwise weight="bold" aria-hidden="true" />
                    Try again
                  </button>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
})
