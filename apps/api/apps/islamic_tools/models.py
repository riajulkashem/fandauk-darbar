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
