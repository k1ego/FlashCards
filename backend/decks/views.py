import csv
import io
import json
from datetime import date, timedelta

from django.db.models import Count, Q
from django.db.models.functions import TruncDate
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.text import slugify
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Card, Deck, Review, ReviewLog
from .permissions import IsCardOwner, IsOwnerOrPublicReadOnly
from .serializers import (
    CardSerializer,
    DeckSerializer,
    DueCardSerializer,
    RegisterSerializer,
    ReviewSerializer,
    ReviewSubmitSerializer,
)
from .spaced_repetition import RATING_TO_QUALITY, schedule


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class DeckViewSet(viewsets.ModelViewSet):
    serializer_class = DeckSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrPublicReadOnly]

    def get_queryset(self):
        return Deck.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def get_object(self):
        # Retrieve/update/delete need to reach public decks too, not just the user's own.
        queryset = Deck.objects.filter(Q(owner=self.request.user) | Q(is_public=True))
        obj = get_object_or_404(queryset, pk=self.kwargs["pk"])
        self.check_object_permissions(self.request, obj)
        return obj

    @action(detail=False, methods=["get"])
    def public(self, request):
        queryset = Deck.objects.filter(is_public=True).exclude(owner=request.user)
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)


class DeckCardsView(generics.ListCreateAPIView):
    serializer_class = CardSerializer

    def get_deck(self):
        queryset = Deck.objects.filter(Q(owner=self.request.user) | Q(is_public=True))
        return get_object_or_404(queryset, pk=self.kwargs["deck_id"])

    def get_queryset(self):
        return Card.objects.filter(deck=self.get_deck())

    def perform_create(self, serializer):
        deck = self.get_deck()
        if deck.owner_id != self.request.user.id:
            raise PermissionDenied("Only the deck owner can add cards.")
        serializer.save(deck=deck)


def parse_bulk_lines(text):
    """Parse pasted 'term<sep>translation' lines (tab, ' - ', or comma) into (front, back) pairs."""
    pairs = []
    for line in text.splitlines():
        line = line.strip()
        if not line:
            continue
        if "\t" in line:
            front, _, back = line.partition("\t")
        elif " - " in line:
            front, _, back = line.partition(" - ")
        elif "," in line:
            front, _, back = line.partition(",")
        else:
            continue
        front, back = front.strip(), back.strip()
        if front and back:
            pairs.append((front, back))
    return pairs


class DeckCardsBulkView(APIView):
    def post(self, request, deck_id):
        deck = get_object_or_404(Deck, pk=deck_id)
        if deck.owner_id != request.user.id:
            raise PermissionDenied("Only the deck owner can add cards.")

        pairs = parse_bulk_lines(request.data.get("text", ""))
        if not pairs:
            return Response(
                {"detail": "Не найдено ни одной строки в формате 'слово - перевод'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        created = Card.objects.bulk_create(
            Card(deck=deck, front_text=front, back_text=back) for front, back in pairs
        )
        return Response(CardSerializer(created, many=True).data, status=status.HTTP_201_CREATED)


class CardDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Card.objects.all()
    serializer_class = CardSerializer
    permission_classes = [permissions.IsAuthenticated, IsCardOwner]


class StudyDueView(APIView):
    def get(self, request):
        deck_id = request.query_params.get("deck_id")
        if deck_id:
            decks = Deck.objects.filter(
                Q(owner=request.user) | Q(is_public=True), pk=deck_id
            )
        else:
            decks = Deck.objects.filter(owner=request.user)

        cards = Card.objects.filter(deck__in=decks).select_related("deck")
        today = date.today()
        due_cards = [
            card
            for card in cards
            if (review := card.reviews.filter(user=request.user).first()) is None
            or review.next_review_date <= today
        ]
        serializer = DueCardSerializer(due_cards, many=True, context={"request": request})
        return Response(serializer.data)


class StudyReviewView(APIView):
    def post(self, request, card_id):
        deck_access = Deck.objects.filter(Q(owner=request.user) | Q(is_public=True))
        card = get_object_or_404(Card.objects.filter(deck__in=deck_access), pk=card_id)

        submit_serializer = ReviewSubmitSerializer(data=request.data)
        submit_serializer.is_valid(raise_exception=True)
        rating = submit_serializer.validated_data["rating"]
        quality = RATING_TO_QUALITY[rating]

        review, _ = Review.objects.get_or_create(user=request.user, card=card)
        repetitions, interval, ease_factor, next_review_date = schedule(
            quality=quality,
            repetitions=review.repetitions,
            interval=review.interval,
            ease_factor=review.ease_factor,
        )

        review.repetitions = repetitions
        review.interval = interval
        review.ease_factor = ease_factor
        review.next_review_date = next_review_date
        review.last_reviewed_at = timezone.now()
        review.save()

        ReviewLog.objects.create(user=request.user, card=card, quality=quality)

        return Response(ReviewSerializer(review).data, status=status.HTTP_200_OK)


class StatsView(APIView):
    MASTERED_INTERVAL_DAYS = 21

    def get(self, request):
        today = date.today()
        window_start = today - timedelta(days=29)

        logs = ReviewLog.objects.filter(
            user=request.user, reviewed_at__date__gte=window_start
        )
        counts_by_date = dict(
            logs.annotate(day=TruncDate("reviewed_at"))
            .values("day")
            .annotate(count=Count("id"))
            .values_list("day", "count")
        )
        reviews_by_day = [
            {
                "date": (window_start + timedelta(days=offset)).isoformat(),
                "count": counts_by_date.get(window_start + timedelta(days=offset), 0),
            }
            for offset in range(30)
        ]

        own_cards = Card.objects.filter(deck__owner=request.user).select_related("deck")
        cards_by_status = {"new": 0, "learning": 0, "mastered": 0}
        for card in own_cards:
            review = card.reviews.filter(user=request.user).first()
            if review is None:
                cards_by_status["new"] += 1
            elif review.interval >= self.MASTERED_INTERVAL_DAYS:
                cards_by_status["mastered"] += 1
            else:
                cards_by_status["learning"] += 1

        streak = 0
        cursor = today
        reviewed_dates = set(
            ReviewLog.objects.filter(user=request.user)
            .annotate(day=TruncDate("reviewed_at"))
            .values_list("day", flat=True)
            .distinct()
        )
        while cursor in reviewed_dates:
            streak += 1
            cursor -= timedelta(days=1)

        return Response(
            {
                "reviews_by_day": reviews_by_day,
                "cards_by_status": cards_by_status,
                "streak": streak,
                "total_reviews_today": counts_by_date.get(today, 0),
            }
        )


class DeckExportView(APIView):
    def get(self, request, pk):
        deck_access = Deck.objects.filter(Q(owner=request.user) | Q(is_public=True))
        deck = get_object_or_404(deck_access, pk=pk)
        cards = list(deck.cards.values("front_text", "back_text"))
        export_format = request.query_params.get("format", "json")
        filename_base = slugify(deck.title) or "deck"

        if export_format == "csv":
            buffer = io.StringIO()
            writer = csv.DictWriter(buffer, fieldnames=["front_text", "back_text"])
            writer.writeheader()
            writer.writerows(cards)
            response = HttpResponse(buffer.getvalue(), content_type="text/csv")
            response["Content-Disposition"] = f'attachment; filename="{filename_base}.csv"'
            return response

        payload = {"title": deck.title, "description": deck.description, "cards": cards}
        response = HttpResponse(json.dumps(payload, indent=2), content_type="application/json")
        response["Content-Disposition"] = f'attachment; filename="{filename_base}.json"'
        return response


class DeckImportView(APIView):
    def post(self, request):
        uploaded_file = request.FILES.get("file")
        if not uploaded_file:
            return Response({"detail": "No file uploaded."}, status=status.HTTP_400_BAD_REQUEST)

        filename = uploaded_file.name.lower()
        try:
            if filename.endswith(".csv"):
                title = request.data.get("title") or "Imported deck"
                description = request.data.get("description", "")
                text = uploaded_file.read().decode("utf-8")
                reader = csv.DictReader(io.StringIO(text))
                cards_data = [
                    {"front_text": row["front_text"], "back_text": row["back_text"]}
                    for row in reader
                ]
            else:
                payload = json.loads(uploaded_file.read().decode("utf-8"))
                title = payload.get("title", "Imported deck")
                description = payload.get("description", "")
                cards_data = payload.get("cards", [])
        except (KeyError, ValueError, UnicodeDecodeError):
            return Response(
                {"detail": "Could not parse the uploaded file."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        deck = Deck.objects.create(owner=request.user, title=title, description=description)
        Card.objects.bulk_create(
            Card(deck=deck, front_text=c["front_text"], back_text=c["back_text"])
            for c in cards_data
        )
        return Response(
            DeckSerializer(deck, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )
