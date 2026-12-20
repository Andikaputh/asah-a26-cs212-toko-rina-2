import json
from datetime import datetime,timedelta,timezone

import httpx
import pytest

from tokorina_ai.market_intelligence.agent import execute
from tokorina_ai.market_intelligence.config import SafeError
from tokorina_ai.market_intelligence.fixtures import offline_dependencies
from tokorina_ai.market_intelligence.notifications import notification_text,NotificationDispatcher,Outcome,TelegramProvider,FonnteProvider
from tokorina_ai.market_intelligence.stored_notifications import load_completed_analysis,validate_preview
from tokorina_ai.market_intelligence.storage import Storage
from test_notifications import live_cfg,MockProvider


@pytest.fixture
async def persisted(cfg):
    analysis,_=await execute(cfg,fixture=True,**offline_dependencies(cfg))
    return Storage(cfg.market_db_path),analysis


def alter(store,analysis_id,change):
    data=store.result(analysis_id)['result']
    change(data)
    with store.connection() as db: db.execute('UPDATE runs SET result=? WHERE id=?',(json.dumps(data),analysis_id))


async def test_completed_analysis_reuse_read_only(cfg,persisted):
    store,a=persisted
    before=store.result(a.analysis_id)
    loaded=load_completed_analysis(store,a.analysis_id,cfg,fixture=True)
    assert loaded.analysis_id==a.analysis_id and store.result(a.analysis_id)==before


@pytest.mark.parametrize('status',['running','failed','interrupted'])
async def test_non_completed_rejected(cfg,persisted,status):
    store,a=persisted
    with store.connection() as db: db.execute('UPDATE runs SET status=? WHERE id=?',(status,a.analysis_id))
    with pytest.raises(SafeError,match='NOT_COMPLETED'): load_completed_analysis(store,a.analysis_id,cfg,fixture=True)


@pytest.mark.parametrize('hours',[-25,1])
async def test_stale_or_future_rejected(cfg,persisted,hours):
    store,a=persisted
    alter(store,a.analysis_id,lambda data:data.update(analysis_timestamp=(datetime.now(timezone.utc)+timedelta(hours=hours)).isoformat()))
    with pytest.raises(SafeError,match='STALE_OR_FUTURE'): load_completed_analysis(store,a.analysis_id,cfg,fixture=True)


async def test_catalog_mode_rejected(cfg,persisted,tmp_path,catalog):
    store,a=persisted
    path=tmp_path/'snapshot.json'
    path.write_text(json.dumps([p.model_dump(mode='json') for p in catalog.products.values()]))
    cfg=cfg.model_copy(update={'market_catalog_path':path,'market_catalog_authorized':True})
    with pytest.raises(SafeError,match='CATALOG_MODE_MISMATCH'): load_completed_analysis(store,a.analysis_id,cfg,fixture=False)


@pytest.mark.parametrize('mutation', ['id','source_ref','source_digest','price','duplicate_price','approval'])
async def test_invalid_stored_result_rejected(cfg,persisted,mutation):
    store,a=persisted
    def change(data):
        if mutation=='id':data['analysis_id']='different'
        elif mutation=='source_ref':data['relevant_events'][0]['evidence'][0]['source_id']='invented'
        elif mutation=='source_digest':data['sources'][0]['content_digest']='invalid'
        elif mutation=='price':data['product_recommendations'][0]['recommended_selling_price']='999999'
        elif mutation=='duplicate_price':data['product_recommendations'].append(data['product_recommendations'][0])
        elif mutation=='approval':data['product_recommendations'][0]['approval_status']='approved'
    alter(store,a.analysis_id,change)
    with pytest.raises(SafeError):load_completed_analysis(store,a.analysis_id,cfg,fixture=True)


async def test_readable_preview_null_privacy_and_sources(cfg,persisted):
    store,a=persisted
    text=notification_text(a)
    assert 'RinaInsight AI' in text and 'UJI DEVELOPMENT' in text and 'SINTETIS' in text
    assert 'Saran harga: belum dapat dihitung karena bukti perubahan biaya belum cukup.' in text
    assert '65000' not in text and '65.000' not in text and 'HPP' not in text
    assert a.sources[0].url in text
    assert a.analysis_timestamp.strftime('%d-%m-%Y %H:%M') in text
    assert validate_preview(text,a,cfg)['valid']


async def test_preview_rejects_secret_or_contact(cfg,persisted):
    store,a=persisted
    with pytest.raises(SafeError,match='PRIVATE_VALUE'):
        validate_preview(notification_text(a)+' '+cfg.telegram_bot_token.get_secret_value(),a,cfg)


async def test_overlong_preview_bounded_with_advisory(cfg,persisted):
    store,a=persisted
    a.relevant_events=a.relevant_events*10
    text=notification_text(a)
    assert len(text.encode('utf-16-le'))//2 <=3900
    assert text.endswith('Harga toko tidak diubah otomatis.')
    assert 'Sebagian rincian' in text


async def test_receipt_id_private_and_persistent(cfg,persisted):
    store,a=persisted
    cfg=live_cfg(cfg)
    providers={'telegram':MockProvider(Outcome('accepted','MOCK_ACCEPTED',provider_message_id='private-provider-id'))}
    dispatcher=NotificationDispatcher(cfg,store,providers)
    result=await dispatcher.dispatch(a,'telegram',True)
    assert result['telegram']['provider_message_id_recorded']
    assert 'private-provider-id' not in json.dumps(result)
    assert 'private-provider-id' not in json.dumps(store.rows('notifications'))
    with store.connection() as db:
        receipt=db.execute('SELECT * FROM notification_receipts').fetchone()
        assert receipt['provider_message_id']=='private-provider-id' and receipt['latency_ms']>=0
    again=await NotificationDispatcher(cfg,Storage(cfg.market_db_path),providers).dispatch(a,'telegram',True)
    assert again['telegram']['status']=='skipped' and providers['telegram'].calls==1


async def test_provider_id_never_public_repr(cfg):
    assert 'private-id' not in repr(Outcome('accepted','code',provider_message_id='private-id'))


async def test_telegram_ack_records_only_private_identifier(cfg):
    provider=TelegramProvider(cfg,httpx.AsyncClient(transport=httpx.MockTransport(lambda r:httpx.Response(200,json={'ok':True,'result':{'message_id':987654321}}))))
    try:
        outcome=await provider.send('123456789','test')
        assert outcome.provider_message_id=='987654321' and outcome.http_status==200
        assert '987654321' not in json.dumps(outcome.public())
    finally:await provider.close()


async def test_stored_cli_preview_never_sends(cfg,persisted):
    from argparse import Namespace
    from tokorina_ai.market_intelligence.cli import command
    store,a=persisted
    args=Namespace(command='notify-stored',analysis_id=a.analysis_id,fixture=True,notify='both',live=False,dry_run=True)
    data=await command(args,cfg)
    assert data['reused_stored_analysis'] and set(data['notification_previews'])=={'fonnte','telegram'}
    assert all(r['status']=='dry_run' for r in data['notifications'].values())
    assert not store.rows('notifications')


async def test_offline_live_conflict_stops_before_dispatch(cfg,persisted):
    from argparse import Namespace
    from tokorina_ai.market_intelligence.cli import command
    store,a=persisted
    args=Namespace(command='notify-stored',analysis_id=a.analysis_id,fixture=True,notify='both',live=True,dry_run=False,offline=True)
    with pytest.raises(SafeError,match='STORED_LIVE_REQUIRES'):
        await command(args,live_cfg(cfg))
    assert not store.rows('notifications')


async def test_dispatcher_checks_preview_privacy_before_reserving(cfg,persisted):
    store,a=persisted
    cfg=live_cfg(cfg)
    a.product_recommendations[0].product_name=cfg.telegram_bot_token.get_secret_value()
    p=MockProvider(Outcome('accepted','MOCK'))
    with pytest.raises(SafeError,match='PRIVATE_VALUE'):
        await NotificationDispatcher(cfg,store,{'telegram':p}).dispatch(a,'telegram',True)
    assert p.calls==0 and not store.rows('notifications')
