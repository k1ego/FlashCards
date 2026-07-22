"""SM-2 spaced repetition scheduling (SuperMemo-2 algorithm).

Reference: https://www.supermemo.com/en/archives1990-2015/english/ol/sm2
"""

from datetime import date, timedelta

# The frontend exposes 4 rating buttons instead of the full 0-5 SM-2 scale.
RATING_TO_QUALITY = {
    "again": 0,
    "hard": 3,
    "good": 4,
    "easy": 5,
}

MIN_EASE_FACTOR = 1.3


def schedule(quality: int, repetitions: int, interval: int, ease_factor: float):
    """Compute the next review state after a single review.

    Returns a (repetitions, interval, ease_factor, next_review_date) tuple.
    """
    if quality < 3:
        repetitions = 0
        interval = 1
    else:
        if repetitions == 0:
            interval = 1
        elif repetitions == 1:
            interval = 6
        else:
            interval = round(interval * ease_factor)
        repetitions += 1

    ease_factor = ease_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
    ease_factor = max(MIN_EASE_FACTOR, ease_factor)

    next_review_date = date.today() + timedelta(days=interval)

    return repetitions, interval, ease_factor, next_review_date
