"""Islamic tools admin config: prayer method, Hijri offset, zakat nisab."""

from django.db import models

from apps.core.models import AuditedModel, VerifiableModel


class PrayerSetting(AuditedModel):
    """Singleton row (pk=1): admin-set calculation method + Hijri offset."""

    method_label_bn = models.CharField(max_length=200)
    method_label_en = models.CharField(max_length=200)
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
