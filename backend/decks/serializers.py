from django.contrib.auth.models import User
from rest_framework import serializers

from .models import Card, Deck, Review


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ["id", "username", "email", "password"]

    def create(self, validated_data):
        return User.objects.create_user(
            username=validated_data["username"],
            email=validated_data.get("email", ""),
            password=validated_data["password"],
        )


class CardSerializer(serializers.ModelSerializer):
    class Meta:
        model = Card
        fields = ["id", "deck", "front_text", "back_text", "created_at"]
        read_only_fields = ["id", "created_at"]


class DeckSerializer(serializers.ModelSerializer):
    owner = serializers.ReadOnlyField(source="owner.username")
    card_count = serializers.IntegerField(source="cards.count", read_only=True)
    is_owner = serializers.SerializerMethodField()

    class Meta:
        model = Deck
        fields = [
            "id",
            "title",
            "description",
            "is_public",
            "language",
            "owner",
            "is_owner",
            "card_count",
            "created_at",
        ]
        read_only_fields = ["id", "owner", "created_at"]

    def get_is_owner(self, obj):
        request = self.context.get("request")
        return bool(request and obj.owner_id == request.user.id)


class DueCardSerializer(serializers.ModelSerializer):
    review = serializers.SerializerMethodField()

    class Meta:
        model = Card
        fields = ["id", "deck", "front_text", "back_text", "review"]

    def get_review(self, obj):
        review = obj.reviews.filter(user=self.context["request"].user).first()
        if not review:
            return None
        return ReviewSerializer(review).data


class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = [
            "repetitions",
            "interval",
            "ease_factor",
            "next_review_date",
            "last_reviewed_at",
        ]


class ReviewSubmitSerializer(serializers.Serializer):
    rating = serializers.ChoiceField(choices=["again", "hard", "good", "easy"])
