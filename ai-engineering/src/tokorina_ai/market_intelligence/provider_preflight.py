"""Bounded extraction selection; no relaxation of provenance or SSRF checks."""
from .config import SafeError

ARTICLE_FAILURES = frozenset({'EXTRACTION_UNAVAILABLE','EXTRACTION_EMPTY_CONTENT',
    'EXTRACTION_FAILED_OR_REDIRECTED','EXTRACTION_INVALID_RESPONSE','EXTRACTION_TOO_SHORT'})

async def extract_first_valid(client, evidence, rows):
    attempts = []
    for row in rows[:3]:
        try:
            source = await evidence.add(row)
            if source is None:
                attempts.append({'status':'rejected','code':'TAVILY_NO_VALID_SOURCE'})
                continue
            await client.extract(source, evidence)
            validated = evidence.sources[source.id]
            if not validated.supporting_evidence or validated.extraction_status != 'extracted':
                raise SafeError('EXTRACTION_EMPTY_CONTENT')
            attempts.append({'status':'observed'})
            return {'search_observed':True,'extract_observed':True,
                'publication_warnings':validated.warnings,'source_attempts':attempts}
        except SafeError as error:
            attempts.append({'status':'failed','code':error.code})
            # Credentials, quota, transport, exhausted budgets or unknown failures
            # are not article failures: stop rather than hiding their cause.
            if error.code not in ARTICLE_FAILURES: raise
    raise SafeError('TAVILY_NO_EXTRACTED_EVIDENCE', {'source_attempts':attempts})
