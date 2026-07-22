from rest_framework import permissions


class IsOwnerOrPublicReadOnly(permissions.BasePermission):
    """Owners get full access to their decks; anyone can read public decks."""

    def has_object_permission(self, request, view, obj):
        if obj.owner_id == request.user.id:
            return True
        return request.method in permissions.SAFE_METHODS and obj.is_public


class IsCardOwner(permissions.BasePermission):
    """Only the owning deck's owner may create/update/delete its cards."""

    def has_object_permission(self, request, view, obj):
        return obj.deck.owner_id == request.user.id
