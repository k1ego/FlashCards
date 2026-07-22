from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    CardDetailView,
    DeckCardsBulkView,
    DeckCardsView,
    DeckExportView,
    DeckImportView,
    DeckViewSet,
    RegisterView,
    StatsView,
    StudyDueView,
    StudyReviewView,
)

router = DefaultRouter()
router.register("decks", DeckViewSet, basename="deck")

urlpatterns = [
    path("auth/register/", RegisterView.as_view()),
    path("decks/<int:deck_id>/cards/", DeckCardsView.as_view()),
    path("decks/<int:deck_id>/cards/bulk/", DeckCardsBulkView.as_view()),
    path("cards/<int:pk>/", CardDetailView.as_view()),
    path("study/due/", StudyDueView.as_view()),
    path("study/review/<int:card_id>/", StudyReviewView.as_view()),
    path("stats/", StatsView.as_view()),
    path("decks/import/", DeckImportView.as_view()),
    path("decks/<int:pk>/export/", DeckExportView.as_view()),
] + router.urls
