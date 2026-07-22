from django.contrib import admin

from .models import Card, Deck, Review, ReviewLog

admin.site.register(Deck)
admin.site.register(Card)
admin.site.register(Review)
admin.site.register(ReviewLog)
