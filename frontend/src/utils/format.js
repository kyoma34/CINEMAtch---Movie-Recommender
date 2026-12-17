/** "2014 · Adventure, Drama" */
export function formatMeta(movie) {
  return [movie.year, movie.genres?.slice(0, 2).join(', ')].filter(Boolean).join(' · ')
}
