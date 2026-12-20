"""Connected dashboard projections over disposable FS data, never live providers."""
import json

import pytest
from fastapi.testclient import TestClient

from test_phase3b_fs_integration import seeded, controlled_run
from tokorina_ai.market_intelligence.api import create_app
from tokorina_ai.market_intelligence.config import SafeError
from tokorina_ai.market_intelligence.dashboard import completed, history, latest, preview, execution_status
from tokorina_ai.market_intelligence.phase4_development import run_development
from tokorina_ai.market_intelligence.storage import Storage


async def test_public_details_preserve_tariffs_null_and_exclude_private_assumptions(seeded):
    *_,cfg=seeded
    a,*_=await controlled_run(cfg)
    store=Storage(cfg.market_db_path)
    result=completed(store,a.analysis_id)
    assert len(result['recommendations'])==8
    retail={r['product_id']:r for r in result['recommendations'] if r['tariff']=='retail'}
    assert [retail[k]['recommended_selling_price'] for k in ['DEV-INC','DEV-DEC','DEV-STABLE','DEV-MISSING']]==['82000','75000','78000',None]
    assert retail['DEV-INC']['selling_price_difference']=='4000'
    assert retail['DEV-DEC']['selling_price_difference']=='-3000'
    assert retail['DEV-STABLE']['selling_price_difference']=='0'
    assert retail['DEV-MISSING']['selling_price_difference'] is None
    assert all(r['product_specification']=='DEVELOPMENT semen 40kg' and r['approval_status']=='pending' for r in result['recommendations'])
    assert all(r['public_explanation'] and r['public_assumptions'] and r['public_uncertainties'] for r in result['recommendations'])
    assert all(s['domain'] for s in result['sources'])
    assert result['events'][0]['source_ids']
    text=json.dumps(result)
    for secret in ['current_acquisition_cost','estimated_new_acquisition_cost','65000','68250','62500','SUP-DEV-001','INV-DEV','minimum_margin','target_margin','PRIVATE_CUSTOMER_SENTINEL']:
        assert secret not in text
    assert not result['automatic_price_application'] and result['review_status']=='pending'


async def test_safe_preview_is_read_only_and_uses_public_projection(seeded):
    *_,cfg=seeded
    a,*_=await controlled_run(cfg)
    store=Storage(cfg.market_db_path)
    before=store.rows('notifications')
    payload=preview(store,a.analysis_id)
    assert payload['messages_sent']==0
    assert payload['notification_previews']['fonnte']==payload['notification_previews']['telegram']
    text=payload['notification_previews']['telegram']
    assert 'Rp82.000' in text and 'belum dapat dihitung' in text
    assert len(text.encode('utf-16-le'))//2<3900
    assert '65000' not in text and 'SUP-DEV-001' not in text
    assert store.rows('notifications')==before==[]
    with TestClient(create_app(cfg)) as client:
        url='/api/v1/market-intelligence/dashboard/preview/'+a.analysis_id
        assert client.get(url).status_code==401
        response=client.get(url,headers={'X-Service-Token':cfg.ai_service_token.get_secret_value()})
        assert response.status_code==200 and response.json()==payload


@pytest.mark.parametrize('scenario,code',[('provider503','NVIDIA_UNAVAILABLE'),('timeout','NVIDIA_TIMEOUT_OR_CONNECTION')])
async def test_controlled_provider_failure_preserves_completed_results_and_checkpoint(seeded,scenario,code):
    *_,cfg=seeded
    a,*_=await controlled_run(cfg)
    with pytest.raises(SafeError,match=code):
        await run_development(cfg,scenario=scenario)
    store=Storage(cfg.market_db_path)
    value=latest(store)
    assert value['analysis']['analysis_id']==a.analysis_id
    attempt=value['latest_attempt']
    assert attempt['failure_category']==code and not attempt['completed']
    assert attempt['retryable'] and attempt['execution_stage']
    with pytest.raises(SafeError,match='ANALYSIS_INCOMPLETE'):completed(store,attempt['id'])
    assert store.rows('notifications')==[]


async def test_history_pagination_snapshot_metadata_and_incomplete_status(seeded):
    *_,cfg=seeded
    a,*_=await controlled_run(cfg)
    store=Storage(cfg.market_db_path)
    store.start('incomplete')
    status=execution_status(store,'incomplete')
    assert not status['completed'] and status['run_status']=='running'
    assert latest(store)['analysis']['analysis_id']==a.analysis_id
    page=history(store,1,0)
    assert page['pagination']['total']==2 and page['pagination']['has_more']
    assert page['items'][0]['recommendation_count'] is None
    second=history(store,1,1)['items'][0]
    assert second['completed'] and second['recommendation_count']==8
    assert second['snapshot_version']=='FSDEV-1.0'
    assert second['catalogue_mode']=='authorized_development_export'


def test_empty_history_is_truthful(cfg):
    store=Storage(cfg.market_db_path)
    assert latest(store)=={'latest_attempt':None,'analysis':None}
    assert history(store)['items']==[]
    assert history(store,notifications=True)['items']==[]


async def test_development_runner_requires_safety_flags(seeded):
    *_,cfg=seeded
    with pytest.raises(SafeError,match='DEVELOPMENT_SAFETY_FLAGS_REQUIRED'):
        await run_development(cfg.model_copy(update={'notification_enabled':True}))


async def test_controlled_runner_uses_fs_data_with_zero_notification_rows(seeded):
    *_,cfg=seeded
    a,delivery=await run_development(cfg)
    assert a.catalog_mode=='authorized_development_export'
    assert all(r.product_specification for r in a.product_recommendations)
    assert set(r.tariff for r in a.product_recommendations)=={'retail','wholesale'}
    assert all(v['status']=='dry_run' for v in delivery.values())
    assert Storage(cfg.market_db_path).rows('notifications')==[]
