from fastapi import FastAPI
from pathlib import Path
import pickle
import pandas as pd
import ast
import os

ROOT = Path(__file__).parent.parent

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