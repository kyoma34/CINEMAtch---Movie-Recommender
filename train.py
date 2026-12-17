"""Train the recommender from the TMDB CSVs and save it to models/recommender.pkl.

Usage:
    python train.py                      # uses ./data and ./models/recommender.pkl
    python train.py --data path/to/csvs --out models/recommender.pkl
"""

import argparse
import time

from recommender import Recommender


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--data", default="data", help="folder with tmdb_5000_movies.csv and tmdb_5000_credits.csv")
    ap.add_argument("--out", default="models/recommender.pkl")
    args = ap.parse_args()

    t0 = time.perf_counter()
    model = Recommender.train(args.data)
    model.save(args.out)
    print(f"Trained on {len(model.movies)} movies in {time.perf_counter() - t0:.1f}s -> {args.out}")


if __name__ == "__main__":
    main()
