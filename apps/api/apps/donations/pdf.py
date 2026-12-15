"""Minimal PDF builder (stdlib only, no new dependencies).

Lines are laid out with the PDF base-14 Helvetica font, so labels are
English/transliterated by design (Bangla receipts remain the printable
HTML view in the web app; embedding a Bengali TTF subset is a later
upgrade once the Darbar confirms the official receipt format).
"""

from decimal import Decimal


def _escape(text: str) -> str:
    return (
        str(text)
        .replace("\\", "\\\\")
        .replace("(", "\\(")
        .replace(")", "\\)")
        .encode("latin-1", "replace")
        .decode("latin-1")
    )


def build_pdf(lines: list[tuple[str, int, bool]], title: str = "Document") -> bytes:
    """lines: (text, font_size, bold). Returns a single-page PDF."""
    content: list[str] = []
    y = 800
    for text, size, bold in lines:
        font = "F2" if bold else "F1"
        content.append(
            f"BT /{font} {size} Tf 56 {y} Td ({_escape(text)}) Tj ET"
        )
        y -= int(size * 1.6)
    stream = ("\n".join(content)).encode("latin-1")
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        (
            b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] "
            b"/Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>"
        ),
        b"<< /Length %d >>\nstream\n%s\nendstream" % (len(stream), stream),
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    ]
    out = bytearray(b"%PDF-1.4\n")
    offsets = []
    for i, obj in enumerate(objects, start=1):
        offsets.append(len(out))
        out += f"{i} 0 obj\n".encode() + obj + b"\nendobj\n"
    xref = len(out)
    out += f"xref\n0 {len(objects) + 1}\n".encode()
    out += b"0000000000 65535 f \n"
    for off in offsets:
        out += f"{off:010d} 00000 n \n".encode()
    out += (
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
        f"startxref\n{xref}\n%%EOF\n"
    ).encode()
    return bytes(out)


def receipt_lines(donation, receipt_number: str) -> list[tuple[str, int, bool]]:
    purpose = donation.get_purpose_display()
    donor = "Anonymous" if donation.anonymous else (donation.donor_name_en or "-")
    amount = Decimal(donation.amount)
    return [
        ("FANDAUK DARBAR SHARIF", 18, True),
        ("Donation Receipt", 14, False),
        ("", 12, False),
        (f"Receipt No: {receipt_number}", 12, True),
        (f"Transaction Ref: {donation.transaction_ref}", 12, False),
        (f"Date: {donation.date.isoformat()}", 12, False),
        (f"Donor: {donor}", 12, False),
        (f"Purpose: {purpose}", 12, False),
        (f"Channel: {donation.channel_en or donation.channel_code or '-'}", 12, False),
        (f"Amount (BDT): {amount:,.2f}", 14, True),
        ("", 12, False),
        ("Jazakallahu khairan. This receipt is system-generated.", 11, False),
        ("Accounts are private; totals are computed from the ledger.", 11, False),
    ]
