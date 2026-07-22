import json

from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework import status
from rest_framework.test import APITestCase


class FlashcardFlowTests(APITestCase):
    def register_and_login(self, username="alice", password="correct-horse-1"):
        self.client.post(
            "/api/auth/register/",
            {"username": username, "email": f"{username}@example.com", "password": password},
        )
        response = self.client.post(
            "/api/auth/token/", {"username": username, "password": password}
        )
        access = response.data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    def test_full_review_flow(self):
        self.register_and_login()

        deck_response = self.client.post(
            "/api/decks/", {"title": "Spanish basics", "description": "", "is_public": False}
        )
        self.assertEqual(deck_response.status_code, status.HTTP_201_CREATED)
        deck_id = deck_response.data["id"]

        card_response = self.client.post(
            f"/api/decks/{deck_id}/cards/",
            {"deck": deck_id, "front_text": "hola", "back_text": "hello"},
        )
        self.assertEqual(card_response.status_code, status.HTTP_201_CREATED)
        card_id = card_response.data["id"]

        due_response = self.client.get("/api/study/due/", {"deck_id": deck_id})
        self.assertEqual(due_response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(due_response.data), 1)
        self.assertEqual(due_response.data[0]["id"], card_id)

        review_response = self.client.post(
            f"/api/study/review/{card_id}/", {"rating": "good"}
        )
        self.assertEqual(review_response.status_code, status.HTTP_200_OK)
        self.assertEqual(review_response.data["repetitions"], 1)
        self.assertEqual(review_response.data["interval"], 1)

        stats_response = self.client.get("/api/stats/")
        self.assertEqual(stats_response.status_code, status.HTTP_200_OK)
        self.assertEqual(stats_response.data["total_reviews_today"], 1)

    def test_registration_requires_no_auth_but_deck_creation_does(self):
        response = self.client.post("/api/decks/", {"title": "No auth"})
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_non_owner_cannot_edit_public_deck(self):
        self.register_and_login(username="owner")
        deck_response = self.client.post(
            "/api/decks/", {"title": "Shared deck", "is_public": True}
        )
        deck_id = deck_response.data["id"]
        self.client.credentials()

        self.register_and_login(username="other")
        edit_response = self.client.patch(f"/api/decks/{deck_id}/", {"title": "Hacked"})
        self.assertEqual(edit_response.status_code, status.HTTP_403_FORBIDDEN)

        public_list = self.client.get("/api/decks/public/")
        self.assertEqual(len(public_list.data), 1)

    def test_export_then_import_round_trip(self):
        self.register_and_login()
        deck_response = self.client.post("/api/decks/", {"title": "Kanji", "description": "N5"})
        deck_id = deck_response.data["id"]
        self.client.post(
            f"/api/decks/{deck_id}/cards/",
            {"deck": deck_id, "front_text": "水", "back_text": "water"},
        )

        export_response = self.client.get(f"/api/decks/{deck_id}/export/")
        self.assertEqual(export_response.status_code, status.HTTP_200_OK)
        exported = json.loads(export_response.content)
        self.assertEqual(exported["title"], "Kanji")
        self.assertEqual(len(exported["cards"]), 1)

        upload = SimpleUploadedFile(
            "kanji.json", export_response.content, content_type="application/json"
        )
        import_response = self.client.post(
            "/api/decks/import/", {"file": upload}, format="multipart"
        )
        self.assertEqual(import_response.status_code, status.HTTP_201_CREATED)

        decks_response = self.client.get("/api/decks/")
        self.assertEqual(len(decks_response.data), 2)

    def test_bulk_add_cards_parses_multiple_separators(self):
        self.register_and_login()
        deck_response = self.client.post("/api/decks/", {"title": "Bulk deck"})
        deck_id = deck_response.data["id"]

        text = "hola - hello\ngato\tcat\nperro,dog\n\nnot a valid line"
        response = self.client.post(f"/api/decks/{deck_id}/cards/bulk/", {"text": text})

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(len(response.data), 3)

        cards_response = self.client.get(f"/api/decks/{deck_id}/cards/")
        self.assertEqual(len(cards_response.data), 3)

    def test_bulk_add_requires_ownership(self):
        self.register_and_login(username="owner2")
        deck_response = self.client.post("/api/decks/", {"title": "Not yours", "is_public": True})
        deck_id = deck_response.data["id"]
        self.client.credentials()

        self.register_and_login(username="intruder")
        response = self.client.post(
            f"/api/decks/{deck_id}/cards/bulk/", {"text": "a - b"}
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
