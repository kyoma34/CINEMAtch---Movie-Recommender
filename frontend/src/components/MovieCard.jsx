import { ArrowRight, ThumbsDown, ThumbsUp } from '@phosphor-icons/react'
import { formatMeta } from '../utils/format.js'
import { Poster } from './Poster.jsx'

export function MovieCard({ movie, rank, feedback, onOpen, onFeedback }) {
  const rankLabel = String(rank).padStart(2, '0')
  return (
    <article className="card">
      <button type="button" className="card__main" onClick={() => onOpen(movie)}>
        <div className="card__poster">
          <Poster movie={movie} />
          <span className="card__rank" aria-hidden="true">
            {rankLabel}
          </span>
        </div>
        <span className="card__title-row">
          <span className="card__title">
            <span className="visually-hidden">Pick {rank}: </span>
            {movie.title}
          </span>
          <ArrowRight className="card__arrow" weight="bold" aria-hidden="true" />
        </span>
        <span className="card__meta">{formatMeta(movie)}</span>
      </button>

      <div className="card__feedback" role="group" aria-label={`Is ${movie.title} a good match?`}>
        <button
          type="button"
          className="feedback-button feedback-button--up"
          aria-pressed={feedback === 1}
          aria-label="Good match"
          title="Good match"
          onClick={() => onFeedback(movie, feedback === 1 ? 0 : 1)}
        >
          <ThumbsUp weight={feedback === 1 ? 'fill' : 'bold'} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="feedback-button feedback-button--down"
          aria-pressed={feedback === -1}
          aria-label="Not for me"
          title="Not for me"
          onClick={() => onFeedback(movie, feedback === -1 ? 0 : -1)}
        >
          <ThumbsDown weight={feedback === -1 ? 'fill' : 'bold'} aria-hidden="true" />
        </button>
      </div>
    </article>
  )
}

export function MovieCardSkeleton() {
  return (
    <div className="card card--skeleton" aria-hidden="true">
      <div className="card__poster skeleton" />
      <div className="skeleton skeleton__line" />
      <div className="skeleton skeleton__line skeleton__line--short" />
    </div>
  )
}
