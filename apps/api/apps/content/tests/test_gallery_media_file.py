"""P1 tests: GalleryMedia file serving enforces guardian_consent and role."""

import pytest
from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.content.models import GalleryAlbum, GalleryMedia
from apps.users.models import Profile, Role

PNG_BYTES = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
    b"\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\x0cIDATx\x9cc\xf8\x0f\x00"
    b"\x00\x01\x01\x00\x05\x18\xd8N\x00\x00\x00\x00IEND\xaeB`\x82"
)


def _client_for(email: str, role: str) -> APIClient:
    user = User.objects.create_user(username=email, email=email, password="pw-123456")
    Profile.objects.create(user=user, role=role)
    c = APIClient()
    token, _ = Token.objects.get_or_create(user=user)
    c.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return c


@pytest.mark.django_db
def test_gallery_media_file_respects_consent_and_role(tmp_path, settings):
    settings.MEDIA_ROOT = tmp_path
    album = GalleryAlbum.objects.create(
        album_id="alb-media-gate",
        title_bn="অ্যালবাম",
        title_en="Album",
        year="2026",
        category="mahfil",
    )
    consented = GalleryMedia.objects.create(
        album=album,
        kind="image",
        file=SimpleUploadedFile("ok.png", PNG_BYTES, content_type="image/png"),
        label_bn="ok",
        label_en="ok",
        guardian_consent=True,
    )
    private = GalleryMedia.objects.create(
        album=album,
        kind="image",
        file=SimpleUploadedFile("priv.png", PNG_BYTES, content_type="image/png"),
        label_bn="priv",
        label_en="priv",
        guardian_consent=False,
    )

    anon = APIClient()
    assert anon.get(f"/api/v1/content/gallery-media/{private.id}/file/").status_code == 404
    assert anon.get(f"/api/v1/content/gallery-media/{consented.id}/file/").status_code == 200

    donor = _client_for("donor@example.com", Role.DONOR_MEMBER)
    assert donor.get(f"/api/v1/content/gallery-media/{private.id}/file/").status_code == 404

    editor = _client_for("editor@example.com", Role.CONTENT_EDITOR)
    resp = editor.get(f"/api/v1/content/gallery-media/{private.id}/file/")
    assert resp.status_code == 200
    assert resp["Cache-Control"] == "private, no-store"
