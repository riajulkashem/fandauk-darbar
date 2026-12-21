"""Islamic tools admin config: prayer method, Hijri offset, zakat nisab."""

from django.db import models

from apps.core.models import AuditedModel, VerifiableModel


class PrayerSetting(AuditedModel):
    """Singleton row (pk=1): admin-set calculation method + Hijri offset."""

    class MethodCode(models.TextChoices):
        KARACHI = "KARACHI", "University of Islamic Sciences, Karachi"
        MUSLIM_WORLD_LEAGUE = "MUSLIM_WORLD_LEAGUE", "Muslim World League"
        EGYPTIAN = "EGYPTIAN", "Egyptian General Authority of Survey"
        UMM_AL_QURA = "UMM_AL_QURA", "Umm al-Qura University, Makkah"
        ISNA = "ISNA", "Islamic Society of North America"

    class Madhab(models.TextChoices):
        HANAFI = "HANAFI", "Hanafi"
        SHAFI = "SHAFI", "Shafi"

    method_label_bn = models.CharField(max_length=200)
    method_label_en = models.CharField(max_length=200)
    method_code = models.CharField(
        max_length=32, choices=MethodCode.choices, default=MethodCode.KARACHI
    )
    madhab = models.CharField(
        max_length=16, choices=Madhab.choices, default=Madhab.HANAFI
    )
    hijri_offset_days = models.IntegerField(default=0)

    def __str__(self):
        return "PrayerSetting"


class NisabRate(VerifiableModel):
    gold_per_gram = models.DecimalField(max_digits=12, decimal_places=2)
    silver_per_gram = models.DecimalField(max_digits=12, decimal_places=2)
    effective_date = models.DateField(db_index=True)
    verify = models.BooleanField(default=True)

    class Meta:
        ordering = ["-effective_date", "-id"]

    def __str__(self):
        return f"nisab {self.effective_date}"


class District(AuditedModel):
    """Prayer-times district (replaces the hard-coded list in views)."""

    code = models.SlugField(max_length=64, unique=True)
    name_bn = models.CharField(max_length=120)
    name_en = models.CharField(max_length=120)
    latitude = models.FloatField()
    longitude = models.FloatField()
    sort_order = models.PositiveSmallIntegerField(default=0)
    is_published = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ["sort_order", "code"]

    def __str__(self):
        return self.code


class Dhikr(AuditedModel):
    arabic = models.TextField()
    name_bn = models.CharField(max_length=160)
    name_en = models.CharField(max_length=160)
    virtue_bn = models.TextField(blank=True, default="")
    virtue_en = models.TextField(blank=True, default="")
    sort_order = models.PositiveSmallIntegerField(default=0)
    verify = models.BooleanField(default=True)
    is_published = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return self.name_en or self.name_bn


class Dua(AuditedModel):
    """Scholar-reviewed dua collection (source-approved before publish)."""

    arabic = models.TextField()
    title_bn = models.CharField(max_length=200)
    title_en = models.CharField(max_length=200)
    translation_bn = models.TextField(blank=True, default="")
    translation_en = models.TextField(blank=True, default="")
    source = models.CharField(max_length=200, blank=True, default="")
    reference = models.CharField(max_length=200, blank=True, default="")
    category = models.CharField(max_length=64, blank=True, default="", db_index=True)
    sort_order = models.PositiveSmallIntegerField(default=0)
    verify = models.BooleanField(default=True)
    is_published = models.BooleanField(default=False, db_index=True)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return self.title_en or self.title_bn
