from datetime import date

from django.conf import settings
from django.db import models


class Deck(models.Model):
    class Language(models.TextChoices):
        NONE = "", "Не указан"
        ENGLISH = "en-US", "Английский"
        SPANISH = "es-ES", "Испанский"
        GERMAN = "de-DE", "Немецкий"
        FRENCH = "fr-FR", "Французский"
        RUSSIAN = "ru-RU", "Русский"

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="decks")
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    is_public = models.BooleanField(default=False)
    language = models.CharField(max_length=10, choices=Language.choices, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title


class Card(models.Model):
    deck = models.ForeignKey(Deck, on_delete=models.CASCADE, related_name="cards")
    front_text = models.TextField()
    back_text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return self.front_text[:50]


class Review(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reviews")
    card = models.ForeignKey(Card, on_delete=models.CASCADE, related_name="reviews")
    repetitions = models.PositiveIntegerField(default=0)
    interval = models.PositiveIntegerField(default=0)
    ease_factor = models.FloatField(default=2.5)
    next_review_date = models.DateField(default=date.today)
    last_reviewed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = ("user", "card")

    def __str__(self):
        return f"{self.user} - {self.card}"


class ReviewLog(models.Model):
    """One row per review event, kept for the stats dashboard (reviews-per-day, streak)."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="review_logs")
    card = models.ForeignKey(Card, on_delete=models.CASCADE, related_name="review_logs")
    quality = models.PositiveSmallIntegerField()
    reviewed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-reviewed_at"]

    def __str__(self):
        return f"{self.user} reviewed {self.card_id} at {self.reviewed_at}"
