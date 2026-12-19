/**
 * F.OS 26 — Localization, Regional Presets, Tax Profile, Tax ID, Phone & Cash Rounding Service
 * 100% OFFLINE — Zero external network/API dependencies.
 * Covers Bagian B Points 7–10:
 *   7. Tax Profile (PPN/SST/GST/VAT, inclusive/exclusive, receipt/invoice formatting)
 *   8. Country/Region Master Preset + Manual Overrides (currency, date, weekend, first day of week)
 *   9. Validated Business Tax ID (NPWP, SST, GST, etc.) & Country Phone Formatting
 *  10. Configurable Cash Rounding Rules per Country
 */

const STORAGE_KEY = 'fos26_regional_tax_config';

export const COUNTRY_PRESETS = {
  ID: {
    code: 'ID',
    name: 'Indonesia (ID)',
    currency: { code: 'IDR', symbol: 'Rp', position: 'prefix', thousandSep: '.', decimalSep: ',', decimals: 0 },
    tax: { enabled: false, name: 'PPN', rate: 11, mode: 'exclusive', receiptLabel: 'PPN 11%' },
    dateFormat: 'DD/MM/YYYY',
    weekendDays: [0, 6], // Minggu, Sabtu
    firstDayOfWeek: 1, // Senin
    phoneCode: '+62',
    taxIdLabel: 'NPWP (15/16 Digit)',
    taxIdPlaceholder: '01.234.567.8-901.000',
    taxIdPattern: /^\d{15,16}$/,
    cashRounding: { step: 100, mode: 'nearest' },
  },
  MY: {
    code: 'MY',
    name: 'Malaysia (MY)',
    currency: { code: 'MYR', symbol: 'RM', position: 'prefix', thousandSep: ',', decimalSep: '.', decimals: 2 },
    tax: { enabled: true, name: 'SST', rate: 8, mode: 'exclusive', receiptLabel: 'SST 8%' },
    dateFormat: 'DD/MM/YYYY',
    weekendDays: [0, 6],
    firstDayOfWeek: 1,
    phoneCode: '+60',
    taxIdLabel: 'SST Reg. No',
    taxIdPlaceholder: 'W10-1808-32000001',
    taxIdPattern: /^[A-Z]\d{2}-\d{4}-\d{8}$/i,
    cashRounding: { step: 0.05, mode: 'nearest' },
  },
  SG: {
    code: 'SG',
    name: 'Singapura (SG)',
    currency: { code: 'SGD', symbol: 'S$', position: 'prefix', thousandSep: ',', decimalSep: '.', decimals: 2 },
    tax: { enabled: true, name: 'GST', rate: 9, mode: 'inclusive', receiptLabel: 'Incl. GST 9%' },
    dateFormat: 'DD/MM/YYYY',
    weekendDays: [0, 6],
    firstDayOfWeek: 1,
    phoneCode: '+65',
    taxIdLabel: 'GST Reg. No / UEN',
    taxIdPlaceholder: 'M90362819X',
    taxIdPattern: /^[A-Z0-9]{9,10}$/i,
    cashRounding: { step: 0.05, mode: 'nearest' },
  },
  TH: {
    code: 'TH',
    name: 'Thailand (TH)',
    currency: { code: 'THB', symbol: '฿', position: 'prefix', thousandSep: ',', decimalSep: '.', decimals: 2 },
    tax: { enabled: true, name: 'VAT', rate: 7, mode: 'inclusive', receiptLabel: 'VAT 7%' },
    dateFormat: 'DD/MM/YYYY',
    weekendDays: [0, 6],
    firstDayOfWeek: 1,
    phoneCode: '+66',
    taxIdLabel: 'Tax ID (13 Digit)',
    taxIdPlaceholder: '0105556012345',
    taxIdPattern: /^\d{13}$/,
    cashRounding: { step: 0, mode: 'none' },
  },
  SA: {
    code: 'SA',
    name: 'Arab Saudi (SA)',
    currency: { code: 'SAR', symbol: '﷼', position: 'suffix', thousandSep: ',', decimalSep: '.', decimals: 2 },
    tax: { enabled: true, name: 'VAT', rate: 15, mode: 'exclusive', receiptLabel: 'VAT 15%' },
    dateFormat: 'DD/MM/YYYY',
    weekendDays: [5, 6], // Jumat, Sabtu (Timur Tengah)
    firstDayOfWeek: 0, // Minggu
    phoneCode: '+966',
    taxIdLabel: 'VAT Number (15 Digit)',
    taxIdPlaceholder: '300000000000003',
    taxIdPattern: /^3\d{13}3$/,
    cashRounding: { step: 0, mode: 'none' },
  },
  US: {
    code: 'US',
    name: 'Amerika Serikat (US)',
    currency: { code: 'USD', symbol: '$', position: 'prefix', thousandSep: ',', decimalSep: '.', decimals: 2 },
    tax: { enabled: true, name: 'Sales Tax', rate: 8.25, mode: 'exclusive', receiptLabel: 'Tax 8.25%' },
    dateFormat: 'MM/DD/YYYY',
    weekendDays: [0, 6],
    firstDayOfWeek: 0, // Minggu
    phoneCode: '+1',
    taxIdLabel: 'EIN (XX-XXXXXXX)',
    taxIdPlaceholder: '12-3456789',
    taxIdPattern: /^\d{2}-\d{7}$/,
    cashRounding: { step: 0, mode: 'none' },
  },
};

let memoryStorageFallback = null;

function readStorageRaw() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(STORAGE_KEY);
    }
  } catch (_) {}
  return memoryStorageFallback;
}

function writeStorageRaw(val) {
  memoryStorageFallback = val;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, val);
    }
  } catch (_) {}
}

function buildDefaultConfig(countryCode = 'ID') {
  const preset = COUNTRY_PRESETS[countryCode] || COUNTRY_PRESETS.ID;
  return {
    countryCode: preset.code,
    manualOverride: false,
    currency: { ...preset.currency },
    tax: { ...preset.tax },
    dateFormat: preset.dateFormat,
    weekendDays: [...preset.weekendDays],
    firstDayOfWeek: preset.firstDayOfWeek,
    phoneCode: preset.phoneCode,
    storeTaxId: '',
    storePhone: '',
    cashRounding: { ...preset.cashRounding },
  };
}

export function getRegionalConfig() {
  const raw = readStorageRaw();
  if (!raw) return buildDefaultConfig('ID');
  try {
    const parsed = JSON.parse(raw);
    const base = buildDefaultConfig(parsed.countryCode || 'ID');
    return {
      ...base,
      ...parsed,
      currency: { ...base.currency, ...(parsed.currency || {}) },
      tax: { ...base.tax, ...(parsed.tax || {}) },
      cashRounding: { ...base.cashRounding, ...(parsed.cashRounding || {}) },
      weekendDays: Array.isArray(parsed.weekendDays) ? parsed.weekendDays : base.weekendDays,
    };
  } catch (_) {
    return buildDefaultConfig('ID');
  }
}

export function saveRegionalConfig(nextConfig) {
  const merged = {
    ...getRegionalConfig(),
    ...nextConfig,
    currency: { ...getRegionalConfig().currency, ...(nextConfig.currency || {}) },
    tax: { ...getRegionalConfig().tax, ...(nextConfig.tax || {}) },
    cashRounding: { ...getRegionalConfig().cashRounding, ...(nextConfig.cashRounding || {}) },
  };
  writeStorageRaw(JSON.stringify(merged));
  return merged;
}

export function applyCountryPreset(countryCode) {
  const current = getRegionalConfig();
  const next = buildDefaultConfig(countryCode);
  next.storeTaxId = current.storeTaxId || '';
  next.storePhone = current.storePhone || '';
  return saveRegionalConfig(next);
}

/**
 * Calculate tax for a given amount.
 * Supports both exclusive (subtotal + tax = total) and inclusive (tax is inside total).
 */
export function calculateTax(amount, overrideConfig = null) {
  const cfg = overrideConfig ? { ...getRegionalConfig(), ...overrideConfig } : getRegionalConfig();
  const taxCfg = cfg.tax || { enabled: false, name: 'PPN', rate: 0, mode: 'exclusive' };
  const numericAmount = Number(amount) || 0;

  if (!taxCfg.enabled || !taxCfg.rate || taxCfg.rate <= 0 || numericAmount <= 0) {
    return {
      subtotal: numericAmount,
      taxAmount: 0,
      total: numericAmount,
      taxName: taxCfg.name || '',
      taxRate: 0,
      mode: taxCfg.mode || 'exclusive',
      enabled: false,
    };
  }

  const rate = Number(taxCfg.rate);
  const decimals = cfg.currency && typeof cfg.currency.decimals === 'number' ? cfg.currency.decimals : 0;
  const factor = Math.pow(10, decimals);

  if (taxCfg.mode === 'inclusive') {
    const rawTax = (numericAmount * rate) / (100 + rate);
    const taxAmount = Math.round(rawTax * factor) / factor;
    const subtotal = Math.round((numericAmount - taxAmount) * factor) / factor;
    return {
      subtotal,
      taxAmount,
      total: numericAmount,
      taxName: taxCfg.name,
      taxRate: rate,
      mode: 'inclusive',
      enabled: true,
    };
  }

  // exclusive
  const rawTax = (numericAmount * rate) / 100;
  const taxAmount = Math.round(rawTax * factor) / factor;
  const total = Math.round((numericAmount + taxAmount) * factor) / factor;
  return {
    subtotal: numericAmount,
    taxAmount,
    total,
    taxName: taxCfg.name,
    taxRate: rate,
    mode: 'exclusive',
    enabled: true,
  };
}

/**
 * Round cash amount according to country cash rounding rule (e.g. nearest 100 IDR or 0.05 MYR/SGD).
 */
export function roundCashAmount(amount, overrideConfig = null) {
  const cfg = overrideConfig ? { ...getRegionalConfig(), ...overrideConfig } : getRegionalConfig();
  const rule = cfg.cashRounding || { step: 0, mode: 'none' };
  const numericAmount = Number(amount) || 0;
  const step = Number(rule.step) || 0;
  const mode = rule.mode || 'none';

  if (step <= 0 || mode === 'none') {
    return { original: numericAmount, rounded: numericAmount, diff: 0, step: 0, mode: 'none' };
  }

  let rounded;
  if (mode === 'down') {
    rounded = Math.floor(numericAmount / step) * step;
  } else if (mode === 'up') {
    rounded = Math.ceil(numericAmount / step) * step;
  } else {
    rounded = Math.round(numericAmount / step) * step;
  }
  // avoid IEEE 754 floating point noise (e.g. 10.050000000000001)
  rounded = Math.round(rounded * 100) / 100;
  const diff = Math.round((rounded - numericAmount) * 100) / 100;

  return { original: numericAmount, rounded, diff, step, mode };
}

/**
 * Validate business Tax ID format per country preset (NPWP, SST, GST, VAT, EIN).
 */
export function validateTaxId(taxId, countryCode = null) {
  const cfg = getRegionalConfig();
  const code = countryCode || cfg.countryCode || 'ID';
  const preset = COUNTRY_PRESETS[code] || COUNTRY_PRESETS.ID;
  const raw = String(taxId || '').trim();

  if (!raw) {
    return { valid: true, empty: true, formatted: '', label: preset.taxIdLabel, message: 'Opsional (belum diisi)' };
  }

  let normalized = raw;
  if (code === 'ID' || code === 'TH') {
    // Strip dots/hyphens/spaces for digit-only Tax IDs (NPWP / Thailand 13-digit)
    normalized = raw.replace(/[\s.\-]/g, '');
  }

  const valid = preset.taxIdPattern.test(normalized);
  return {
    valid,
    empty: false,
    formatted: raw,
    label: preset.taxIdLabel,
    message: valid
      ? `Valid (${preset.taxIdLabel})`
      : `Format tidak sesuai ${preset.taxIdLabel}. Contoh: ${preset.taxIdPlaceholder}`,
  };
}

/**
 * Format and validate phone number using selected country dial code.
 */
export function formatPhoneByCountry(phone, countryCode = null) {
  const cfg = getRegionalConfig();
  const code = countryCode || cfg.countryCode || 'ID';
  const preset = COUNTRY_PRESETS[code] || COUNTRY_PRESETS.ID;
  const dialCode = preset.phoneCode || '+62';
  const raw = String(phone || '').trim();

  if (!raw) {
    return { valid: true, empty: true, formatted: '', e164: '', dialCode };
  }

  let digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) {
    const rest = digits.slice(1).replace(/\D/g, '');
    return {
      valid: rest.length >= 7 && rest.length <= 15,
      empty: false,
      formatted: `+${rest}`,
      e164: `+${rest}`,
      dialCode,
    };
  }

  digits = digits.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  const dialDigits = dialCode.replace('+', '');
  if (digits.startsWith(dialDigits)) {
    digits = digits.slice(dialDigits.length);
  }

  const e164 = `${dialCode}${digits}`;
  const valid = digits.length >= 6 && digits.length <= 13;
  return {
    valid,
    empty: false,
    formatted: `${dialCode} ${digits}`,
    e164,
    dialCode,
  };
}

/**
 * Format date according to regional preference (DD/MM/YYYY vs MM/DD/YYYY).
 */
export function formatDateByRegion(dateInput, overrideConfig = null) {
  const cfg = overrideConfig ? { ...getRegionalConfig(), ...overrideConfig } : getRegionalConfig();
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput || '');

  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();

  if (cfg.dateFormat === 'MM/DD/YYYY') {
    return `${mm}/${dd}/${yyyy}`;
  }
  return `${dd}/${mm}/${yyyy}`;
}

export function formatReceiptTaxSummary(amount, overrideConfig = null) {
  const cfg = overrideConfig ? { ...getRegionalConfig(), ...overrideConfig } : getRegionalConfig();
  const taxResult = calculateTax(amount, cfg);
  if (!taxResult.enabled) return '';
  const sym = cfg.currency?.symbol || 'Rp';
  const label = cfg.tax?.receiptLabel || `${taxResult.taxName} ${taxResult.taxRate}%`;
  return `${label}: ${sym} ${taxResult.taxAmount.toLocaleString('id-ID')}`;
}

/**
 * Mount interactive Country/Region & Tax Profile UI inside PengaturanTab (#regional-country-tax-panel).
 */
export function mountRegionalCountryTaxPanel() {
  if (typeof document === 'undefined') return;
  const container = document.getElementById('regional-country-tax-panel');
  if (!container) return;

  const cfg = getRegionalConfig();
  const preset = COUNTRY_PRESETS[cfg.countryCode] || COUNTRY_PRESETS.ID;
  const taxIdStatus = validateTaxId(cfg.storeTaxId, cfg.countryCode);

  const countryOptions = Object.values(COUNTRY_PRESETS)
    .map(
      (p) =>
        `<option value="${p.code}" ${p.code === cfg.countryCode ? 'selected' : ''}>${p.name} — ${p.currency.symbol} (${p.tax.name} ${p.tax.rate}%)</option>`
    )
    .join('');

  container.innerHTML = `
    <div class="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <h4 class="text-sm font-bold text-white flex items-center gap-2">
            <span>🌍</span> Negara/Wilayah Toko, Profil Pajak &amp; Pembulatan Tunai (Offline)
          </h4>
          <p class="text-[11px] text-slate-400">Mengatur preset pajak, mata uang, format tanggal, akhir pekan, hari pertama minggu, ID pajak bisnis, dan pembulatan kasir.</p>
        </div>
        <span class="text-[10px] px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold">
          100% Offline Ready
        </span>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        <div>
          <label class="block text-slate-300 font-semibold mb-1">Negara / Wilayah Toko</label>
          <select id="reg-country-select" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white">
            ${countryOptions}
          </select>
        </div>

        <div>
          <label class="block text-slate-300 font-semibold mb-1">Format Tanggal</label>
          <select id="reg-date-format" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white">
            <option value="DD/MM/YYYY" ${cfg.dateFormat === 'DD/MM/YYYY' ? 'selected' : ''}>DD/MM/YYYY (31/12/2026)</option>
            <option value="MM/DD/YYYY" ${cfg.dateFormat === 'MM/DD/YYYY' ? 'selected' : ''}>MM/DD/YYYY (12/31/2026)</option>
          </select>
        </div>

        <div>
          <label class="block text-slate-300 font-semibold mb-1">Hari Pertama Minggu &amp; Akhir Pekan</label>
          <select id="reg-week-rule" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white">
            <option value="1|0,6" ${cfg.firstDayOfWeek === 1 ? 'selected' : ''}>Mulai Senin • Libur Sabtu-Minggu</option>
            <option value="0|5,6" ${cfg.firstDayOfWeek === 0 && (cfg.weekendDays || []).includes(5) ? 'selected' : ''}>Mulai Minggu • Libur Jumat-Sabtu (Timur Tengah)</option>
            <option value="0|0,6" ${cfg.firstDayOfWeek === 0 && !(cfg.weekendDays || []).includes(5) ? 'selected' : ''}>Mulai Minggu • Libur Sabtu-Minggu (US)</option>
          </select>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs border-t border-slate-800/80 pt-3">
        <div class="flex items-center gap-2 pt-4">
          <input type="checkbox" id="reg-tax-enabled" ${cfg.tax?.enabled ? 'checked' : ''} class="w-4 h-4 rounded accent-emerald-500" />
          <label for="reg-tax-enabled" class="text-slate-200 font-semibold cursor-pointer">Aktifkan Pajak Struk</label>
        </div>
        <div>
          <label class="block text-slate-300 font-semibold mb-1">Nama Pajak (PPN/SST/GST/VAT)</label>
          <input id="reg-tax-name" type="text" value="${cfg.tax?.name || 'PPN'}" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white" />
        </div>
        <div>
          <label class="block text-slate-300 font-semibold mb-1">Tarif Pajak (%)</label>
          <input id="reg-tax-rate" type="number" step="0.01" min="0" max="100" value="${cfg.tax?.rate ?? 11}" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white" />
        </div>
        <div>
          <label class="block text-slate-300 font-semibold mb-1">Mode Hitung Pajak</label>
          <select id="reg-tax-mode" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white">
            <option value="exclusive" ${cfg.tax?.mode !== 'inclusive' ? 'selected' : ''}>Exclusive (Harga + Pajak)</option>
            <option value="inclusive" ${cfg.tax?.mode === 'inclusive' ? 'selected' : ''}>Inclusive (Sudah Termasuk Pajak)</option>
          </select>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs border-t border-slate-800/80 pt-3">
        <div>
          <label class="block text-slate-300 font-semibold mb-1">${preset.taxIdLabel}</label>
          <input id="reg-store-tax-id" type="text" value="${cfg.storeTaxId || ''}" placeholder="${preset.taxIdPlaceholder}" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white" />
          <p id="reg-tax-id-hint" class="mt-1 text-[10px] ${taxIdStatus.valid ? 'text-emerald-400' : 'text-amber-400'}">${taxIdStatus.message}</p>
        </div>
        <div>
          <label class="block text-slate-300 font-semibold mb-1">Telepon Toko (${cfg.phoneCode})</label>
          <input id="reg-store-phone" type="text" value="${cfg.storePhone || ''}" placeholder="${cfg.phoneCode} 812..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white" />
        </div>
        <div>
          <label class="block text-slate-300 font-semibold mb-1">Pembulatan Uang Tunai</label>
          <div class="flex gap-2">
            <select id="reg-rounding-step" class="w-1/2 bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-white">
              <option value="0" ${Number(cfg.cashRounding?.step) === 0 ? 'selected' : ''}>Tanpa Bulat</option>
              <option value="0.05" ${Number(cfg.cashRounding?.step) === 0.05 ? 'selected' : ''}>0.05 (MY/SG)</option>
              <option value="100" ${Number(cfg.cashRounding?.step) === 100 ? 'selected' : ''}>Kelipatan 100</option>
              <option value="500" ${Number(cfg.cashRounding?.step) === 500 ? 'selected' : ''}>Kelipatan 500</option>
              <option value="1000" ${Number(cfg.cashRounding?.step) === 1000 ? 'selected' : ''}>Kelipatan 1000</option>
            </select>
            <select id="reg-rounding-mode" class="w-1/2 bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 text-white">
              <option value="nearest" ${cfg.cashRounding?.mode === 'nearest' ? 'selected' : ''}>Terdekat</option>
              <option value="down" ${cfg.cashRounding?.mode === 'down' ? 'selected' : ''}>Ke Bawah</option>
              <option value="up" ${cfg.cashRounding?.mode === 'up' ? 'selected' : ''}>Ke Atas</option>
            </select>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
        <span id="reg-save-feedback" class="text-[11px] text-slate-400"></span>
        <button id="reg-save-btn" type="button" class="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-4 py-2 rounded-lg cursor-pointer transition">
          Terapkan Wilayah &amp; Profil Pajak
        </button>
      </div>
    </div>
  `;

  const countrySelect = document.getElementById('reg-country-select');
  const taxIdInput = document.getElementById('reg-store-tax-id');
  const taxIdHint = document.getElementById('reg-tax-id-hint');
  const saveBtn = document.getElementById('reg-save-btn');
  const feedback = document.getElementById('reg-save-feedback');

  countrySelect?.addEventListener('change', (e) => {
    applyCountryPreset(e.target.value);
    mountRegionalCountryTaxPanel();
  });

  taxIdInput?.addEventListener('input', (e) => {
    const res = validateTaxId(e.target.value, countrySelect?.value || cfg.countryCode);
    if (taxIdHint) {
      taxIdHint.textContent = res.message;
      taxIdHint.className = `mt-1 text-[10px] ${res.valid ? 'text-emerald-400' : 'text-amber-400'}`;
    }
  });

  saveBtn?.addEventListener('click', () => {
    const weekRuleVal = document.getElementById('reg-week-rule')?.value || '1|0,6';
    const [firstDayStr, weekendStr] = weekRuleVal.split('|');
    const taxName = document.getElementById('reg-tax-name')?.value?.trim() || 'PPN';
    const taxRate = Number(document.getElementById('reg-tax-rate')?.value || 0);
    const taxMode = document.getElementById('reg-tax-mode')?.value || 'exclusive';
    const taxEnabled = Boolean(document.getElementById('reg-tax-enabled')?.checked);

    saveRegionalConfig({
      countryCode: countrySelect?.value || cfg.countryCode,
      manualOverride: true,
      dateFormat: document.getElementById('reg-date-format')?.value || 'DD/MM/YYYY',
      firstDayOfWeek: Number(firstDayStr),
      weekendDays: weekendStr.split(',').map(Number),
      storeTaxId: taxIdInput?.value?.trim() || '',
      storePhone: document.getElementById('reg-store-phone')?.value?.trim() || '',
      tax: {
        enabled: taxEnabled,
        name: taxName,
        rate: taxRate,
        mode: taxMode,
        receiptLabel: `${taxName} ${taxRate}%`,
      },
      cashRounding: {
        step: Number(document.getElementById('reg-rounding-step')?.value || 0),
        mode: document.getElementById('reg-rounding-mode')?.value || 'nearest',
      },
    });
    if (feedback) {
      feedback.textContent = 'Pengaturan wilayah & pajak tersimpan secara lokal.';
      feedback.className = 'text-[11px] text-emerald-400 font-semibold';
    }
  });
}

if (typeof window !== 'undefined') {
  window.LocalizationTax = {
    COUNTRY_PRESETS,
    getRegionalConfig,
    saveRegionalConfig,
    applyCountryPreset,
    calculateTax,
    roundCashAmount,
    validateTaxId,
    formatPhoneByCountry,
    formatDateByRegion,
    formatReceiptTaxSummary,
    mountRegionalCountryTaxPanel,
  };
  window.formatReceiptTaxSummary = formatReceiptTaxSummary;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => setTimeout(mountRegionalCountryTaxPanel, 300));
    } else {
      setTimeout(mountRegionalCountryTaxPanel, 300);
    }
  }
}
