"""Extraction failure, alternative sources, exhausted budgets, valid abstention.

The real Tavily client, budgets, evidence store and scheduler run here; only the
HTTP transport and the model's choices are scripted. No provider is contacted.
"""
import hashlib
import json
from datetime import datetime, timezone

import httpx
import pytest

from test_phase3b_fs_integration import seeded  # noqa: F401
from test_scheduled_profiles import ident, next_due, profile  # noqa: F401
from tokorina_ai.market_intelligence import research_gate
from tokorina_ai.market_intelligence.agent import execute
from tokorina_ai.market_intelligence.clients import TavilyClient
from tokorina_ai.market_intelligence.config import SafeError
from tokorina_ai.market_intelligence.dashboard import completed, execution_status, latest
from tokorina_ai.market_intelligence.evidence import EvidenceStore, canonical_url
from tokorina_ai.market_intelligence.phase5_development import Clock
from tokorina_ai.market_intelligence.scheduler import ScheduledWorkflow
from tokorina_ai.market_intelligence.storage import Storage

CEMENT = 'Produsen semen Indonesia menahan harga. Permintaan semen melambat pada Desember.'
COAL = 'Harga batu bara naik karena gangguan pasokan. Produsen Indonesia menambah ekspor.'
A, B, C = ('https://news.example.com/' + name for name in ('a', 'b', 'c'))


def sid(url):
    return hashlib.sha256(url.encode()).hexdigest()[:20]


async def any_url(url):
    return canonical_url(url)


class Script:
    """Replays tool choices; `None` means 'read the first offered alternative'."""
    usage = {'total_tokens': 0}

    def __init__(self, *steps):
        self.steps, self.seen, self.offered, self.history = list(steps), [], [], []

    async def step(self, messages, tools):
        self.seen.append(messages[-1]['content'])
        self.history = [m['content'] for m in messages]
        self.offered.append({t['function']['name'] for t in tools})
        name, args = self.steps.pop(0)
        if args is None:
            guidance = next(m['content'] for m in reversed(messages) if 'research_progress' in m['content'])
            args = {'source_id': json.loads(guidance.split(': ', 1)[1])['research_progress']['unread_source_ids'][0]}
        return {'calls': [{'id': 't' + str(len(self.seen)), 'name': name, 'arguments': args}], 'wire': None}

    async def close(self):
        pass


SEARCH = ('search_news', {'query': 'harga semen Indonesia'})
SEARCH2 = ('search_news', {'query': 'pabrik semen Indonesia terbaru'})
NEXT = ('read_article', None)
ABSTAIN = ('save_market_insight', {'market_summary': 'Tidak ada perubahan biaya supplier yang terverifikasi.',
    'relevant_events': [], 'limitations': ['Biaya supplier belum berizin.']})


def read(url):
    return 'read_article', {'source_id': sid(url)}


def web(cfg, articles, snippets=None):
    """articles: url -> extracted text, or None when extraction fails."""
    requests = []

    def handler(request):
        kind, body = request.url.path.strip('/'), json.loads(request.content)
        requests.append((kind, body))
        if kind == 'search':
            return httpx.Response(200, json={'results': [{'url': u, 'title': 'Berita semen ' + u[-1],
                'content': (snippets or {}).get(u, 'Cuplikan semen Indonesia ' + u), 'published_date': datetime.now(timezone.utc).isoformat()}
                for u in articles]})
        url = body['urls'][0]
        if articles[url] is None:
            return httpx.Response(200, json={'results': [], 'failed_results': [{'url': url}]})
        return httpx.Response(200, json={'results': [{'url': url, 'raw_content': articles[url]}]})
    client = TavilyClient(cfg, httpx.AsyncClient(transport=httpx.MockTransport(handler)))
    client.requests = requests
    return client


@pytest.fixture
def live_cfg(profile):  # noqa: F811
    return profile.model_copy(update={'scheduler_profile': 'scheduled-research', 'scheduler_enabled': False,
        'agent_max_search_calls': 5, 'agent_max_search_results': 5})


WITHHELD = {'market_pricing_policy_authorized': False, 'pricing_numeric_authorized': False}  # As run_research does.


async def run(cfg, client, script):
    cfg = cfg.model_copy(update=WITHHELD)
    storage = Storage(cfg.market_db_path)
    try:
        analysis, _ = await execute(cfg, storage=storage, llm=script, web=client, run_id='gate-run',
            evidence=EvidenceStore(cfg, url_validator=any_url))
        return storage, analysis
    finally:
        await client.close()


async def test_failed_article_recovers_through_another_source_as_valid_abstention(live_cfg):
    client = web(live_cfg, {A: None, B: CEMENT})
    script = Script(SEARCH, read(A), NEXT, ABSTAIN)
    storage, analysis = await run(live_cfg, client, script)
    assert analysis.run_status == 'no_significant_findings' and not analysis.product_recommendations
    proof = analysis.research_verification
    assert proof['outcome'] == 'evidence_based_abstention' and proof['verified_source_ids'] == [sid(B)]
    assert {s.id: s.extraction_status for s in analysis.sources} == {sid(A): 'extraction_failed', sid(B): 'extracted'}
    assert [k for k, _ in client.requests] == ['search', 'extract', 'extract']
    assert completed(storage, 'gate-run')['research_verification'] == proof


async def test_conclusion_is_not_offered_until_an_article_is_verified(live_cfg):
    script = Script(SEARCH, read(A), NEXT, ABSTAIN)
    await run(live_cfg, web(live_cfg, {A: None, B: CEMENT}), script)
    assert [('save_market_insight' in names) for names in script.offered] == [False, False, False, True]


async def test_total_extraction_failure_is_incomplete_never_completed(live_cfg):
    cfg = live_cfg.model_copy(update={'agent_max_search_calls': 4})
    client = web(cfg, {A: None, B: None, C: None})
    with pytest.raises(SafeError, match=research_gate.INCOMPLETE) as caught:
        await run(cfg, client, Script(SEARCH, read(A), NEXT, NEXT, ABSTAIN))
    assert caught.value.diagnostics['research']['rejected_sources'] == {'EXTRACTION_FAILED': 3}
    assert len(client.requests) == client.calls == 4  # Shared budget is spent once, never exceeded.
    storage = Storage(cfg.market_db_path)
    status = execution_status(storage, 'gate-run')
    assert status['run_status'] == 'failed' and not status['completed'] and not status['resume_eligible']
    assert status['failure_category'] == research_gate.INCOMPLETE
    assert latest(storage)['analysis'] is None and len(storage.rows('sources', 'gate-run')) == 3


async def test_extracted_but_unrelated_article_does_not_verify_research(live_cfg):
    # Observed live on 2026-12-19: one coal article satisfied the earlier gate.
    cfg = live_cfg.model_copy(update={'agent_max_search_calls': 2})
    script = Script(SEARCH, read(A), ABSTAIN)
    with pytest.raises(SafeError, match=research_gate.INCOMPLETE) as caught:
        await run(cfg, web(cfg, {A: COAL}), script)
    assert caught.value.diagnostics['research']['rejected_sources'] == {'NOT_ABOUT_CATALOGUE_MATERIAL': 1}


@pytest.mark.parametrize('articles,steps,code', [
    ({A: CEMENT}, [SEARCH, ABSTAIN], 'LIVE_RESEARCH_EXTRACTION_REQUIRED'),
    ({A: COAL, B: CEMENT}, [SEARCH, read(A), ABSTAIN], 'LIVE_RESEARCH_RELEVANT_ARTICLE_REQUIRED')])
async def test_premature_conclusion_is_refused_then_research_can_continue(live_cfg, articles, steps, code):
    _, analysis = await run(live_cfg, web(live_cfg, articles), Script(*steps, NEXT, ABSTAIN))
    assert code in [a['code'] for a in analysis.tool_activity]
    assert analysis.research_verification['verified_source_ids']


async def test_failed_source_is_not_paid_for_twice(live_cfg):
    client = web(live_cfg, {A: None, B: CEMENT})
    _, analysis = await run(live_cfg, client, Script(SEARCH, read(A), read(A), NEXT, ABSTAIN))
    assert 'SOURCE_ALREADY_FAILED_SELECT_ANOTHER' in [a['code'] for a in analysis.tool_activity]
    assert [b['urls'][0] for k, b in client.requests if k == 'extract'] == [A, B]


async def test_last_operations_are_reserved_for_reading(live_cfg):
    cfg = live_cfg.model_copy(update={'agent_max_search_calls': 3})
    client = web(cfg, {A: None, B: CEMENT})
    _, analysis = await run(cfg, client, Script(SEARCH, SEARCH2, read(A), NEXT, ABSTAIN))
    assert analysis.tool_activity[1]['code'] == 'SEARCH_RESERVED_FOR_EXTRACTION'
    assert [k for k, _ in client.requests] == ['search', 'extract', 'extract']


async def test_event_must_cite_the_verified_article_not_a_snippet(live_cfg):
    def insight(url, excerpt):
        return 'save_market_insight', {'market_summary': 'Perkembangan semen.', 'limitations': [], 'relevant_events': [{
            'event_id': 'E', 'headline': 'Permintaan semen melambat', 'summary': 'Permintaan semen melambat.', 'affected_materials': ['semen'],
            'product_ids': ['DEV-STABLE'], 'impact_direction': 'uncertain', 'geographic_relevance': 'Indonesia',
            'evidence': [{'source_id': sid(url), 'excerpt': excerpt}]}]}
    script = Script(SEARCH, read(A), insight(B, 'Cuplikan semen Indonesia ' + B), insight(A, 'Permintaan semen melambat pada Desember.'))
    _, analysis = await run(live_cfg, web(live_cfg, {A: CEMENT, B: CEMENT + ' Edisi lain.'}), script)
    assert 'LIVE_RESEARCH_EXTRACTED_EVENT_EVIDENCE_REQUIRED' in [a['code'] for a in analysis.tool_activity]
    assert analysis.run_status == 'completed' and analysis.research_verification['outcome'] == 'verified_findings'
    assert analysis.product_recommendations and all(r.recommended_selling_price is None for r in analysis.product_recommendations)


@pytest.mark.parametrize('url,published,reason', [
    ('https://shopee.co.id/list/semen', '2026-12-18', 'SOCIAL_OR_MARKETPLACE_LISTING'),
    ('https://semen.example.com/', '2026-12-18', 'STATIC_HOME_PAGE'),
    (A, '2026-11-01', 'DATE_UNVERIFIED_OR_OUTSIDE_WINDOW'), (A, None, 'DATE_UNVERIFIED_OR_OUTSIDE_WINDOW'), (A, '2026-12-18', None)])
async def test_unsuitable_or_undated_sources_never_verify(cfg, url, published, reason):
    store = EvidenceStore(cfg, url_validator=any_url, now=datetime(2026, 12, 18, 12, tzinfo=timezone.utc))
    source = await store.add({'url': url, 'title': 'Semen', 'content': CEMENT, 'published_date': published})
    await store.replace_extract(source.id, CEMENT)
    assert research_gate.rejection(source, {'semen'}) == reason


async def schedule(cfg, articles, *steps):
    cfg = cfg.model_copy(update={'scheduler_enabled': True})

    async def runner(inputs, **kwargs):
        client = web(inputs, articles)
        try:
            return await execute(inputs.model_copy(update=WITHHELD), llm=Script(*steps), web=client,
                evidence=EvidenceStore(inputs, url_validator=any_url), **kwargs)
        finally:
            await client.close()
    clock = Clock(next_due(cfg))
    flow = ScheduledWorkflow(cfg, runner=runner, clock=clock)
    flow.journal.register(cfg, clock())
    return flow, await flow.trigger(ident(clock()), clock())


async def test_scheduler_records_incomplete_research_as_failed_without_a_digest(live_cfg):
    cfg = live_cfg.model_copy(update={'agent_max_search_calls': 3})
    flow, result = await schedule(cfg, {A: None, B: None}, SEARCH, read(A), NEXT, ABSTAIN)
    assert result['status'] == 'failed' and result['code'] == research_gate.INCOMPLETE and result['messages_sent'] == 0
    state = flow.journal.state(flow.clock())
    assert state['last_completed_analysis'] is None and state['last_failure_category'] == research_gate.INCOMPLETE
    assert state['notification_eligibility'] == [] and not flow.storage.rows('notifications')


async def test_scheduler_completes_evidence_based_abstention_in_dry_run(live_cfg):
    flow, result = await schedule(live_cfg, {A: None, B: CEMENT}, SEARCH, read(A), NEXT, ABSTAIN)
    assert result['status'] == 'completed'
    state = flow.journal.state(flow.clock())
    assert state['execution_history'][0]['code'] == 'COMPLETED_DRY_RUN' and state['last_failure_category'] is None
    assert {d['channel'] for d in state['notification_eligibility']} == {'fonnte', 'telegram'}
    assert all(d['messages_sent'] == 0 and d['status'] == 'dry_run' for d in state['notification_eligibility'])
    assert not flow.storage.rows('notifications')


def test_scheduler_rejects_persisted_result_without_matching_proof(live_cfg):
    proof = {'gate': research_gate.VERSION, 'verified_source_ids': ['a']}
    extracted = [{'id': 'a', 'extraction_status': 'extracted'}]
    assert research_gate.accepts(live_cfg, {'research_verification': proof, 'sources': extracted})
    assert not research_gate.accepts(live_cfg, {'sources': extracted})  # Results stored before this gate.
    assert not research_gate.accepts(live_cfg, {'research_verification': proof, 'sources': [{'id': 'a', 'extraction_status': 'search_snippet'}]})
    assert research_gate.accepts(live_cfg.model_copy(update={'scheduler_profile': 'controlled-demo'}), {})


def test_quotable_excerpts_are_exact_whole_sentences_about_the_material():
    text = 'Beranda\nKategori\n© 2026\nHarga semen di pabrik belum berubah. Permintaan melambat pada akhir tahun ini.\nCuaca di Jakarta diperkirakan cerah sepanjang pekan. Lalu lintas lancar di seluruh ruas tol.'
    quotes = research_gate.quotable(text, {'semen'})
    assert quotes[:2] == ['Harga semen di pabrik belum berubah.', 'Permintaan melambat pada akhir tahun ini.']
    assert all(q in text for q in quotes) and not any('tol' in q for q in quotes)


async def test_refused_quotation_is_corrected_from_exact_excerpts_without_relaxing_validation(live_cfg):
    def insight(excerpt):
        return 'save_market_insight', {'market_summary': 'Perkembangan semen.', 'limitations': [], 'relevant_events': [{
            'event_id': 'E', 'headline': 'Permintaan semen', 'summary': 'Permintaan semen melambat.', 'affected_materials': ['semen'],
            'product_ids': ['DEV-STABLE'], 'impact_direction': 'uncertain', 'geographic_relevance': 'Indonesia',
            'evidence': [{'source_id': sid(A), 'excerpt': excerpt}]}]}
    exact = 'Permintaan semen melambat pada Desember.'
    script = Script(SEARCH, read(A), insight('Permintaan semen melambat di bulan Desember.'), insight(exact))
    _, analysis = await run(live_cfg, web(live_cfg, {A: CEMENT}), script)
    assert [a['code'] for a in analysis.tool_activity][-2:] == ['UNSUPPORTED_EVIDENCE', 'OK']
    shown = [text for text in script.seen + script.history if 'correction' in text]
    assert shown and exact in shown[0]
