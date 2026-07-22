import json
from pathlib import Path

from django.contrib.auth.models import User
from django.core.management.base import BaseCommand

from decks.models import Card, Deck

SEED_DIR = Path(__file__).resolve().parent.parent.parent / "seed_data"

DECKS = [
    ("english.json", "Английский — базовая лексика", "50+ слов и фраз для начинающих", "en-US"),
    ("spanish.json", "Испанский — базовая лексика", "50+ слов и фраз для начинающих", "es-ES"),
    ("german.json", "Немецкий — базовая лексика", "50+ слов и фраз для начинающих", "de-DE"),
    ("french.json", "Французский — базовая лексика", "50+ слов и фраз для начинающих", "fr-FR"),
]

CONTENT_USERNAME = "content_library"


class Command(BaseCommand):
    help = "Seed public starter decks with vocabulary for popular languages"

    def handle(self, *args, **options):
        owner, created = User.objects.get_or_create(username=CONTENT_USERNAME)
        if created:
            owner.set_unusable_password()
            owner.save()
            self.stdout.write(f"Created content account '{CONTENT_USERNAME}'")

        for filename, title, description, language in DECKS:
            deck, deck_created = Deck.objects.get_or_create(
                owner=owner,
                title=title,
                defaults={"description": description, "is_public": True, "language": language},
            )
            if not deck_created:
                if deck.language != language:
                    deck.language = language
                    deck.save(update_fields=["language"])
                self.stdout.write(f"Skipped '{title}' — already exists (language synced)")
                continue

            with open(SEED_DIR / filename, encoding="utf-8") as f:
                pairs = json.load(f)

            Card.objects.bulk_create(
                Card(deck=deck, front_text=front, back_text=back) for front, back in pairs
            )
            self.stdout.write(self.style.SUCCESS(f"Created '{title}' with {len(pairs)} cards"))
