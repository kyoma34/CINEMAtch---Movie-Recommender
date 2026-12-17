"""Content-based movie recommender: bag-of-words tags + cosine similarity.

Instead of pickling the full N x N similarity matrix (~185 MB for 4.8k movies),
we keep only each movie's top-K neighbours. That is all the website needs and
it loads in milliseconds.
"""

from __future__ import annotations

import difflib
import pickle
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from .preprocess import build_tags, load_raw

MAX_FEATURES = 5000
TOP_K = 20  # neighbours stored per movie (>= any n we'll ever serve)
_CHUNK = 1000  # rows of the similarity matrix computed at once


class MovieNotFoundError(KeyError):
    def __init__(self, title: str, suggestions: list[str]):
        self.title = title
        self.suggestions = suggestions
        hint = f" Did you mean: {', '.join(suggestions)}?" if suggestions else ""
        super().__init__(f"Movie '{title}' not found.{hint}")

    def __str__(self) -> str:  # KeyError would otherwise wrap the message in quotes
        return self.args[0]


@dataclass
class Recommender:
    movies: pd.DataFrame  # movie_id, title, year, overview, genres
    neighbours: np.ndarray  # (N, TOP_K) int32 row indices
    scores: np.ndarray  # (N, TOP_K) float32 cosine similarities
    _title_index: dict[str, int] = field(init=False, repr=False)

    def __post_init__(self) -> None:
        # First occurrence wins for duplicate titles (dataset is sorted by popularity-ish order).
        self._title_index = {}
        for i, t in enumerate(self.movies["title"]):
            self._title_index.setdefault(t.casefold().strip(), i)

    # ---------- training ----------
    @classmethod
    def train(cls, data_dir: str | Path, top_k: int = TOP_K) -> "Recommender":
        df = build_tags(load_raw(data_dir))

        cv = CountVectorizer(max_features=MAX_FEATURES, stop_words="english")
        vectors = cv.fit_transform(df["tags"])  # sparse; no .toarray() needed

        n = vectors.shape[0]
        k = min(top_k, n - 1)
        neighbours = np.empty((n, k), dtype=np.int32)
        scores = np.empty((n, k), dtype=np.float32)

        for start in range(0, n, _CHUNK):
            stop = min(start + _CHUNK, n)
            sim = cosine_similarity(vectors[start:stop], vectors)
            sim[np.arange(stop - start), np.arange(start, stop)] = -1.0  # exclude self
            top = np.argpartition(-sim, k, axis=1)[:, :k]
            top_scores = np.take_along_axis(sim, top, axis=1)
            order = np.argsort(-top_scores, axis=1)
            neighbours[start:stop] = np.take_along_axis(top, order, axis=1)
            scores[start:stop] = np.take_along_axis(top_scores, order, axis=1)

        movies = df.drop(columns=["tags"]).reset_index(drop=True)
        return cls(movies=movies, neighbours=neighbours, scores=scores)

    # ---------- persistence ----------
    def save(self, path: str | Path) -> None:
        path = Path(path)
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("wb") as f:
            pickle.dump(
                {"movies": self.movies, "neighbours": self.neighbours, "scores": self.scores},
                f,
                protocol=pickle.HIGHEST_PROTOCOL,
            )

    @classmethod
    def load(cls, path: str | Path) -> "Recommender":
        with Path(path).open("rb") as f:
            data = pickle.load(f)
        return cls(**data)

    # ---------- inference ----------
    def find(self, title: str) -> int:
        key = title.casefold().strip()
        if key in self._title_index:
            return self._title_index[key]
        raise MovieNotFoundError(title, self.suggest(title))

    def suggest(self, query: str, n: int = 5) -> list[str]:
        """Titles close to `query` — substring matches first, then fuzzy matches."""
        q = query.casefold().strip()
        if not q:
            return []
        titles = self.movies["title"].tolist()
        hits = [t for t in titles if t.casefold().startswith(q)]
        hits += [t for t in titles if q in t.casefold() and t not in hits]
        if len(hits) < n:
            fuzzy = difflib.get_close_matches(query, titles, n=n, cutoff=0.6)
            hits += [t for t in fuzzy if t not in hits]
        return hits[:n]

    def recommend(self, title: str, n: int = 5) -> list[dict]:
        if not 1 <= n <= self.neighbours.shape[1]:
            raise ValueError(f"n must be between 1 and {self.neighbours.shape[1]}")
        idx = self.find(title)
        results = []
        for j, score in zip(self.neighbours[idx, :n], self.scores[idx, :n]):
            row = self.movies.iloc[int(j)]
            results.append(
                {
                    "movie_id": int(row["movie_id"]),
                    "title": row["title"],
                    "year": None if pd.isna(row["year"]) else int(row["year"]),
                    "genres": row["genres"],
                    "score": round(float(score), 3),
                }
            )
        return results
