"""Turn the raw TMDB 5000 CSVs into one cleaned "tags" text per movie.

Pipeline (same idea as the reference video):
    load -> merge -> keep useful columns -> drop NaN/duplicates
    -> parse JSON columns -> collapse multi-word names -> build tags -> stem
"""

from __future__ import annotations

import ast
from pathlib import Path

import pandas as pd
from nltk.stem.porter import PorterStemmer

MOVIES_FILE = "tmdb_5000_movies.csv"
CREDITS_FILE = "tmdb_5000_credits.csv"
TOP_CAST = 3

_stemmer = PorterStemmer()


def load_raw(data_dir: str | Path) -> pd.DataFrame:
    data_dir = Path(data_dir)
    movies_path, credits_path = data_dir / MOVIES_FILE, data_dir / CREDITS_FILE
    missing = [p.name for p in (movies_path, credits_path) if not p.exists()]
    if missing:
        raise FileNotFoundError(
            f"Missing dataset file(s) in {data_dir.resolve()}: {', '.join(missing)}"
        )

    movies = pd.read_csv(movies_path)
    credits = pd.read_csv(credits_path)

    # Merge on the numeric id, not on title: several movies share a title,
    # and a title merge would create spurious cross-matched rows.
    credits = credits.drop(columns=["title"], errors="ignore")
    return movies.merge(credits, left_on="id", right_on="movie_id")


def _names(text: str) -> list[str]:
    return [d["name"] for d in ast.literal_eval(text)]


def _directors(text: str) -> list[str]:
    return [d["name"] for d in ast.literal_eval(text) if d.get("job") == "Director"]


def _squash(items: list[str]) -> list[str]:
    # "Sam Worthington" -> "SamWorthington" so the full name is one token.
    return [i.replace(" ", "") for i in items]


def _stem(text: str) -> str:
    return " ".join(_stemmer.stem(w) for w in text.split())


def build_tags(raw: pd.DataFrame) -> pd.DataFrame:
    """Return a DataFrame with movie_id, title, release year, overview and tags."""
    df = raw[
        ["movie_id", "title", "overview", "genres", "keywords", "cast", "crew", "release_date"]
    ].copy()

    df = df.dropna(subset=["title", "overview", "genres", "keywords", "cast", "crew"])
    df = df.drop_duplicates(subset=["movie_id"]).reset_index(drop=True)

    genre_names = df["genres"].apply(_names)
    genres = genre_names.apply(_squash)
    keywords = df["keywords"].apply(_names).apply(_squash)
    cast = df["cast"].apply(lambda x: _names(x)[:TOP_CAST]).apply(_squash)
    crew = df["crew"].apply(_directors).apply(_squash)
    overview_words = df["overview"].str.split()

    tags = overview_words + genres + keywords + cast + crew
    tags = tags.apply(lambda words: " ".join(words).lower()).apply(_stem)

    return pd.DataFrame(
        {
            "movie_id": df["movie_id"].astype(int),
            "title": df["title"],
            "year": pd.to_datetime(df["release_date"], errors="coerce").dt.year.astype("Int64"),
            "overview": df["overview"],
            "genres": genre_names.apply(lambda g: ", ".join(g)),
            "tags": tags,
        }
    )
