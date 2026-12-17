import { FilmSlate } from '@phosphor-icons/react'

export function Logo({ size = 'md' }) {
  return (
    <span className={`logo logo--${size}`}>
      <span className="logo__mark" aria-hidden="true">
        <FilmSlate weight="bold" />
      </span>
      <span className="logo__text">
        CINE<span className="logo__accent">MAtch</span>
      </span>
    </span>
  )
}
