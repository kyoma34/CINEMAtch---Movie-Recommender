import { Logo } from './Logo.jsx'

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <Logo size="sm" />
        <div className="footer__text">
          <p>Movie recommendations from the TMDB 5000 catalog.</p>
          <p className="footer__credit">
            This product uses the{' '}
            <a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer">
              TMDB
            </a>{' '}
            API but is not endorsed or certified by TMDB.
          </p>
        </div>
      </div>
    </footer>
  )
}
