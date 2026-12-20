// Presentation warm-up only. The backend remains the authorization authority.
export const readRules = {
  "/api/health": "public",
  "/api/settings": "public",
  "/api/session": "self",
  "/api/rinainsight/session": "self",
  "/api/network/pairing-info": [
    "mat-p-antrean",
    "mat-p-kasir"
  ],
  "/api/users": "admin",
  "/api/items": "user",
  "/api/items/conversions/history": [
    "mat-s-pecah",
    "mat-s-mutasi",
    "mat-l-stok"
  ],
  "/api/customers": "user",
  "/api/suppliers": [
    "mat-m-supplier",
    "mat-b-daftar",
    "mat-b-input",
    "mat-b-hutang",
    "mat-b-bayar",
    "mat-b-retur",
    "mat-l-beli"
  ],
  "/api/warehouses": "user",
  "/api/warehouses/transfers/history": [
    "mat-s-transfer",
    "mat-s-lokasi",
    "mat-s-mutasi",
    "mat-l-stok"
  ],
  "/api/transactions": [
    "mat-p-daftar",
    "mat-p-kasir",
    "mat-p-piutang",
    "mat-p-bayar",
    "mat-p-retur",
    "mat-l-jual",
    "mat-d-omzet",
    "mat-d-laba"
  ],
  "/api/sales-orders/pending": [
    "mat-p-antrean"
  ],
  "/api/operations/purchases": [
    "mat-b-daftar",
    "mat-b-input",
    "mat-b-hutang",
    "mat-b-bayar",
    "mat-b-retur",
    "mat-l-beli"
  ],
  "/api/operations/debt-payments": [
    "mat-p-piutang",
    "mat-p-bayar",
    "mat-b-hutang",
    "mat-b-bayar",
    "mat-l-piutang",
    "mat-l-kas"
  ],
  "/api/operations/returns": [
    "mat-p-daftar",
    "mat-p-kasir",
    "mat-p-piutang",
    "mat-p-bayar",
    "mat-p-retur",
    "mat-l-jual",
    "mat-d-omzet",
    "mat-d-laba",
    "mat-b-daftar",
    "mat-b-input",
    "mat-b-hutang",
    "mat-b-bayar",
    "mat-b-retur",
    "mat-l-beli"
  ],
  "/api/operations/stock-opnames": [
    "mat-s-opname",
    "mat-s-mutasi",
    "mat-l-stok"
  ],
  "/api/operations/stock-adjustments": [
    "mat-s-keluar-masuk",
    "mat-s-mutasi",
    "mat-l-keluar-masuk"
  ],
  "/api/operations/cash-transfers": [
    "mat-d-mutasi",
    "mat-l-kas"
  ],
  "/api/reports/financial-summary": [
    "mat-d-laba"
  ],
  "/api/reports/daily-sales": [
    "mat-d-omzet",
    "mat-l-jual"
  ],
  "/api/reports/inventory-valuation": [
    "mat-m-hpp",
    "mat-s-mutasi-nilai"
  ],
  "/api/shifts": [
    "mat-a-log"
  ],
  "/api/database/info": "admin",
  "/api/database/backups": "admin",
  "/api/database/export": "admin"
};
export function canWarmupRead(user, granted, endpoint) {
  if (!user) return false;
  if (['admin','owner'].includes(user.role)) return true;
  const rule = readRules[endpoint.split('?')[0]];
  return rule === 'public' || rule === 'user' || Array.isArray(rule) && rule.some(p => granted.includes(p));
}
