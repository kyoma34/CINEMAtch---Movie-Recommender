from fastapi import FastAPI, HTTPException, Query
from pathlib import Path
import pickle
import pandas as pd
import ast
import os
import httpx
from dotenv import load_dotenv
import random
from typing import Literal
from pydantic import BaseModel
import sqlite3 as sq

class Feedback(BaseModel):
    movie_id : int
    recommended_id : int
    value : Literal[1 , -1]


DB_PATH = Path(__file__).resolve().parent/"feedback.db"
with sq.connect(DB_PATH)as conn:
    conn.execute("""
        CREATE TABLE IF NOT EXISTS feedback(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            movie_id INTEGER NOT NULL,
            recommended_id INTEGER NOT NULL,
            value INTEGER CHECK(value=1 OR value=-1) NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)


poster_cache = {}

load_dotenv(Path(__file__).resolve().parent/".env")
TMDB_API_KEY = os.getenv("TMDB_API_KEY")

ROOT = Path(__file__).resolve().parent.parent

with open(ROOT/"models"/"movies.pkl", "rb") as f:
    model = pickle.load(f)
    movies = model["movies"]
    top_matches = model["top_matches"]

def names(text):
    datas = ast.literal_eval(text)
    result = []
    for data in datas:
        result.append(data["name"])
    return result
    
movies_details = pd.read_csv(ROOT/"data"/"tmdb_5000_movies.csv")
details = {}
popularity = {}
for i,row in movies_details.iterrows():
    row["genres"] = names(row["genres"])
    popularity[int(row["id"])] = float(row["popularity"])
    details[int(row["id"])] ={
            "movie_id" : int(row["id"]),
            "title" : row["title"],
            "year" : int(str(row["release_date"])[:4]) if not pd.isna(row["release_date"]) else None,
            "genres" : row["genres"],
            "overview" : row["overview"] if not pd.isna(row["overview"]) else "",
            "rating" : float(row["vote_average"]) if not pd.isna(row["vote_average"]) else None
        }
id_to_index = {}
for i,movie_id in enumerate(movies["movie_id"]):
    id_to_index[int(movie_id)] = i

title_to_index = {}
for j,title in enumerate(movies["title"]):
    title= title.lower()
    title_to_index[title] = j



app = FastAPI(title="CINEMAtch API")

@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/search")
def search(q : str="", limit : int=8):
    q = q.strip().lower()
    starts = []
    contains = []
    if len(q) >= 2:
        for movie_id, title in zip(movies["movie_id"], movies["title"]):
            item ={
                "movie_id" : int(movie_id),
                "title" : title,
                "year" : details[int(movie_id)]["year"] ,
                "poster_url" : cached_thumb(int(movie_id))
            }
            if title.lower().startswith(q):
                starts.append(item)
            elif q in title.lower():
                contains.append(item)
    starts.sort(key=lambda m: popularity[m["movie_id"]],reverse=True)
    contains.sort(key=lambda m: popularity[m["movie_id"]],reverse=True)
    
    
    return (starts + contains)[:limit]








def movie_object(movie_id):
    results = {
        **details[movie_id],
        "poster_url" : get_poster(movie_id),
        "score" : None,
    }
    return results  
          
@app.get("/api/recommend")


def recommend(title :str | None = None, movie_id : int | None = None, n:int = Query(5, ge=1, le=10)):
    if movie_id is not None:
        if movie_id not in id_to_index:
            raise HTTPException(status_code=404, detail=f'We couldn\'t find a Movie with the id : "{movie_id}".')
        index = id_to_index[movie_id]
    elif title:
        original_title = title
        title = title.strip().lower()
        if title not in title_to_index:
            raise HTTPException(status_code=404, detail=f'We couldn\'t find "{original_title}".')
        index = title_to_index[title]
        movie_id = int(movies.iloc[index]["movie_id"])
    else:
        raise HTTPException(status_code=422, detail=f'Please Enter a Movie Title!')

    movie = movie_object(movie_id)  
    result = []
    for i in top_matches[index][:n]:
        result.append(movie_object(int(movies.iloc[i]["movie_id"])))
    results = {
        "movie" : movie,
        "results" : result
    }
     
    return results

def get_poster(movie_id):
    try:
        if TMDB_API_KEY is None :
            return None
        if movie_id in poster_cache:
            poster_path = poster_cache[movie_id]
            poster_url = f"https://image.tmdb.org/t/p/w342{poster_path}"
        else:
            response = httpx.get(
                f"https://api.themoviedb.org/3/movie/{movie_id}",
                params = {"api_key" : TMDB_API_KEY},
                timeout=5,
            )
            response.raise_for_status()
            data = response.json()
            poster_path = data.get("poster_path")
            if not poster_path :
                return None
            poster_url = f"https://image.tmdb.org/t/p/w342{poster_path}"
            poster_cache[movie_id] = poster_path
        return poster_url
    except httpx.HTTPError:
        return None

def cached_thumb(movie_id):
    poster_path = poster_cache.get(movie_id)
    if poster_path:
        return f"https://image.tmdb.org/t/p/w92{poster_path}"
    else:
        return None



@app.get("/api/random")
def get_random():
    index = random.randrange(len(movies))
    movie_id = int(movies.iloc[index]["movie_id"])
    title = movies.iloc[index]["title"]
    year = details[movie_id]["year"]
    return {
        "movie_id" : movie_id,
        "title" : title,
        "year" : year
    }


@app.post("/api/feedback")
def save_feedback(fb : Feedback):
    with sq.connect(DB_PATH) as conn:
        conn.execute(
            "INSERT INTO feedback(movie_id,recommended_id,value) VALUES(?,?,?)",
            (fb.movie_id,fb.recommended_id,fb.value)
        )
        conn.commit()
    return{
            "ok" : True
        }
    
    