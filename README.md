# Movies Recommender

Give it a movie and it recommends 5 similar ones. It is a content-based model trained on the TMDB 5000 dataset.

## How the model works

1. **Load**: read `tmdb_5000_movies.csv` and `tmdb_5000_credits.csv` and merge them on the movie id.
2. **Clean**: drop rows with missing values and duplicates.
3. **Prepare**: parse the JSON columns. Keep the genres, the keywords, the top 3 cast members and the director. Join names into one token each (`Sam Worthington` → `samworthington`).
4. **Tags**: combine the overview, genres, keywords, cast and director into one lowercased, Porter-stemmed text per movie.
5. **Vectorize**: a `CountVectorizer` with 5000 features and English stop words removed.
6. **Similarity**: cosine similarity between all movies. Only the top 20 neighbours of each movie are saved, so the model file stays small and loads fast.
7. **Recommend**: look up the title (case-insensitive) and return the nearest movies. If the title isn't found, it suggests close matches.

## Setup

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Put the two CSVs in `data/` (see [data/README.md](data/README.md)).

## Train

```powershell
.\.venv\Scripts\python.exe train.py
```

This writes `models/recommender.pkl`.

## Recommend

```powershell
.\.venv\Scripts\python.exe recommend.py "Avatar"
```

## Use from code (e.g. the web backend)

```python
from recommender import Recommender, MovieNotFoundError

model = Recommender.load("models/recommender.pkl")
model.recommend("Avatar", n=5)   # -> [{movie_id, title, year, genres, score}, ...]
model.suggest("dark kn")         # -> title autocomplete
```

`movie_id` is the TMDB id, so the website can fetch posters from the TMDB API.
