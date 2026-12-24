# 🎬 CINEMAtch

**The movie matchmaker.** Tell it a movie you love and it finds five more worth watching.

CINEMAtch is a full-stack movie recommender: a content-based machine learning model trained on
about 4,800 TMDB movies, a FastAPI backend, and a React frontend.

## Features

- **Five similar movies** for any title in the catalog, with posters, genres, ratings and overviews
- **Autocomplete** with poster thumbnails, sorted by popularity and usable from the keyboard
- **Surprise me** picks a random movie and shows its matches
- **Movie details** panel, from which you can start a new search
- **Like / dislike** each recommendation; votes are stored to improve the model later
- **Dark and light themes**, a responsive layout, and shareable links (`/?movie=Batman&id=268`)

## How the recommendations work

The model compares what movies are *about*, not what other users watched.

1. **Build tags.** Each movie's overview, genres, keywords, top 3 actors and director are merged
   into one text. Names lose their spaces (`SamWorthington`) so each person counts as one word.
2. **Clean them.** The text is lowercased and stemmed, so `loved` and `loving` count as the same word.
3. **Vectorize.** `CountVectorizer` turns each text into word counts over the 5,000 most common
   words, ignoring English stop words.
4. **Compare.** Cosine similarity measures how close every pair of movies is.
5. **Save.** Only the 10 best matches per movie are kept, in `models/movies.pkl`, so the backend
   looks up the answer instead of computing it.

The full process is in [`movie_model.ipynb`](movie_model.ipynb).

## Tech stack

| Part | Tools |
|---|---|
| Model | Python, pandas, scikit-learn, NLTK, Jupyter |
| Backend | FastAPI, Uvicorn, Pydantic, HTTPX, SQLite |
| Frontend | React 19, Vite, plain CSS, Phosphor Icons |
| Data | TMDB 5000 dataset, TMDB API for posters |

## Getting started

You need **Python 3.12+**, **Node.js 22.12+** and, for posters, a free
[TMDB API key](https://www.themoviedb.org/settings/api). The commands below are for Windows
PowerShell. The trained model is included, so you don't have to run the notebook.

### 1. Get the code

```powershell
git clone https://github.com/kyoma34/CINEMAtch---Movie-Recommender.git
cd CINEMAtch---Movie-Recommender
```

### 2. Start the backend

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install fastapi uvicorn "pandas>=3" httpx python-dotenv
```

On macOS or Linux, activate with `source .venv/bin/activate` instead.

Create a file named `backend/.env` containing your key:

```
TMDB_API_KEY=your_key_here
```

Without a key everything still works, but movies show a placeholder instead of a poster.
Never commit this file.

```powershell
cd backend
uvicorn main:app --reload --port 8000
```

The API now runs on http://127.0.0.1:8000, with interactive docs at http://127.0.0.1:8000/docs.

### 3. Start the frontend

In a second terminal, from the project folder:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

To work on the interface without the backend, set `VITE_USE_MOCK=true` in `frontend/.env` and
restart `npm run dev`. The site then uses sample data for about 30 movies.

### Retrain the model (optional)

```powershell
pip install scikit-learn nltk jupyter
jupyter notebook movie_model.ipynb
```

Choose **Restart & Run All** to rebuild `models/movies.pkl`.

## API

| Method | Endpoint | What it does |
|---|---|---|
| `GET` | `/api/health` | Checks that the server is running |
| `GET` | `/api/search?q=bat&limit=8` | Title suggestions |
| `GET` | `/api/recommend?title=Avatar&n=5` | Similar movies, by `title` or `movie_id` (`n` from 1 to 10) |
| `GET` | `/api/random` | One random movie |
| `POST` | `/api/feedback` | Saves a like (`1`) or dislike (`-1`) |

Request and response formats are in [`API.md`](API.md).

## Project structure

```
├── movie_model.ipynb    # data cleaning and model training
├── data/                # TMDB 5000 CSV files
├── models/movies.pkl    # the trained model
├── backend/main.py      # FastAPI server
├── frontend/src/        # React app
└── API.md               # contract between frontend and backend
```

## Known limits and next steps

- The catalog stops at the TMDB 5000 dataset, so recent movies are missing.
- The first request for a movie takes about 3 seconds while its posters are fetched from TMDB.
  Next step: download all poster paths once and load them at startup.
- Every feature counts the same, so some matches miss the point (*Inception* leads to heist
  movies). Next step: weight the features, with the overview above the cast.
- Sequels fill up the results. Next step: show them in their own section.
- Votes are stored but not used yet. Next step: use them to improve the ranking.

## Credits

Movie data and posters come from [TMDB](https://www.themoviedb.org/).
This product uses the TMDB API but is not endorsed or certified by TMDB.
