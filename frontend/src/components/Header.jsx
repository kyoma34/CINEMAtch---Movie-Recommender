import { Moon, Shuffle, Sun } from '@phosphor-icons/react'
import { Logo } from './Logo.jsx'

export function Header({ theme, onToggleTheme, onSurprise, surprising }) {
  const nextTheme = theme === 'dark' ? 'light' : 'dark'
  return (
    <header className="header">
      <div className="container header__inner">
        <a href="/" className="header__home" aria-label="CINEMAtch home">
          <Logo />
        </a>
        <div className="header__actions">
          <button
            type="button"
            className="icon-button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${nextTheme} theme`}
            title={`Switch to ${nextTheme} theme`}
          >
            {theme === 'dark' ? <Sun weight="bold" aria-hidden="true" /> : <Moon weight="bold" aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="button button--outline header__surprise"
            onClick={onSurprise}
            disabled={surprising}
            title="Surprise me with a random movie"
          >
            <Shuffle weight="bold" className="button__icon--accent" aria-hidden="true" />
            <span className="header__surprise-label">Surprise me</span>
          </button>
        </div>
      </div>
    </header>
  )
}
