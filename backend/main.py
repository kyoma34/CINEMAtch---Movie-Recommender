from fastapi import FastAPI, HTTPException, Query
from pathlib import Path
import pickle
import pandas as pd
import ast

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
title_to_index = {}
for i,row in movies_details.iterrows():
    row["genres"] = names(row["genres"])
    details[int(row["id"])] ={
            "movie_id" : int(row["id"]),
            "title" : row["title"],
            "year" : int(str(row["release_date"])[:4]) if not pd.isna(row["release_date"]) else None,
            "genres" : row["genres"],
            "overview" : row["overview"] if not pd.isna(row["overview"]) else "",
            "rating" : float(row["vote_average"]) if not pd.isna(row["vote_average"]) else None
        }

for i,title in enumerate(movies["title"]):
    title_to_index[title.lower()] = i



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
                "year" : details[int(movie_id)]["year"] 
            }
            if title.lower().startswith(q):
                starts.append(item)
            elif q in title.lower():
                contains.append(item)
    starts.sort(key=lambda m: m["title"])
    
    return (starts + contains)[:limit]


def movie_object(movie_id):
    results = {
        **details[movie_id],
        "poster_url" : None,
        "score" : None,
    }
    return results  
          
@app.get("/api/recommend")


def recommend(title :str, n:int = Query(5, ge=1, le=10)):
    title_original = title
    title = title.strip().lower()
    if title not in title_to_index:
        raise HTTPException(status_code=404, detail=f'We couldn\'t find "{title_original}".')
    index = title_to_index[title]
    movie_id = int(movies.iloc[index]["movie_id"])
    movie = movie_object(movie_id)  
    result = []
    for i in top_matches[index][:n]:
        result.append(movie_object(movies.iloc[i]["movie_id"]))
    results = {
        "movie" : movie,
        "results" : result
    }
     
    return results
