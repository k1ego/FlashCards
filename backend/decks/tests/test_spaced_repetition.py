from datetime import date, timedelta

from django.test import SimpleTestCase

from decks.spaced_repetition import MIN_EASE_FACTOR, schedule


class ScheduleTests(SimpleTestCase):
    def test_first_review_good_sets_interval_to_one_day(self):
        repetitions, interval, ease_factor, next_date = schedule(
            quality=4, repetitions=0, interval=0, ease_factor=2.5
        )
        self.assertEqual(repetitions, 1)
        self.assertEqual(interval, 1)
        self.assertEqual(next_date, date.today() + timedelta(days=1))

    def test_second_review_good_sets_interval_to_six_days(self):
        repetitions, interval, ease_factor, next_date = schedule(
            quality=4, repetitions=1, interval=1, ease_factor=2.5
        )
        self.assertEqual(repetitions, 2)
        self.assertEqual(interval, 6)

    def test_third_review_multiplies_interval_by_ease_factor(self):
        repetitions, interval, ease_factor, next_date = schedule(
            quality=4, repetitions=2, interval=6, ease_factor=2.5
        )
        self.assertEqual(repetitions, 3)
        self.assertEqual(interval, round(6 * 2.5))

    def test_low_quality_resets_repetitions_and_interval(self):
        repetitions, interval, ease_factor, next_date = schedule(
            quality=0, repetitions=5, interval=30, ease_factor=2.5
        )
        self.assertEqual(repetitions, 0)
        self.assertEqual(interval, 1)

    def test_ease_factor_never_drops_below_minimum(self):
        ease_factor = 1.3
        for _ in range(10):
            _, _, ease_factor, _ = schedule(
                quality=0, repetitions=0, interval=0, ease_factor=ease_factor
            )
        self.assertGreaterEqual(ease_factor, MIN_EASE_FACTOR)

    def test_easy_quality_increases_ease_factor(self):
        _, _, ease_factor, _ = schedule(
            quality=5, repetitions=2, interval=6, ease_factor=2.5
        )
        self.assertGreater(ease_factor, 2.5)
