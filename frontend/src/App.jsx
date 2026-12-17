import { useCallback, useEffect, useRef, useState } from 'react'
import { getRandomMovie, getRecommendations, searchMovies, sendFeedback } from './api/client.js'
import { Footer } from './components/Footer.jsx'
import { Header } from './components/Header.jsx'
import { Hero } from './components/Hero.jsx'
import { MovieDetails } from './components/MovieDetails.jsx'
import { Results } from './components/Results.jsx'
import { useTheme } from './hooks/useTheme.js'

const IDLE = { status: 'idle', query: '', data: null, error: null, suggestions: [] }
const movieFromUrl = () => new URLSearchParams(window.location.search).get('movie') ?? ''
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

  const recommend = useCallback(async (title, { updateUrl = true, scroll = true } = {}) => {
    const id = ++requestId.current
    setSelected(null)
    setFeedback({})
    setAnnouncement('')
    setState({ ...IDLE, status: 'loading', query: title })

    if (updateUrl) {
      // Put the movie in the address bar (?movie=Inception) so results can be shared and Back works.
      const url = new URL(window.location.href)
      url.searchParams.set('movie', title)
      window.history.pushState(null, '', url)
    }
    if (scroll) {
      requestAnimationFrame(() =>
        resultsRef.current?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }),
      )
    }

    try {
      const data = await getRecommendations(title)
      if (id !== requestId.current) return
      setQuery(data.movie.title)
      setState({ ...IDLE, status: 'success', query: title, data })
    } catch (error) {
      if (id !== requestId.current) return
      const suggestions = error.status === 404 ? await searchMovies(title).catch(() => []) : []
      if (id !== requestId.current) return
      setState({ ...IDLE, status: 'error', query: title, error, suggestions: suggestions.slice(0, 4) })
    }
  }, [])

  // Load ?movie=... on first visit, and follow the browser's Back/Forward buttons.
  useEffect(() => {
    const fromUrl = () => {
      const title = movieFromUrl()
      setQuery(title)
      if (title) recommend(title, { updateUrl: false, scroll: false })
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
      await recommend(movie.title)
    } catch (error) {
      setState({ ...IDLE, status: 'error', query: '', error })
    } finally {
      setSurprising(false)
    }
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
        <Hero query={query} onQueryChange={setQuery} onSearch={recommend} loading={state.status === 'loading'} />
        {state.status !== 'idle' && (
          <Results
            ref={resultsRef}
            {...state}
            feedback={feedback}
            onOpen={setSelected}
            onFeedback={giveFeedback}
            onSearch={(title) => {
              setQuery(title)
              recommend(title)
            }}
            onRetry={() => recommend(state.query, { updateUrl: false })}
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
        onFindSimilar={(title) => {
          setQuery(title)
          recommend(title)
        }}
      />
    </>
  )
}
