import heroImage from '../assets/hero.webp'
import { SearchBar } from './SearchBar.jsx'

const EXAMPLES = ['Interstellar', 'The Dark Knight', 'Toy Story', 'Spirited Away']

export function Hero({ query, onQueryChange, onSearch, loading }) {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <img className="hero__image" src={heroImage} alt="" aria-hidden="true" fetchPriority="high" />
      <div className="hero__veil" aria-hidden="true" />

      <div className="container hero__content">
        <p className="pill">
          <span className="pill__dot" aria-hidden="true" />
          The movie matchmaker
        </p>

        <h1 id="hero-title" className="hero__title">
          Find your next{' '}
          <span className="brush">
            favorite
            <svg className="brush__stroke" viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true">
              <path d="M4 15 C 70 7, 170 4, 296 8" />
            </svg>
          </span>{' '}
          movie.
        </h1>

        <p className="hero__subtitle">Tell us a movie you love. We&rsquo;ll find five more worth watching.</p>

        <SearchBar value={query} onValueChange={onQueryChange} onSearch={onSearch} loading={loading} />

        <div className="examples">
          <span className="examples__label" id="examples-label">
            Try:
          </span>
          <ul className="examples__list" aria-labelledby="examples-label">
            {EXAMPLES.map((title) => (
              <li key={title}>
                <button
                  type="button"
                  className="chip"
                  onClick={() => {
                    onQueryChange(title)
                    onSearch(title)
                  }}
                >
                  {title}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
