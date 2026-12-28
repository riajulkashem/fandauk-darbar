"""Bilingual PDF builder — receipts and finance reports.

fpdf2 with the embedded Noto Sans Bengali font (OFL, vendored in
``fonts/``): Bengali text is shaped by HarfBuzz (uharfbuzz) so
conjuncts and reordered vowel signs render correctly, Latin runs stay
in Helvetica, and ``set_fallback_fonts`` picks the script per run.
Long content flows onto new pages automatically — nothing is silently
drawn off-page or mangled through latin-1 any more.
"""

import logging
from decimal import Decimal
from pathlib import Path

from fpdf import FPDF

logger = logging.getLogger(__name__)

_FONTS_DIR = Path(__file__).resolve().parent / "fonts"
_BENGALI_REGULAR = _FONTS_DIR / "NotoSansBengali-Regular.ttf"
_BENGALI_BOLD = _FONTS_DIR / "NotoSansBengali-Bold.ttf"

# mm — keeps A4 pages readable with auto page breaks.
_MARGIN = 16.0


def _new_pdf(title: str = "Document") -> FPDF:
    pdf = FPDF(format="A4")
    pdf.set_title(title)
    pdf.set_margins(_MARGIN, _MARGIN, _MARGIN)
    # Noto Sans Bengali is the primary face for every run: its coverage
    # includes both the Bengali block and the Latin/digit subset, and
    # HarfBuzz shaping keeps conjuncts and reordered vowel signs correct.
    # (Core fonts cannot even encode Bengali, so fallback must not be
    # relied on for the primary run.)
    pdf.add_font("NotoBengali", "", str(_BENGALI_REGULAR))
    pdf.add_font("NotoBengali", "B", str(_BENGALI_BOLD))
    pdf.set_text_shaping(True)
    pdf.set_auto_page_break(auto=True, margin=_MARGIN)
    pdf.add_page()
    pdf.set_font("NotoBengali", "", 12)
    return pdf


def build_pdf(lines: list[tuple[str, int, bool]], title: str = "Document") -> bytes:
    """Render (text, font_size, bold) rows; wraps and paginates as needed."""
    pdf = _new_pdf(title)
    for text, size, bold in lines:
        pdf.set_font("NotoBengali", "B" if bold else "", size)
        line_h = size * 0.42  # pt → mm at ~1.2 line spacing
        if not text:
            pdf.ln(line_h)
            continue
        pdf.multi_cell(w=0, h=line_h, text=text, new_x="LMARGIN", new_y="NEXT")
        pdf.ln(line_h * 0.25)
    return bytes(pdf.output())


def receipt_lines(donation, receipt_number: str) -> list[tuple[str, int, bool]]:
    """Bilingual receipt content — Bangla first, English mirrored."""
    from .services import PURPOSE_CATEGORY

    purpose = PURPOSE_CATEGORY.get(donation.purpose, {})
    if donation.anonymous:
        donor_bn = "গোপন দাতা"
        donor_en = "Anonymous donor"
    else:
        donor_bn = donation.donor_name_bn or donation.donor_name_en or "—"
        donor_en = donation.donor_name_en or "—"
    amount = Decimal(donation.amount)
    channel_bn = donation.channel_bn or donation.channel_en or "—"
    channel_en = donation.channel_en or donation.channel_code or "—"
    return [
        ("ফান্দাউক দরবার শরীফ", 22, True),
        ("FANDAUK DARBAR SHARIF", 11, False),
        ("", 10, False),
        ("দান রসিদ — Donation Receipt", 14, True),
        ("", 10, False),
        (f"রসিদ নম্বর / Receipt No: {receipt_number}", 12, True),
        (f"রেফারেন্স / Transaction Ref: {donation.transaction_ref}", 11, False),
        (f"তারিখ / Date: {donation.date}", 11, False),
        ("", 10, False),
        (f"দাতা: {donor_bn}", 12, False),
        (f"Donor: {donor_en}", 11, False),
        (
            (
                f"উদ্দেশ্য / Purpose: {purpose.get('bn', donation.purpose)}"
                f" — {purpose.get('en', donation.get_purpose_display())}"
            ),
            11,
            False,
        ),
        (f"মাধ্যম / Channel: {channel_bn} — {channel_en}", 11, False),
        (f"পরিমাণ / Amount (BDT): {amount:,.2f}", 14, True),
        ("", 10, False),
        ("জাযাকাল্লাহু খাইরান — আপনার দান কবুল হোক।", 11, False),
        ("Jazakallahu khairan — may Allah accept your gift.", 10, False),
        ("", 8, False),
        ("এই রসিদ সিস্টেম কর্তৃক তৈরি। হিসাব সম্পূর্ণ ব্যক্তিগত; মোট হিসাব লেজার থেকে গণনা করা হয়।", 9, False),
        ("This receipt is system-generated. Accounts are private; totals are computed from the ledger.", 9, False),
    ]
