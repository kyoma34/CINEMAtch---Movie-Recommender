"""Get recommendations from the trained model.

Usage:
    python recommend.py "Avatar"
    python recommend.py "the dark knight" -n 10
"""

import argparse
import sys

from recommender import MovieNotFoundError, Recommender


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("title")
    ap.add_argument("-n", type=int, default=5, help="number of recommendations (default 5)")
    ap.add_argument("--model", default="models/recommender.pkl")
    args = ap.parse_args()

    model = Recommender.load(args.model)
    try:
        recs = model.recommend(args.title, n=args.n)
    except MovieNotFoundError as e:
        sys.exit(str(e))

    print(f"Because you liked '{args.title}':")
    for i, r in enumerate(recs, 1):
        year = f" ({r['year']})" if r["year"] else ""
        print(f"  {i}. {r['title']}{year}  [{r['genres']}]  score={r['score']}")


if __name__ == "__main__":
    main()
