"""Auth (token login), donor-scoped endpoints, and the persons directory."""

import logging
import re

from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import Q, Sum
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import serializers, status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

logger = logging.getLogger(__name__)

from apps.donations.models import Donation
from apps.donations.serializers import DonationSerializer

from .authentication import TOKEN_COOKIE_NAME
from .models import Person
from .permissions import IsFinanceReader, get_person, get_profile, get_role
from .serializers import PersonSerializer, ProfileSerializer


class TokenLoginView(APIView):
    """POST {email, password} -> {token, user:{role, person_id, ...}}."""

    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request):
        email = (request.data.get("email") or "").strip()
        password = request.data.get("password") or ""
        user_obj = User.objects.filter(email__iexact=email).first()
        user = (
            authenticate(request, username=user_obj.username, password=password)
            if user_obj
            else None
        )
        if user is None:
            return Response(
                {"detail": "Invalid email or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        token, _ = Token.objects.get_or_create(user=user)
        profile = ProfileSerializer(user.profile).data if hasattr(user, "profile") else {}
        response = Response({"token": token.key, "user": profile})
        # httpOnly mirror cookie for SSR (server components read it via
        # cookies(); JS cannot read it). Domain is the host, so it is
        # shared across localhost ports and parent domains in prod.
        response.set_cookie(
            TOKEN_COOKIE_NAME,
            token.key,
            httponly=True,
            samesite="Lax",
            secure=not settings.DEBUG,
            max_age=60 * 60 * 24 * 30,
            path="/",
        )
        return response


class LogoutView(APIView):
    """POST: delete the caller's token and clear the httpOnly cookie."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        response = Response({"detail": "Logged out."})
        response.delete_cookie(TOKEN_COOKIE_NAME, path="/")
        return response


def _person_payload(person) -> dict | None:
    if person is None:
        return None
    return {
        "name_bn": person.name_bn,
        "name_en": person.name_en,
        "mobile": person.mobile,
        "village_bn": person.village_bn,
        "village_en": person.village_en,
    }


class MeUpdateSerializer(serializers.Serializer):
    """Self-service profile update: login email + linked Person fields."""

    email = serializers.EmailField(required=False)
    name_bn = serializers.CharField(required=False, allow_blank=False, max_length=160)
    name_en = serializers.CharField(required=False, allow_blank=False, max_length=160)
    mobile = serializers.CharField(required=False, allow_blank=False, max_length=20)
    village_bn = serializers.CharField(required=False, allow_blank=True, max_length=160)
    village_en = serializers.CharField(required=False, allow_blank=True, max_length=160)

    def validate_email(self, value):
        user = self.context["request"].user
        clash = (
            User.objects.filter(email__iexact=value)
            .exclude(pk=user.pk)
            .exists()
        )
        if clash:
            raise serializers.ValidationError("This email is already in use.")
        return value

    def validate_mobile(self, value):
        if not re.fullmatch(r"\+?[0-9\s\-]{10,20}", value or ""):
            raise serializers.ValidationError("Enter a valid mobile number.")
        return value


def _me_payload(user):
    profile = get_profile(user)
    return {
        "email": user.email,
        "role": get_role(user),
        "profile": ProfileSerializer(profile).data if profile else {},
        "person": _person_payload(get_person(user)),
    }


class MeView(APIView):
    """Current user: GET profile summary; PATCH own email/person fields."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(_me_payload(request.user))

    @transaction.atomic
    def patch(self, request):
        serializer = MeUpdateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        user = request.user

        if "email" in data:
            user.email = data["email"]
            user.save(update_fields=["email"])

        person_fields = {k: v for k, v in data.items() if k != "email"}
        if person_fields:
            profile = get_profile(user)
            person = profile.person if profile else None
            if person is None:
                person = Person(code=f"user-{user.pk}")
                if profile is not None:
                    profile.person = person
            for field, value in person_fields.items():
                setattr(person, field, value)
            person.save()
            if profile is not None and profile.person_id != person.pk:
                profile.save(update_fields=["person"])

        return Response(_me_payload(user))


def _apply_new_password(user, new_password, keep_token=None):
    """Validate + set a new password and revoke other tokens.

    Returns validation error messages, or None on success.
    """
    try:
        validate_password(new_password, user)
    except DjangoValidationError as exc:
        return list(exc.messages)
    user.set_password(new_password)
    user.save(update_fields=["password"])
    tokens = Token.objects.filter(user=user)
    if keep_token is not None:
        tokens = tokens.exclude(pk=keep_token.pk)
    tokens.delete()
    return None


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True)


class ChangePasswordView(APIView):
    """Authenticated password change; other sessions' tokens are revoked."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user
        if not user.check_password(serializer.validated_data["current_password"]):
            return Response(
                {"detail": "Current password is incorrect."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        errors = _apply_new_password(
            user,
            serializer.validated_data["new_password"],
            keep_token=request.auth if isinstance(request.auth, Token) else None,
        )
        if errors is not None:
            return Response(
                {"new_password": errors}, status=status.HTTP_400_BAD_REQUEST
            )
        return Response({"detail": "Password changed."})


class PasswordResetRequestView(APIView):
    """Enumeration-safe reset request: always 200, mails only if user exists."""

    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_reset"

    def post(self, request):
        email = (request.data.get("email") or "").strip()
        locale = request.data.get("locale") if request.data.get("locale") in ("bn", "en") else "bn"
        user = (
            User.objects.filter(email__iexact=email, is_active=True)
            .order_by("pk")
            .first()
        )
        if user is not None and user.has_usable_password() and user.email:
            uid = urlsafe_base64_encode(str(user.pk).encode())
            token = default_token_generator.make_token(user)
            prefix = "/en" if locale == "en" else ""
            link = f"{settings.SITE_FRONTEND_URL}{prefix}/reset-password?uid={uid}&token={token}"
            subject = "Fandauk Darbar — password reset / পাসওয়ার্ড রিসেট"
            body = (
                "Bangla: নিচের লিংকে ক্লিক করে নতুন পাসওয়ার্ড দিন। লিংকটি একবারই ব্যবহার করা যাবে।\n"
                f"{link}\n\n"
                "English: Use the link above to set a new password. It works once only.\n"
                "If you did not request this, ignore this email.\n"
                "— Fandauk Darbar Sharif"
            )
            try:
                send_mail(subject, body, settings.DEFAULT_FROM_EMAIL, [user.email])
            except Exception:  # mail transport down must not leak/enumerate
                logger.exception("Password reset email failed for user %s", user.pk)
        return Response(
            {"detail": "If an account exists for this email, a reset link has been sent."}
        )


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField(write_only=True)
    token = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True)


class PasswordResetConfirmView(APIView):
    """Consume uid+token (single-use: token binds to the password hash)."""

    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        invalid = Response(
            {"detail": "This reset link is invalid or has expired."},
            status=status.HTTP_400_BAD_REQUEST,
        )
        try:
            user_pk = force_str(urlsafe_base64_decode(serializer.validated_data["uid"]))
            user = User.objects.get(pk=user_pk)
        except (User.DoesNotExist, ValueError, TypeError, OverflowError):
            return invalid
        if not default_token_generator.check_token(user, serializer.validated_data["token"]):
            return invalid
        errors = _apply_new_password(user, serializer.validated_data["new_password"])
        if errors is not None:
            return Response(
                {"new_password": errors}, status=status.HTTP_400_BAD_REQUEST
            )
        return Response({"detail": "Password reset. Please sign in."})


class PersonViewSet(viewsets.ModelViewSet):
    """Members directory — finance roles only (private records)."""

    serializer_class = PersonSerializer
    permission_classes = [IsFinanceReader]
    filterset_fields = ["code"]
    search_fields = ["name_bn", "name_en", "mobile"]

    def get_queryset(self):
        # Serializer reads memberships + total_given per person;
        # prefetch/annotate here to keep the list at constant queries.
        # Explicit order_by: annotate() drops Meta ordering, which
        # would reintroduce UnorderedObjectListWarning on pagination.
        return (
            Person.objects.prefetch_related("memberships__project")
            .annotate(
                total_given=Sum(
                    "donations__amount",
                    filter=Q(donations__status=Donation.Status.VERIFIED),
                )
            )
            .order_by("code")
        )


class DonorMeView(APIView):
    """The signed-in donor's own profile + memberships (row-scoped)."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        person = get_person(request.user)
        if person is None:
            # Authenticated account with no linked Person (staff roles,
            # or a donor_member not yet linked): not a missing URL, so
            # answer 200 with an empty profile — like DonorDonationsView
            # / DonorMembershipsView answer []. A 404 here made every
            # caller (e.g. the public donation form's best-effort
            # name prefill) log a bogus "not found" and fall back to
            # mock data.
            return Response(
                {
                    "id": None,
                    "code": "",
                    "name_bn": "",
                    "name_en": "",
                    "mobile": "",
                    "village_bn": "",
                    "village_en": "",
                    "memberships": [],
                    "total_given": "0.00",
                }
            )
        data = PersonSerializer(person).data
        data["memberships"] = [
            {
                "id": m.id,
                "kind": m.kind,
                "project_code": m.project.code if m.project else None,
                "since_bn": m.since_bn or (f"{m.since_year} থেকে" if m.since_year else ""),
                "since_en": m.since_en or (f"Since {m.since_year}" if m.since_year else ""),
            }
            for m in person.memberships.all()
        ]
        return Response(data)


class DonorDonationsView(APIView):
    """Only the signed-in donor's own verified donations + receipts."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        person = get_person(request.user)
        if person is None:
            return Response([])
        qs = Donation.objects.filter(
            person=person, status=Donation.Status.VERIFIED
        ).select_related("receipt")
        return Response(DonationSerializer(qs, many=True).data)


class DonorMembershipsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        person = get_person(request.user)
        if person is None:
            return Response([])
        return Response(
            [
                {
                    "id": m.id,
                    "kind": m.kind,
                    "project_code": m.project.code if m.project else None,
                    "since_bn": m.since_bn,
                    "since_en": m.since_en,
                    "status": m.status,
                }
                for m in person.memberships.all()
            ]
        )
