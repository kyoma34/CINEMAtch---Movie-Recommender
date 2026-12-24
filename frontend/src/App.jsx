import { useCallback, useEffect, useRef, useState } from 'react'
import { getRandomMovie, getRecommendations, searchMovies, sendFeedback } from './api/client.js'
import { Footer } from './components/Footer.jsx'
import { Header } from './components/Header.jsx'
import { Hero } from './components/Hero.jsx'
import { MovieDetails } from './components/MovieDetails.jsx'
import { Results } from './components/Results.jsx'
import { useTheme } from './hooks/useTheme.js'

const IDLE = { status: 'idle', query: '', movieId: null, data: null, error: null, suggestions: [] }
const movieFromUrl = () => new URLSearchParams(window.location.search).get('movie') ?? ''
const movieIdFromUrl = () => {
  const id = Number(new URLSearchParams(window.location.search).get('id'))
  return Number.isInteger(id) && id > 0 ? id : null
}
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function App() {
  const { theme, toggleTheme } = useTheme()
  const [query, setQuery] = useState(movieFromUrl)
  const [state, setState] = useState(IDLE)
  const [feedback, setFeedback] = useState({}) // { [recommended movie_id]: 1 | -1 }
  const [selected, setSelected] = useState(null) // movie shown in the details panel
  const [surprising, setSurprising] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const resultsRef = useRef(null)
  const requestId = useRef(0) // ignores answers to old requests if the user searched again meanwhile

  // movieId is optional: we send it when we know exactly which movie was picked,
  // because some titles exist twice (e.g. "Batman" 1966 and 1989).
  const recommend = useCallback(async (title, { movieId = null, updateUrl = true, scroll = true } = {}) => {
    const id = ++requestId.current
    setSelected(null)
    setFeedback({})
    setAnnouncement('')
    setState({ ...IDLE, status: 'loading', query: title, movieId })

    if (updateUrl) {
      // Put the movie in the address bar (?movie=Batman&id=268) so results can be shared and Back works.
      const url = new URL(window.location.href)
      url.searchParams.set('movie', title)
      if (movieId != null) url.searchParams.set('id', String(movieId))
      else url.searchParams.delete('id')
      window.history.pushState(null, '', url)
    }
    if (scroll) {
      requestAnimationFrame(() =>
        resultsRef.current?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }),
      )
    }

    try {
      const data = await getRecommendations(title, movieId)
      if (id !== requestId.current) return
      setQuery(data.movie.title)
      setState({ ...IDLE, status: 'success', query: title, movieId, data })
    } catch (error) {
      if (id !== requestId.current) return
      const suggestions = error.status === 404 ? await searchMovies(title).catch(() => []) : []
      if (id !== requestId.current) return
      setState({ ...IDLE, status: 'error', query: title, movieId, error, suggestions: suggestions.slice(0, 4) })
    }
  }, [])

  // Load ?movie=... on first visit, and follow the browser's Back/Forward buttons.
  useEffect(() => {
    const fromUrl = () => {
      const title = movieFromUrl()
      setQuery(title)
      if (title) recommend(title, { movieId: movieIdFromUrl(), updateUrl: false, scroll: false })
      else {
        requestId.current++
        setState(IDLE)
      }
    }
    if (movieFromUrl()) fromUrl()
    window.addEventListener('popstate', fromUrl)
    return () => window.removeEventListener('popstate', fromUrl)
  }, [recommend])

  async function surprise() {
    setSurprising(true)
    try {
      const movie = await getRandomMovie()
      setQuery(movie.title)
      await recommend(movie.title, { movieId: movie.movie_id })
    } catch (error) {
      setState({ ...IDLE, status: 'error', query: '', error })
    } finally {
      setSurprising(false)
    }
  }

  // Used by everything that starts a search: search bar, example chips, "Did you mean", details panel.
  function search(title, movieId = null) {
    setQuery(title)
    recommend(title, { movieId })
  }

  function giveFeedback(movie, value) {
    setFeedback((prev) => ({ ...prev, [movie.movie_id]: value }))
    if (value === 0) return // un-selecting a thumb: nothing to send
    setAnnouncement(`Thanks! Noted that ${movie.title} is ${value === 1 ? 'a good match' : 'not for you'}.`)
    sendFeedback({ movieId: state.data.movie.movie_id, recommendedId: movie.movie_id, value }).catch(() =>
      setAnnouncement("Sorry, your feedback couldn't be saved."),
    )
  }

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header theme={theme} onToggleTheme={toggleTheme} onSurprise={surprise} surprising={surprising} />

      <main id="main">
        <Hero query={query} onQueryChange={setQuery} onSearch={search} loading={state.status === 'loading'} />
        {state.status !== 'idle' && (
          <Results
            ref={resultsRef}
            {...state}
            feedback={feedback}
            onOpen={setSelected}
            onFeedback={giveFeedback}
            onSearch={search}
            onRetry={() => recommend(state.query, { movieId: state.movieId, updateUrl: false })}
          />
        )}
        <p className="visually-hidden" role="status" aria-live="polite">
          {announcement}
        </p>
      </main>

      <Footer />

      <MovieDetails
        movie={selected}
        onClose={() => setSelected(null)}
        onFindSimilar={search}
      />
    </>
  )
}
