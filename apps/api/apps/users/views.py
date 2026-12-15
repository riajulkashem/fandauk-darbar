"""Auth (token login), donor-scoped endpoints, and the persons directory."""

from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from rest_framework import status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.donations.models import Donation
from apps.donations.serializers import DonationSerializer

from .models import Person
from .permissions import IsFinanceReader, get_role
from .serializers import PersonSerializer, ProfileSerializer


class TokenLoginView(APIView):
    """POST {email, password} -> {token, user:{role, person_id, ...}}."""

    permission_classes = [AllowAny]
    authentication_classes = []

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
            "darbar-api-token",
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
        response.delete_cookie("darbar-api-token", path="/")
        return response


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile = request.user.profile if hasattr(request.user, "profile") else None
        return Response(
            {
                "email": request.user.email,
                "role": get_role(request.user),
                "profile": ProfileSerializer(profile).data if profile else {},
            }
        )


class PersonViewSet(viewsets.ModelViewSet):
    """Members directory — finance roles only (private records)."""

    queryset = Person.objects.all()
    serializer_class = PersonSerializer
    permission_classes = [IsFinanceReader]
    filterset_fields = ["code"]
    search_fields = ["name_bn", "name_en", "mobile"]


class DonorMeView(APIView):
    """The signed-in donor's own profile + memberships (row-scoped)."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile = getattr(request.user, "profile", None)
        if not profile or not profile.person:
            return Response(
                {"detail": "No donor profile for this account."},
                status=status.HTTP_404_NOT_FOUND,
            )
        person = profile.person
        data = PersonSerializer(person).data
        data["memberships"] = [
            {
                "id": m.id,
                "kind": m.kind,
                "project_code": m.project.code if m.project else None,
                "since_bn": m.since_bn or f"{m.since_year} থেকে" if m.since_year else "",
                "since_en": m.since_en or f"Since {m.since_year}" if m.since_year else "",
            }
            for m in person.memberships.all()
        ]
        return Response(data)


class DonorDonationsView(APIView):
    """Only the signed-in donor's own verified donations + receipts."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile = getattr(request.user, "profile", None)
        if not profile or not profile.person:
            return Response([])
        qs = Donation.objects.filter(
            person=profile.person, status=Donation.Status.VERIFIED
        ).select_related("receipt")
        return Response(DonationSerializer(qs, many=True).data)


class DonorMembershipsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile = getattr(request.user, "profile", None)
        if not profile or not profile.person:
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
                for m in profile.person.memberships.all()
            ]
        )
