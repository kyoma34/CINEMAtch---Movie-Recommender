# CINEMAtch API contract

This is what the frontend (`frontend/src/api/client.js`) expects from the Python backend.
In development the frontend runs on `http://localhost:5173` and forwards every `/api/...`
request to the backend at **`http://127.0.0.1:8000`** (see `frontend/vite.config.js`).

Errors use the FastAPI style: a JSON body `{ "detail": "human readable message" }`.
The frontend shows `detail` to the user, so write it for humans.

---

## The `Movie` object

Used by every endpoint that returns full movie information.

```json
{
  "movie_id": 157336,
  "title": "Interstellar",
  "year": 2014,
  "genres": ["Adventure", "Drama", "Science Fiction"],
  "overview": "Interstellar chronicles the adventures of…",
  "rating": 8.1,
  "poster_url": "https://image.tmdb.org/t/p/w500/abc123.jpg",
  "score": 0.271
}
```

| Field | Type | Where it comes from |
|---|---|---|
| `movie_id` | int | TMDB id (`movie_id` in your model) |
| `title` | string | model / CSV |
| `year` | int or `null` | first 4 characters of `release_date` in the CSV |
| `genres` | list of strings | CSV `genres` column (the real names, with spaces) |
| `overview` | string | CSV |
| `rating` | float | CSV `vote_average` |
| `poster_url` | string or `null` | TMDB API → `"https://image.tmdb.org/t/p/w500" + poster_path` |
| `score` | float or `null` | cosine similarity (only in recommendation results; `null` if you don't store it) |

---

## `GET /api/search?q=<text>&limit=8`

Title suggestions for the autocomplete. Case-insensitive. Put titles that **start with**
the text first, then titles that **contain** it. Inside each group, sort by TMDB
`popularity` (most popular first), so "bat" shows Batman before Bathing Beauty.

**200** →
```json
[
  { "movie_id": 27205, "title": "Inception", "year": 2010,
    "poster_url": "https://image.tmdb.org/t/p/w92/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg" },
  { "movie_id": 1124, "title": "The Prestige", "year": 2006, "poster_url": null }
]
```
`poster_url` (optional, string or `null`): a **small** thumbnail (`w92`, about 3 KB). The frontend
shows a film icon when it's missing or `null`. Only fill it from a local cache or file: never
call TMDB here, because this endpoint runs on every keystroke.
Return `[]` (not an error) when nothing matches or `q` is shorter than 2 characters.

---

## `GET /api/recommend?title=<title>&movie_id=<id>&n=5`

The main endpoint. Finds the movie and returns `n` similar movies.

- `movie_id` (optional): when given, find the movie **by id** and ignore `title`. The frontend
  sends it whenever the user picked a movie from a list, because some titles exist twice
  (`Batman` 1966 and 1989, `The Host`, `Out of the Blue`). Unknown id → **404**.
- `title`: used when there is no `movie_id` (the user typed it). Case-insensitive exact title.

**200** →
```json
{
  "movie":   { …Movie… },
  "results": [ { …Movie… }, { …Movie… }, { …Movie… }, { …Movie… }, { …Movie… } ]
}
```

**404** → `{ "detail": "We couldn't find \"Inceptoin\"." }`
(the frontend then calls `/api/search` itself to show "Did you mean…" suggestions)

---

## `GET /api/random`

A random movie for the **Surprise me** button.

**200** → `{ "movie_id": 862, "title": "Toy Story", "year": 1995 }`

---

## `POST /api/feedback`

A thumbs up / down on one recommendation.

Request body:
```json
{ "movie_id": 157336, "recommended_id": 286217, "value": 1 }
```
- `movie_id`: the movie the user searched for
- `recommended_id`: the recommended movie they rated
- `value`: `1` (good match) or `-1` (not for me). Anything else → **422**.

**204** (no body) or **200** `{ "ok": true }`.

---

## Security rules

- The **TMDB key lives only in the backend** (in a `.env` file that is never committed).
  The browser never sees it.
- Cache TMDB poster lookups (e.g. a dict `movie_id → poster_url`) so each poster is fetched once.
