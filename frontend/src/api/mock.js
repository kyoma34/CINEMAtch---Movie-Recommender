// A fake backend so the frontend works before the real one exists.
// mock-data.json was generated from YOUR model (models/movies.pkl): the recommendations
// are real, but only for ~30 popular "seed" movies (the ones you can search in mock mode).
import { ApiError } from './client.js'
import data from './mock-data.json'

const TMDB_KEY = import.meta.env.VITE_TMDB_API_KEY
const byId = new Map(data.movies.map((m) => [m.movie_id, m]))
const seeds = data.seeds.map((id) => byId.get(id))
const posterCache = new Map()

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const normalize = (s) => s.trim().toLowerCase()

async function posterUrl(movieId) {
  if (!TMDB_KEY) return null
  if (!posterCache.has(movieId)) {
    // The short "API Key" goes in the URL; the long "Read Access Token" goes in a header.
    const isToken = TMDB_KEY.length > 40
    const url = `https://api.themoviedb.org/3/movie/${movieId}${isToken ? '' : `?api_key=${TMDB_KEY}`}`
    const request = fetch(url, isToken ? { headers: { Authorization: `Bearer ${TMDB_KEY}` } } : {})
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => (d?.poster_path ? `https://image.tmdb.org/t/p/w500${d.poster_path}` : null))
      .catch(() => null)
    posterCache.set(movieId, request)
  }
  return posterCache.get(movieId)
}

const withPoster = async (movie) => ({ ...movie, poster_url: await posterUrl(movie.movie_id) })

export async function searchMovies(query) {
  await wait(120)
  const q = normalize(query)
  if (!q) return []
  const starts = seeds.filter((m) => normalize(m.title).startsWith(q))
  const contains = seeds.filter((m) => !starts.includes(m) && normalize(m.title).includes(q))
  return [...starts, ...contains].slice(0, 8).map(({ movie_id, title, year }) => ({ movie_id, title, year }))
}

export async function getRecommendations(title, movieId) {
  await wait(450)
  const movie =
    seeds.find((m) => m.movie_id === movieId) ?? seeds.find((m) => normalize(m.title) === normalize(title))
  if (!movie) {
    throw new ApiError(404, `We couldn't find "${title}". (Mock mode only knows ${seeds.length} movies.)`)
  }
  const ids = data.recommendations[movie.movie_id]
  // movies.pkl stores the order of the matches but not their scores, so the mock has none.
  const results = await Promise.all(ids.map((id) => withPoster({ ...byId.get(id), score: null })))
  return { movie: await withPoster(movie), results }
}

export async function getRandomMovie() {
  await wait(100)
  const { movie_id, title, year } = seeds[Math.floor(Math.random() * seeds.length)]
  return { movie_id, title, year }
}

export async function sendFeedback(feedback) {
  await wait(150)
  console.info('[mock] feedback received', feedback)
  return null
}
