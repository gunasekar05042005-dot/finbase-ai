"""Search complete FinBase FAQs and policy sections after a vector miss.

The index is read once per process. Restart the app after changing the PDFs.
The similarity field returned here measures lexical overlap, not probability
or cosine similarity. Never combine the scores from the two searches.
"""
import math
import re
from collections import Counter
from functools import lru_cache
from pathlib import Path
from threading import Lock

import pymupdf

DATA = Path(__file__).resolve().parents[2] / "data"
CATEGORIES = {
    "sample_1.pdf": "Fixed Deposits and Wealth",
    "sample_2.pdf": "Payments and UPI",
    "sample_3.pdf": "Credit Cards",
    "sample_4.pdf": "Savings and Banking",
    "sample_5.pdf": "Personal Loans",
    "sample_6.pdf": "KYC and Security",
}
_index_lock = Lock()

STOP = set("how when at on if as my a i it what am for or to without this the from in of can is "
           "me with get much happens are an and do per please by after within before".split())


def terms(text):
    """Normalize common spellings for search; never edit the cited text."""
    text = re.sub(r'\bfds?\b', 'fixed deposit', text.casefold())
    text = re.sub(r'\bpart(?:ial)?[- ]?pre[- ]?pay(?:ment|ments)?\b', 'partprepay', text)
    text = re.sub(r'\bclos(?:e|ing|ed|ure)\b', 'close', text)
    text = re.sub(r'\b(days|months|years|loans|fees|charges|deposits|emis)\b',
                  lambda m: m[1][:-1], text)
    return set(re.findall(r'[a-z]+|\d+(?:\.\d+)?', text)) - STOP


def passages(folder):
    """Keep full FAQ pairs together. Exclude incomplete FAQ answers at page breaks."""
    seen = set()
    for name in CATEGORIES:
        pdf = folder / name
        if not pdf.is_file():
            continue
        with pymupdf.open(pdf) as doc:
            for page, p in enumerate(doc, 1):
                for block in re.split(r'(?m)(?=^(?:Q\d+:|Section \d+(?:\.\d+)*:))', p.get_text()):
                    block = ' '.join(block.split())
                    faq = re.match(r'^Q\d+:\s*(.+?\?)\s*(?:\([^)]*\))?\s*(.+?)\s*\[Reference', block)
                    if faq:
                        title, body = faq.groups()
                        if not body.endswith(('.', '?', '!')):
                            continue
                        text = title + ' ' + body
                    elif re.match(r'^Section \d+(?:\.\d+)*:', block):
                        if len(block) < 70 or len(block) > 2200 or 'FAQ Directory' in block:
                            continue
                        title, text = block.split('•')[0][:100], block
                    else:
                        continue
                    key = (pdf.name, text.casefold())
                    if key in seen:
                        continue
                    seen.add(key)
                    yield pdf.name, page, text, terms(text), terms(title)


def durations(text):
    return set(re.findall(r'\b(\d+)[\s-]+(day|month|year)s?\b', text.casefold()))


def search(question, index):
    """Score overlap with query terms. This score is not a cosine similarity."""
    query = terms(question)
    time_periods = durations(question)
    counts = Counter(word for _, _, _, words, _ in index for word in words)
    weight = {w: 1 + math.log((1 + len(index)) / (1 + counts[w])) for w in query}
    total = sum(weight.values()) or 1
    ranked = []
    for name, page, text, words, title in index:
        shared = query & words
        if len(shared) < 2:
            continue
        coverage = sum(weight[w] for w in shared) / total
        title_match = sum(weight[w] for w in (query & title)) / total
        if coverage < .48:
            continue
        # Prefer focused passages over lengthy schedules. Do not count
        # numbers in tax rates as a match for a duration in the question.
        if time_periods and not time_periods.issubset(durations(text)):
            continue
        score = (.85 * coverage + .15 * title_match) * min(1, (550 / len(text)) ** .5)
        ranked.append((score, name, page, text))
    best = max((row[0] for row in ranked), default=0)
    return [row for row in sorted(ranked, key=lambda row: -row[0]) if row[0] >= .8 * best][:3]


@lru_cache(maxsize=1)
def _index():
    return tuple(passages(DATA))


def retrieve_policy_passages(question):
    """Return at most three focused excerpts, preserving PDF names and pages."""
    # Serialize the initial PDF read across concurrent FastAPI requests.
    with _index_lock:
        index = _index()
    return [
        {
            "text": text,
            "metadata": {"source": name, "page": page, "category": CATEGORIES[name]},
            "similarity": round(score, 4),
        }
        for score, name, page, text in search(question, index)
    ]


def _fee_terms(text):
    return {"charge" if word == "fee" else word for word in terms(text)}


def retrieve_fee_schedule(question):
    """Prefer an unambiguous, self-contained multi-rate section over examples.

    Require a named topic plus a charge term in the heading. All other
    query terms must match the product category or heading. Dated scenarios,
    comparisons and questions with additional conditions use normal retrieval.
    """
    query = _fee_terms(question) - {"finbase", "please", "explain", "list", "tell"}
    if "charge" not in query or re.search(
        r"\d|\b(if|within|after|before|without|except|compare|when)\b", question, re.I
    ):
        return None

    with _index_lock:
        index = _index()
    matches = []
    for name, page, text, _, _ in index:
        if not text.startswith("Section ") or len(text) > 1200:
            continue
        heading, *items = [part.strip() for part in text.split("•")]
        if len(items) < 2 or not all(item.endswith(".") for item in items):
            continue
        title = _fee_terms(heading.partition(":")[2])
        category = CATEGORIES[name]
        if "charge" not in title or not ((query & title) - {"charge", "rule", "rules"}):
            continue
        if not query <= (title | _fee_terms(category)):
            continue
        if sum("%" in item for item in items) < 2:
            continue
        matches.append({
            "text": text,
            "metadata": {"source": name, "page": page, "category": category},
            "similarity": len(query & title) / len(query),
        })
    return matches[0] if len(matches) == 1 else None
