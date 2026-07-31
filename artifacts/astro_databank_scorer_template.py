import requests, pandas as pd, xml.etree.ElementTree as ET
from bs4 import BeautifulSoup

BASE = "https://www.astro.com/astro-databank/Main_Page"
# If XML export is available and permitted, use it instead of HTML scraping.
# Filter for Rodden rating AA/A and long-term marriages.


def parse_rodden(r):
    return r in {"AA", "A"}


def build_synastry_json(person_a, person_b, chart_a, chart_b):
    return {
        "couple_name": f"{person_a} / {person_b}",
        "source": "Astro-Databank",
        "chart_a": chart_a,
        "chart_b": chart_b,
        "synastry_features": {
            "promise_score": None,
            "timing_score": None,
            "mean_weight": None,
            "volatility_score": None
        },
        "scoring": {
            "vol_adj_score": None,
            "marriage_success_label": None
        }
    }
