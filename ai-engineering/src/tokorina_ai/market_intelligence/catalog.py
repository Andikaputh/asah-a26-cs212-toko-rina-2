import json
from pathlib import Path

from .config import SafeError, Settings
from .schemas import Product


class Catalog:
    """Read-only, explicitly authorized export. Never opens the store database."""
    def __init__(self, cfg: Settings, fixture=False):
        self.mode = "synthetic_fixture" if fixture else "authorized_snapshot"
        self.snapshot_id = 'synthetic-catalogue-v1' if fixture else None
        self.snapshot_version = 'synthetic-v1' if fixture else None
        self.data_mode = 'synthetic_fixture' if fixture else 'actual_authorized'
        if fixture:
            path = Path(__file__).parent / "fixtures" / "synthetic_catalog.json"
        elif cfg.market_catalog_authorized and cfg.market_catalog_path:
            path = cfg.market_catalog_path
        else:
            raise SafeError("CATALOG_NOT_AUTHORIZED")
        try:
            if path.stat().st_size > 2_000_000:
                raise ValueError
            raw = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(raw,dict):
                from .snapshots import SnapshotLoader
                mode = cfg.market_snapshot_mode
                if mode is None and 'export_version' not in raw and raw.get('data_mode')=='actual_authorized':
                    # Phase 2 legacy v2 reader remains backward compatible. It is
                    # not a Phase 3A verified snapshot and gains no numeric policy.
                    from .contracts_v2 import CatalogueSnapshot
                    snapshot=CatalogueSnapshot.model_validate(raw)
                elif not mode or (mode=='synthetic_fixture' and not fixture):
                    raise ValueError('Explicit data mode required; no synthetic fallback')
                else:
                    snapshot=SnapshotLoader().load(path,authorized=cfg.market_catalog_authorized,
                        mode=mode,max_age_hours=cfg.market_catalog_max_age_hours)
                products=snapshot.products()
                self.snapshot_id,self.snapshot_version,self.data_mode=snapshot.snapshot_id,snapshot.snapshot_version,snapshot.data_mode
                self.mode='authorized_development_export' if mode=='authorized_development_export' else 'authorized_snapshot'
            else:products=[Product.model_validate(row) for row in raw]
            self.products = {p.id:p for p in products}
            if not self.products or len(products) != len(self.products) or len(products) > cfg.market_catalog_max_products:
                raise ValueError
        except Exception:
            raise SafeError("INVALID_CATALOG") from None

    def get(self, product_id):
        if product_id not in self.products:
            raise SafeError("UNKNOWN_PRODUCT")
        return self.products[product_id]

    def public(self):
        return [p.public() for p in self.products.values()]
