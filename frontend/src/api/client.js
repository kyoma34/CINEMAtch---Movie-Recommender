// The ONLY file the UI talks to for data.
// It switches between the mock (fake backend) and the real Python backend.
// The real backend must follow the contract in /API.md at the project root.

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'
const BASE_URL = import.meta.env.VITE_API_URL ?? ''

let mockModule
async function mock() {
  // Loaded only in mock mode, so the mock data is never shipped with the real site.
  mockModule ??= await import('./mock.js')
  return mockModule
}

async function request(path, options = {}) {
  let res
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    })
  } catch {
    throw new ApiError(0, "Can't reach the server. Is the backend running?")
  }
  if (!res.ok) {
    let message = `Something went wrong (error ${res.status}).`
    try {
      const body = await res.json()
      if (typeof body.detail === 'string') message = body.detail
    } catch {
      /* body wasn't JSON; keep the generic message */
    }
    throw new ApiError(res.status, message)
  }
  return res.status === 204 ? null : res.json()
}

/** Title suggestions while typing → [{ movie_id, title, year }] */
export async function searchMovies(query, { signal } = {}) {
  if (USE_MOCK) return (await mock()).searchMovies(query)
  const params = new URLSearchParams({ q: query, limit: '8' })
  return request(`/api/search?${params}`, { signal })
}

/**
 * Five similar movies → { movie, results: [movie + score] }
 * Pass movieId when we know it (picked from a list): titles aren't unique (two "Batman" movies).
 */
export async function getRecommendations(title, movieId) {
  if (USE_MOCK) return (await mock()).getRecommendations(title, movieId)
  const params = new URLSearchParams({ title, n: '5' })
  if (movieId != null) params.set('movie_id', String(movieId))
  return request(`/api/recommend?${params}`)
}

/** A random movie for the "Surprise me" button → { movie_id, title, year } */
export async function getRandomMovie() {
  if (USE_MOCK) return (await mock()).getRandomMovie()
  return request('/api/random')
}

/** Thumbs up (1) or down (-1) on one recommendation. */
export async function sendFeedback({ movieId, recommendedId, value }) {
  if (USE_MOCK) return (await mock()).sendFeedback({ movieId, recommendedId, value })
  return request('/api/feedback', {
    method: 'POST',
    body: JSON.stringify({ movie_id: movieId, recommended_id: recommendedId, value }),
  })
}
