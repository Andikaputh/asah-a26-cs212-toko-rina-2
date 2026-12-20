"""Disposable FS-schema integration only. Never connects to a store database."""
import hashlib
import json
import os
import re
import sqlite3
from datetime import datetime, timedelta, timezone, date
from decimal import Decimal
from pathlib import Path
from tempfile import NamedTemporaryFile
from uuid import uuid4

from pydantic import Field
from .config import SafeError
from .validation import Strict
from .snapshots import FSExport, ReviewedProduct, adapt_export


def digest(value):
    return hashlib.sha256(json.dumps(value,sort_keys=True,default=str,separators=(',',':')).encode()).hexdigest()


def write_new_json(path,value):
    path=Path(path);path.parent.mkdir(parents=True,exist_ok=True)
    with NamedTemporaryFile(mode='w',encoding='utf-8',dir=path.parent,suffix='.tmp',delete=False) as f:
        temp=Path(f.name);json.dump(value,f,ensure_ascii=False,indent=2,default=str);f.flush();os.fsync(f.fileno())
    try:
        os.link(temp,path)  # Atomic publication, fails rather than overwriting any file.
    finally:
        temp.unlink()


class PurchaseReview(Strict):
    purchase_id:str
    product_id:str
    supplier_id:str
    observed_at:datetime
    effective_date:date
    provenance:str=Field(min_length=1,max_length=100)
    cost_kind:str=Field(pattern='^(latest_acquisition|future_quote|inventory_hpp|weighted_average)$')
    current_cost_basis:bool=False
    source_digest:str=Field(pattern='^[a-f0-9]{64}$')


class DevelopmentReview(Strict):
    review_version:str=Field(pattern='^fs-development-review-1.0$')
    reviewed_at:datetime
    authorization_reference:str=Field(min_length=1)
    currency:str=Field(pattern='^IDR$')
    currency_provenance:str=Field(min_length=1)
    products:list[ReviewedProduct]=Field(default_factory=list,max_length=500)
    purchases:list[PurchaseReview]=Field(default_factory=list,max_length=1000)


def seed_development(fs_root,directory,now=None):
    """Load actual FS DDL; seed controlled development records, not store facts."""
    now=now or datetime.now(timezone.utc)
    root=Path(fs_root);directory=Path(directory)
    schema=(root/'fullstack/backend/database/schema.sql').read_text(encoding='utf-8')
    # The active backend moved canonical DDL into migrations.js. Older FS checkouts
    # still declare purchases in dbConnection.js. Read repository DDL only; never
    # open an existing operational database or invent a substitute table.
    match=None
    for ddl_path in ('fullstack/backend/database/migrations.js',
                     'fullstack/backend/database/dbConnection.js'):
        source=root/ddl_path
        if source.is_file():
            match=re.search(r'CREATE TABLE IF NOT EXISTS purchases\s*\([\s\S]+?\n\s*\)',source.read_text(encoding='utf-8'))
            if match:break
    if not match:raise SafeError('FS_PURCHASE_SCHEMA_NOT_FOUND')
    directory.mkdir(parents=True,exist_ok=True)
    dbpath=directory/'rina-development.sqlite3'
    dbpath.open('xb').close()  # Never replace an existing database.
    products=[];reviews=[]
    try:
        with sqlite3.connect(dbpath) as db:
            db.executescript(schema+'\n'+match[0]+';')
            supplier_name='PRIVATE_DEVELOPMENT_SUPPLIER_SENTINEL'
            db.execute('INSERT INTO suppliers(id,name) VALUES(?,?)',('SUP-DEV-001',supplier_name))
            db.execute('INSERT INTO customers(id,name,phone) VALUES(?,?,?)',
                       ('DEV-CUSTOMER','PRIVATE_CUSTOMER_SENTINEL','PRIVATE_CONTACT_SENTINEL'))
            for key,new_cost in [('INC',68250),('DEC',62500),('STABLE',65000),('MISSING',None)]:
                pid='DEV-'+key
                db.execute('INSERT INTO items(id,barcode,name,category,base_uom,buy_price,sell_price) VALUES(?,?,?,?,?,?,?)',
                    (pid,'DEVELOPMENT-'+key,'DEVELOPMENT Semen '+key,'DEVELOPMENT material','KG',13131,1950))
                db.execute('INSERT INTO item_uoms(item_id,uom_code,conversion_rate,price) VALUES(?,?,?,?)',(pid,'SAK',40,78000))
                products.append({'product_id':pid,'specification':'DEVELOPMENT semen 40kg','pricing_uom':'SAK',
                    'uom_provenance':'DEVELOPMENT reviewed FS item_uoms row',
                    'materials':[{'material_id':'semen','aliases':['cement'],'verification':'reviewed',
                                  'provenance':'DEVELOPMENT controlled mapping; no material exposure','primary':True}],
                    'supplier_reference':'SUP-DEV-001','wholesale_price':'75000',
                    'wholesale_provenance':'DEVELOPMENT supplementary reviewed tariff, not an FS source column'})
                if new_cost is None:continue
                for suffix,cost,days in [('OLD',65000,2),('NEW',new_cost,1)]:
                    pur='PUR-DEV-'+key+'-'+suffix;invoice='INV-DEV-'+key+'-'+suffix
                    line={'id':pid,'barcode':'DEVELOPMENT-'+key,'name':'DEVELOPMENT Semen '+key,'qty':1,'uom':'SAK','price':cost}
                    db.execute('INSERT INTO purchases(id,invoice_no,supplier_name,items_json,created_at) VALUES(?,?,?,?,?)',
                        (pur,invoice,supplier_name,json.dumps([line]),(now-timedelta(days=days)).strftime('%Y-%m-%d %H:%M:%S')))
                    reviews.append({'purchase_id':pur,'product_id':pid,'supplier_id':'SUP-DEV-001',
                        'observed_at':(now-timedelta(hours=days)).isoformat(),
                        'effective_date':(now-timedelta(days=days)).date().isoformat(),
                        'provenance':'DEVELOPMENT reviewed purchase row and dates','cost_kind':'latest_acquisition',
                        'current_cost_basis':suffix=='OLD',
                        'source_digest':digest({'purchase_id':pur,'invoice':invoice,'supplier':supplier_name,'line':line})})
        review={'review_version':'fs-development-review-1.0','reviewed_at':now.isoformat(),
            'authorization_reference':'DISPOSABLE DEVELOPMENT ONLY; no actual-store authorization',
            'currency':'IDR','currency_provenance':'Explicit controlled development currency policy',
            'products':products,'purchases':reviews}
        write_new_json(directory/'review.json',review)
        write_new_json(directory/'pricing-policy.json',{
            'contract_version':'rina-pricing-policy-1.0','policy_version':'FSDEV-pricing-v1',
            'data_mode':'authorized_development_export','approval_reference':'DEVELOPMENT controlled approval only',
            'provenance':'DEVELOPMENT reviewed rounding/margins; no actual store policy implied',
            'approved_at':now.isoformat(),'valid_from':now.isoformat(),'valid_until':(now+timedelta(hours=24)).isoformat(),
            'recommendation_validity_hours':24,'tariffs':{'retail':{'minimum_margin':'0.05','rounding':'500','maximum_change_percent':'20'},
                'wholesale':{'minimum_margin':'0.05','rounding':'500','maximum_change_percent':'20'}}})
        manifest={'kind':'disposable-fs-schema-development','version':'FSDEV-1.0','database':dbpath.name,
            'created_at':now.isoformat(),'database_sha256':hashlib.sha256(dbpath.read_bytes()).hexdigest(),
            'schema_sha256':hashlib.sha256((root/'fullstack/backend/database/schema.sql').read_bytes()).hexdigest(),
            'purchase_ddl_sha256':hashlib.sha256(match[0].encode()).hexdigest(),
            'source_kind':'actual_repository_schema_with_controlled_seeded_records','actual_store_data':False}
        write_new_json(directory/'seed-manifest.json',manifest)
        return manifest
    except Exception:
        # Keep failed disposable artifacts for inspection; never clean user paths.
        raise


def export_development(directory,*,authorized=False,now=None):
    if not authorized:raise SafeError('FS_DEVELOPMENT_EXPORT_NOT_AUTHORIZED')
    directory=Path(directory).resolve();now=now or datetime.now(timezone.utc)
    try:
        manifest=json.loads((directory/'seed-manifest.json').read_text(encoding='utf-8'))
        if (manifest['kind']!='disposable-fs-schema-development' or manifest['database']!='rina-development.sqlite3'
            or manifest['actual_store_data'] is not False):raise SafeError('FS_DEVELOPMENT_MANIFEST_REQUIRED')
        dbpath=(directory/manifest['database']).resolve()
        if dbpath.parent!=directory or dbpath.is_symlink():raise SafeError('FS_DEVELOPMENT_PATH_REJECTED')
        original=hashlib.sha256(dbpath.read_bytes()).hexdigest()
        if original!=manifest['database_sha256']:raise SafeError('FS_DEVELOPMENT_DATABASE_CHANGED')
        review=DevelopmentReview.model_validate_json((directory/'review.json').read_text(encoding='utf-8'))
        if review.reviewed_at.tzinfo is None or not now-timedelta(hours=24)<=review.reviewed_at<=now:
            raise SafeError('FS_DEVELOPMENT_REVIEW_STALE')
        items=[];costs=[];observations=[];gaps=[]
        with sqlite3.connect(dbpath.as_uri()+'?mode=ro',uri=True) as db:
            db.row_factory=sqlite3.Row
            db.execute('PRAGMA query_only=ON')
            allowed_reads={'items','item_uoms','purchases','suppliers'}
            def authorize(action,table,column,db_name,trigger):
                if action==sqlite3.SQLITE_READ:return sqlite3.SQLITE_OK if table in allowed_reads else sqlite3.SQLITE_DENY
                return sqlite3.SQLITE_OK if action in (sqlite3.SQLITE_SELECT,sqlite3.SQLITE_FUNCTION,sqlite3.SQLITE_TRANSACTION) else sqlite3.SQLITE_DENY
            db.set_authorizer(authorize)
            db.execute('BEGIN')
            rows=db.execute('SELECT id,barcode,name,category,base_uom,sell_price FROM items ORDER BY id LIMIT 501').fetchall()
            if len(rows)>500:raise SafeError('FS_DEVELOPMENT_PRODUCT_LIMIT')
            for row in rows:
                item=dict(row)
                item['uomList']=[dict(u) for u in db.execute('SELECT uom_code AS code,conversion_rate AS conversion,price FROM item_uoms WHERE item_id=? ORDER BY id',(row['id'],))]
                items.append(item)
            for approval in review.purchases:
                purchase=db.execute('SELECT id,invoice_no,supplier_name,items_json FROM purchases WHERE id=?',(approval.purchase_id,)).fetchone()
                supplier=db.execute('SELECT id,name FROM suppliers WHERE id=?',(approval.supplier_id,)).fetchone()
                if not purchase or not supplier or purchase['supplier_name']!=supplier['name']:
                    raise SafeError('FS_PURCHASE_SUPPLIER_BINDING_INVALID')
                if len(purchase['items_json'] or '')>200000:raise SafeError('FS_PURCHASE_ITEMS_TOO_LARGE')
                lines=json.loads(purchase['items_json'],parse_float=Decimal)
                matched=[line for line in lines if isinstance(line,dict) and line.get('id')==approval.product_id]
                if len(matched)!=1:raise SafeError('FS_PURCHASE_PRODUCT_BINDING_INVALID')
                line=matched[0]
                if digest({'purchase_id':purchase['id'],'invoice':purchase['invoice_no'],'supplier':purchase['supplier_name'],'line':line})!=approval.source_digest:
                    raise SafeError('FS_PURCHASE_REVIEW_MISMATCH')
                common={'id':approval.product_id,'price':line['price'],'uom':line['uom'],
                    'purchase_reference':purchase['id'],'invoice_reference':purchase['invoice_no'],
                    'supplier_reference':supplier['id'],'currency':review.currency,
                    'observed_at':approval.observed_at,'effective_date':approval.effective_date,
                    'verification':'reviewed','provenance':approval.provenance,'cost_kind':approval.cost_kind}
                observations.append(common)
                if approval.current_cost_basis:
                    costs.append({'product_id':approval.product_id,'cost':line['price'],'unit':line['uom'],
                        'currency':review.currency,'kind':approval.cost_kind,'observed_at':approval.observed_at,
                        'effective_at':datetime.combine(approval.effective_date,datetime.min.time(),tzinfo=timezone.utc),
                        'reviewed':True,'provenance':approval.provenance+' / '+purchase['invoice_no']})
        raw=FSExport(export_version='fs-rina-private-export-1.0',snapshot_id='FSDEV-'+str(uuid4()),
            snapshot_version=manifest['version'],snapshot_timestamp=now,data_mode='authorized_development_export',
            authorization_reference=review.authorization_reference,pricing_effective_at=review.reviewed_at,
            items=items,reviewed_products=review.products,current_costs=costs,purchase_observations=observations)
        snapshot=adapt_export(raw)
        snapshot.products()  # Whole consumer validation before publishing.
        for p in snapshot.products():
            if p.current_acquisition_cost is None:gaps.append({'product_id':p.id,'missing':'reviewed_current_acquisition_cost'})
            if p.wholesale_price is None:gaps.append({'product_id':p.id,'missing':'authoritative_wholesale_tariff'})
            if not p.specification:gaps.append({'product_id':p.id,'missing':'reviewed_specification'})
        if hashlib.sha256(dbpath.read_bytes()).hexdigest()!=original:raise SafeError('FS_DEVELOPMENT_READ_ONLY_VIOLATION')
        return snapshot,{'source_kind':manifest['source_kind'],'actual_store_data':False,'source_database_sha256':original,
            'schema_sha256':manifest['schema_sha256'],'purchase_ddl_sha256':manifest['purchase_ddl_sha256'],
            'source_database_unchanged':True,'gaps':gaps,'tables_read':sorted(allowed_reads),
            'currency_provenance':review.currency_provenance,'supplemental_review_fields':['specification','wholesale_price','supplier_binding','observed_at','effective_date','cost_semantics','material_mapping']}
    except SafeError:raise
    except Exception:raise SafeError('FS_DEVELOPMENT_EXPORT_INVALID') from None
