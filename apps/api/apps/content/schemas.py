"""Per-document schemas for the composite content settings.

Mirrors the frontend contract types (apps/web/src/features/content/types.ts,
donations/types.ts and hero/section-heading shapes):

- Every known key is OPTIONAL at the boundary (the frontend normalizes
  partial documents), but when present it must carry the declared type.
- Unknown keys are REJECTED: a CMS save can no longer persist arbitrary
  garbage (the mechanism that produced the phantom payment chips).
- List caps keep documents renderable and diffable.

Validate order in CompositeView.patch: size/string bounds first (413 /
400 as before), then this module's contract check.
"""

import re

# --- validator factories ---------------------------------------------------
# Each factory returns check(value, path) -> list[str] of errors.


def text(max_len: int = 5_000):
    def check(value, path):
        if not isinstance(value, str):
            return [f"{path}: expected text"]
        if len(value) > max_len:
            return [f"{path}: longer than {max_len} characters"]
        return []

    return check


def pair(max_len: int = 20_000):
    """A {bn, en} bilingual text pair."""

    def check(value, path):
        if not isinstance(value, dict):
            return [f"{path}: expected a bn/en text pair"]
        errors = []
        for locale in ("bn", "en"):
            if locale in value:
                errors += text(max_len)(value[locale], f"{path}.{locale}")
        for key in sorted(set(value) - {"bn", "en"}):
            errors.append(f"{path}.{key}: unknown key (pairs carry bn/en only)")
        return errors

    return check


def pairs(max_len: int = 20_000, max_items: int = 60):
    inner = pair(max_len)

    def check(value, path):
        if not isinstance(value, list):
            return [f"{path}: expected a list of bn/en pairs"]
        if len(value) > max_items:
            return [f"{path}: more than {max_items} items"]
        errors = []
        for i, item in enumerate(value):
            errors += inner(item, f"{path}[{i}]")
        return errors

    return check


def string_list(max_items: int = 40, max_len: int = 5_000):
    inner = text(max_len)

    def check(value, path):
        if not isinstance(value, list):
            return [f"{path}: expected a list of text"]
        if len(value) > max_items:
            return [f"{path}: more than {max_items} items"]
        errors = []
        for i, item in enumerate(value):
            errors += inner(item, f"{path}[{i}]")
        return errors

    return check


def flag():
    def check(value, path):
        return [] if isinstance(value, bool) else [f"{path}: expected true/false"]

    return check


def integer(minimum: int = 0, maximum: int = 10**12):
    def check(value, path):
        if isinstance(value, bool) or not isinstance(value, int):
            return [f"{path}: expected a whole number"]
        if not minimum <= value <= maximum:
            return [f"{path}: must be between {minimum} and {maximum}"]
        return []

    return check


def one_of(*options):
    def check(value, path):
        if value in options:
            return []
        return [f"{path}: must be one of {', '.join(map(str, options))}"]

    return check


def obj(**fields):
    """Object with optional known keys; unknown keys are rejected."""

    def check(value, path):
        if not isinstance(value, dict):
            return [f"{path}: expected an object"]
        allowed = ", ".join(sorted(fields))
        errors = [
            f"{path}.{key}: unknown key (allowed: {allowed})"
            for key in sorted(set(value) - set(fields))
        ]
        for key in sorted(fields):
            if key in value:
                errors += fields[key](value[key], f"{path}.{key}")
        return errors

    return check


def list_of(item, max_items: int = 60):
    def check(value, path):
        if not isinstance(value, list):
            return [f"{path}: expected a list"]
        if len(value) > max_items:
            return [f"{path}: more than {max_items} items"]
        errors = []
        for i, entry in enumerate(value):
            errors += item(entry, f"{path}[{i}]")
        return errors

    return check


def hhmm():
    def check(value, path):
        if isinstance(value, str) and re.fullmatch(r"\d{2}:\d{2}", value):
            return []
        return [f"{path}: expected a 24-hour HH:MM time"]

    return check


# --- document contracts ----------------------------------------------------

HERO_CTA_HREFS = (
    "/donate", "/mahfil", "/mahfil/book", "/tools", "/membership",
    "/gallery", "/notices", "/institutions", "/activities", "/contact", "/about",
)
DONATION_PURPOSES = (
    "orphanage", "hafizi", "alia", "complex", "mahfil", "safar", "general",
)
FUND_ART = ("heart", "book", "med", "users")
SYNTH_KEYS = ("muraqaba", "khwajegan", "noor")

_STAT = obj(value=integer(0, 10**9), suffix=text(32), label=pair(300))
_QUOTE = obj(text=pair(20_000), author=pair(300))

HERO_CONTENT = obj(
    badges=obj(location=pair(300), established=pair(300)),
    title=pair(300),
    titleAccent=pair(300),
    subtitle=pair(20_000),
    ctas=list_of(
        obj(label=pair(300), href=one_of(*HERO_CTA_HREFS), primary=flag()), 12
    ),
    stats=list_of(_STAT, 12),
    routine=obj(
        title=pair(300),
        note=pair(1_000),
        items=list_of(
            obj(time=hhmm(), name=pair(300), desc=pair(1_000), timeLabel=pair(100)),
            24,
        ),
    ),
    quotes=list_of(_QUOTE, 12),
)

LINEAGE_CONTENT = obj(
    heading=pair(300),
    calligraphy=text(1_000),
    intro=pair(20_000),
    stats=list_of(_STAT, 12),
    shajrah=obj(
        button=pair(300),
        title=pair(300),
        subtitle=pair(1_000),
        chain=pairs(2_000, 40),
        footnote=pair(2_000),
    ),
)

SECTION_HEADINGS = obj(
    institutions=obj(heading=pair(300), stripStats=list_of(_STAT, 12)),
    activities=obj(heading=pair(300)),
    gallery=obj(heading=pair(300)),
    notices=obj(heading=pair(300)),
    tools=obj(heading=pair(300)),
)

DONATE_SECTION = obj(
    heading=pair(300),
    funds=list_of(
        obj(
            purpose=one_of(*DONATION_PURPOSES),
            fundCode=text(64),
            name=pair(300),
            desc=pair(1_000),
            goal=integer(0),
            art=one_of(*FUND_ART),
        ),
        24,
    ),
    # Kept for stored legacy docs; the public form ignores methods
    # (single shurjoPay gateway) — `raised` is rejected outright:
    # progress always comes from public-totals.
    methods=list_of(
        obj(id=text(80), dot=text(32), acct=text(120), label=pair(300)), 8
    ),
)

MEMBERSHIP_SECTION = obj(
    heading=pair(300),
    intro=pair(20_000),
    duties=pairs(2_000, 40),
    quotes=list_of(_QUOTE, 20),
    chips=pairs(300, 24),
    freeNote=pair(2_000),
)

CONTACT_SECTION = obj(
    heading=pair(300),
    road=pairs(2_000, 40),
    rail=pairs(2_000, 40),
    etiquette=pairs(2_000, 40),
)

CONTACT_INFO = obj(
    address=pair(1_000),
    phones=string_list(10, 60),
    phonesNeedVerification=flag(),
    email=pair(300),
    officeHours=pair(500),
    officeHoursNeedVerification=flag(),
    mapQuery=text(300),
)

GALLERY_MEDIA = obj(
    booksTab=pair(300),
    audioTab=pair(300),
    books=list_of(
        obj(
            title=pair(300),
            author=pair(300),
            year=text(20),
            pages=integer(0, 1_000_000),
            excerpts=list_of(
                obj(bn=string_list(40, 50_000), en=string_list(40, 50_000)), 40
            ),
        ),
        60,
    ),
    tracks=list_of(
        obj(title=pair(300), desc=pair(1_000), fileUrl=text(100_000), synth=one_of(*SYNTH_KEYS)),
        80,
    ),
)

MAHFIL_SECTION = obj(
    heading=pair(300),
    nextChip=pair(300),
    passButton=pair(300),
    bookButton=pair(300),
    cardPassButton=pair(300),
    cardBookButton=pair(300),
)

HISTORY_SECTION = obj(heading=pair(300))

HOME_INTRO = obj(bn=text(20_000), en=text(20_000))

ABOUT_CONTENT = obj(
    intro=pairs(20_000, 40),
    location=pairs(2_000, 20),
    aims=pairs(2_000, 40),
    organisations=pairs(2_000, 40),
    leadership=list_of(
        obj(
            name=pair(300),
            role=pair(300),
            era=pair(300),
            verify=flag(),
            bio=pair(50_000),
            quote=pair(10_000),
            photoId=integer(1),
        ),
        24,
    ),
)

HISTORY_ENTRIES = list_of(
    obj(
        id=text(120),
        pk=integer(1),
        dateLabel=pair(300),
        title=pair(300),
        body=pair(50_000),
        verify=flag(),
        imageId=integer(1),
    ),
    300,
)

COMPOSITE_SCHEMAS = {
    "about_content": ABOUT_CONTENT,
    "history_entries": HISTORY_ENTRIES,
    "contact_info": CONTACT_INFO,
    "home_intro": HOME_INTRO,
    "hero_content": HERO_CONTENT,
    "lineage_content": LINEAGE_CONTENT,
    "history_section": HISTORY_SECTION,
    "mahfil_section": MAHFIL_SECTION,
    "donate_section": DONATE_SECTION,
    "section_headings": SECTION_HEADINGS,
    "membership_section": MEMBERSHIP_SECTION,
    "contact_section": CONTACT_SECTION,
    "gallery_media": GALLERY_MEDIA,
}


def validate_document(setting_key: str, payload) -> list[str]:
    """Return a list of contract violations (empty = valid)."""
    schema = COMPOSITE_SCHEMAS.get(setting_key)
    if schema is None:
        return []
    return schema(payload, setting_key)
