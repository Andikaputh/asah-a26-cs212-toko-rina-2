"""Deterministic completeness gate for live scheduled research.

A run is complete only when at least one dated, suitable article about a catalogue
material was really extracted. Search snippets never count, and neither does an
article about something else. A null price with verified evidence is a valid
abstention; no verified article at all is incomplete research, never "completed".
"""
from urllib.parse import urlsplit

from .config import SafeError
from .research import MARKETPLACE, SOCIAL, contains, on_host

VERSION = 'live-research-gate-1.0'
LIVE_PROFILES = ('scheduled-research', 'scheduled-live')
INCOMPLETE = 'RESEARCH_INCOMPLETE_NO_VERIFIED_ARTICLE'
EXTRACTION_RESERVE = 2  # Operations kept for reading while a candidate is unread.


def required(cfg):
    return cfg.scheduler_profile in LIVE_PROFILES


def plan_terms(plan):
    return {alias for group in plan for alias in group['aliases']}


def mentions(text, words):
    import re
    return sum(len(re.findall(r'(?<!\w)' + re.escape(word) + r'(?!\w)', text, re.I)) for word in words)


def ineligible(source):
    """Reason a source cannot verify live research, even if extraction works."""
    parsed = urlsplit(source.url)
    if on_host(parsed.hostname or '', SOCIAL | MARKETPLACE):
        return 'SOCIAL_OR_MARKETPLACE_LISTING'
    if parsed.path in ('', '/'):
        return 'STATIC_HOME_PAGE'
    if source.warnings:
        return 'DATE_UNVERIFIED_OR_OUTSIDE_WINDOW'
    return None


def rejection(source, words):
    """None when verified; otherwise the first reason it is not."""
    if source.extraction_status != 'extracted':
        return 'EXTRACTION_FAILED' if source.extraction_status == 'extraction_failed' else 'SEARCH_SNIPPET_ONLY'
    reason = ineligible(source)
    if reason:
        return reason
    count = mentions(source.supporting_evidence, words)
    # One passing mention (navigation, related links) is not an article about it.
    if count >= 2 or count and any(contains(source.title, word) for word in words):
        return None
    return 'NOT_ABOUT_CATALOGUE_MATERIAL'


def quotable(text, words, limit=1800):
    """Whole sentences near a material mention, each an exact substring of text.

    Quotation validation stays an exact match; this only shows the model units that
    can be copied, instead of stitched spans with cut words and line breaks.
    """
    import re
    rows = [part.strip() for line in text.split('\n') for part in re.split(r'(?<=[.!?])\s+', line)]
    rows = [row for row in rows if 25 <= len(row) <= 600]
    near = {j for i, row in enumerate(rows) if mentions(row, words) for j in (i - 1, i, i + 1)}
    result, used = [], 0
    for index, row in enumerate(rows):
        if index in near and row not in result and used + len(row) <= limit:
            result.append(row)
            used += len(row)
    return result


def verified(sources, plan):
    words = plan_terms(plan)
    return [s for s in sources if rejection(s, words) is None]


def candidates(sources, plan):
    """Unread, eligible sources whose title or snippet names a material, best first."""
    words = plan_terms(plan)
    rows = [s for s in sources if s.extraction_status == 'search_snippet' and not ineligible(s)
            and mentions(s.title + ' ' + s.supporting_evidence, words)]
    return sorted(rows, key=lambda s: (-s.rank_score, s.id))


def report(sources, plan):
    words, rejected = plan_terms(plan), {}
    sources = list(sources)
    for source in sources:
        reason = rejection(source, words)
        if reason:
            rejected[reason] = rejected.get(reason, 0) + 1
    return {'gate': VERSION, 'registered_sources': len(sources),
            'verified_source_ids': [s.id for s in verified(sources, plan)], 'rejected_sources': rejected}


def accepts(cfg, result):
    """Independent scheduler-side check of a persisted result."""
    if not required(cfg):
        return True
    proof = (result or {}).get('research_verification') or {}
    extracted = {s['id'] for s in (result or {}).get('sources', []) if s.get('extraction_status') == 'extracted'}
    ids = proof.get('verified_source_ids') or []
    return proof.get('gate') == VERSION and bool(ids) and set(ids) <= extracted


def require_accepted(cfg, result):
    if not accepts(cfg, result):
        # Having no evidence at all keeps its existing, more specific code.
        raise SafeError(INCOMPLETE if (result or {}).get('sources') else 'SCHEDULED_DIGEST_EVIDENCE_UNAVAILABLE')
