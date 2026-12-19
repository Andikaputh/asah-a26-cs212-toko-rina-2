/**
 * F.OS 26 — Store Operating Hours & DST-Safe IANA Timezone Service
 * 100% OFFLINE — Uses built-in Intl.DateTimeFormat with zero external APIs.
 * Covers Bagian B Points 11–12:
 *  11. Store operating hours (open/close time, weekdays, holidays) separate from device clock,
 *      plus scheduled open-days calculation for Dashboard Laba-Rugi.
 *  12. DST-safe IANA timezone handling (Northern & Southern hemispheres, spring-forward/fall-back safe).
 */

const STORAGE_KEY = 'fos26_store_hours_config';

export const SUPPORTED_TIMEZONES = [
  { id: 'auto', label: '🕒 Otomatis Ikut Perangkat' },
  { id: 'Asia/Jakarta', label: '🇮🇩 WIB (Asia/Jakarta — UTC+7)' },
  { id: 'Asia/Makassar', label: '🇮🇩 WITA (Asia/Makassar — UTC+8)' },
  { id: 'Asia/Jayapura', label: '🇮🇩 WIT (Asia/Jayapura — UTC+9)' },
  { id: 'Asia/Kuala_Lumpur', label: '🇲🇾 Malaysia (Asia/Kuala_Lumpur — UTC+8)' },
  { id: 'Asia/Singapore', label: '🇸🇬 Singapura (Asia/Singapore — UTC+8)' },
  { id: 'Asia/Bangkok', label: '🇹🇭 Thailand (Asia/Bangkok — UTC+7)' },
  { id: 'Asia/Riyadh', label: '🇸🇦 Arab Saudi (Asia/Riyadh — UTC+3)' },
  { id: 'Asia/Tokyo', label: '🇯🇵 Jepang (Asia/Tokyo — UTC+9)' },
  { id: 'Asia/Seoul', label: '🇰🇷 Korea Selatan (Asia/Seoul — UTC+9)' },
  { id: 'Asia/Shanghai', label: '🇨🇳 Tiongkok (Asia/Shanghai — UTC+8)' },
  { id: 'Europe/London', label: '🇬🇧 Inggris (Europe/London — GMT/BST DST)' },
  { id: 'Europe/Berlin', label: '🇩🇪 Jerman (Europe/Berlin — CET/CEST DST)' },
  { id: 'America/New_York', label: '🇺🇸 AS Timur (America/New_York — EST/EDT DST)' },
  { id: 'America/Los_Angeles', label: '🇺🇸 AS Barat (America/Los_Angeles — PST/PDT DST)' },
  { id: 'Australia/Sydney', label: '🇦🇺 Australia Timur (Australia/Sydney — AEST/AEDT DST)' },
];

export const DEFAULT_STORE_HOURS = {
  enabled: true,
  useScheduleForOpenDays: true,
  timeZone: 'Asia/Jakarta',
  openTime: '08:00',
  closeTime: '21:00',
  openWeekdays: [0, 1, 2, 3, 4, 5, 6], // 0=Min .. 6=Sab
  holidays: [],
};

let memoryFallback = null;

function readRaw() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(STORAGE_KEY);
    }
  } catch (_) {}
  return memoryFallback;
}

function writeRaw(val) {
  memoryFallback = val;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, val);
    }
  } catch (_) {}
}

export function resolveEffectiveTimeZone(tzOverride = null) {
  const cfgTz = tzOverride || getStoreHoursConfig().timeZone || 'auto';
  if (cfgTz && cfgTz !== 'auto') return cfgTz;
  try {
    const appTz = typeof window !== 'undefined' && window.appState?.posOptions?.appTimezone;
    if (appTz && appTz !== 'auto') return appTz;
  } catch (_) {}
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta';
  } catch (_) {
    return 'Asia/Jakarta';
  }
}

export function getStoreHoursConfig() {
  const raw = readRaw();
  if (!raw) return { ...DEFAULT_STORE_HOURS, openWeekdays: [...DEFAULT_STORE_HOURS.openWeekdays], holidays: [] };
  try {
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STORE_HOURS,
      ...parsed,
      openWeekdays: Array.isArray(parsed.openWeekdays) ? parsed.openWeekdays.map(Number) : [...DEFAULT_STORE_HOURS.openWeekdays],
      holidays: Array.isArray(parsed.holidays) ? parsed.holidays.map((s) => String(s).trim()).filter(Boolean) : [],
    };
  } catch (_) {
    return { ...DEFAULT_STORE_HOURS, openWeekdays: [...DEFAULT_STORE_HOURS.openWeekdays], holidays: [] };
  }
}

export function saveStoreHoursConfig(partial) {
  const current = getStoreHoursConfig();
  const next = {
    ...current,
    ...partial,
    openWeekdays: Array.isArray(partial?.openWeekdays) ? partial.openWeekdays.map(Number) : current.openWeekdays,
    holidays: Array.isArray(partial?.holidays) ? partial.holidays.map((s) => String(s).trim()).filter(Boolean) : current.holidays,
  };
  writeRaw(JSON.stringify(next));
  return next;
}

function extractNumericParts(date, timeZone) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = fmt.formatToParts(date);
  const map = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = Number(p.value);
  }
  // Normalize hour 24 -> 0 just in case an older ICU emits 24
  if (map.hour === 24) map.hour = 0;
  return map;
}

/**
 * Compute exact UTC offset in minutes for `dateInput` in `timeZone`.
 * Example: Asia/Jakarta -> +420; America/New_York winter -> -300, summer DST -> -240.
 */
export function getTimezoneOffsetMinutes(dateInput = new Date(), timeZone = 'Asia/Jakarta') {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return 0;

  const targetTz = timeZone === 'auto' ? resolveEffectiveTimeZone('auto') : timeZone;
  const tzParts = extractNumericParts(d, targetTz);
  const utcMsFromParts = Date.UTC(
    tzParts.year,
    tzParts.month - 1,
    tzParts.day,
    tzParts.hour,
    tzParts.minute,
    tzParts.second
  );
  const utcSecAligned = Math.floor(d.getTime() / 1000) * 1000;
  return Math.round((utcMsFromParts - utcSecAligned) / 60000);
}

/**
 * Detect whether Daylight Saving Time (DST) is active at `dateInput` in `timeZone`.
 * Works for both Northern and Southern hemispheres by comparing Jan 1 and Jul 1 offsets.
 */
export function isDstActive(dateInput = new Date(), timeZone = 'Asia/Jakarta') {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return false;

  const targetTz = timeZone === 'auto' ? resolveEffectiveTimeZone('auto') : timeZone;
  const year = d.getUTCFullYear();
  const janOffset = getTimezoneOffsetMinutes(new Date(Date.UTC(year, 0, 1, 12, 0, 0)), targetTz);
  const julOffset = getTimezoneOffsetMinutes(new Date(Date.UTC(year, 6, 1, 12, 0, 0)), targetTz);

  if (janOffset === julOffset) return false;
  const standardOffset = Math.min(janOffset, julOffset);
  const currentOffset = getTimezoneOffsetMinutes(d, targetTz);
  return currentOffset > standardOffset;
}

/**
 * Get store local calendar and clock parts independent of the host device's OS timezone.
 */
export function getStoreLocalParts(dateInput = new Date(), timeZone = null) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const targetTz = timeZone && timeZone !== 'auto' ? timeZone : resolveEffectiveTimeZone();
  const p = extractNumericParts(d, targetTz);
  const weekday = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay(); // 0=Sun..6=Sat
  const pad2 = (n) => String(n).padStart(2, '0');
  const ymd = `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
  const hhmm = `${pad2(p.hour)}:${pad2(p.minute)}`;
  const offsetMinutes = getTimezoneOffsetMinutes(d, targetTz);
  const dstActive = isDstActive(d, targetTz);

  return {
    year: p.year,
    month: p.month,
    day: p.day,
    weekday,
    hour: p.hour,
    minute: p.minute,
    second: p.second,
    ymd,
    hhmm,
    offsetMinutes,
    dstActive,
    timeZone: targetTz,
  };
}

export function formatUtcToStoreLocal(utcInput, timeZone = null, { hour12 = false, withSeconds = false } = {}) {
  const d = utcInput instanceof Date ? utcInput : new Date(utcInput);
  const parts = getStoreLocalParts(d, timeZone);
  const pad2 = (n) => String(n).padStart(2, '0');

  let timeFmt;
  if (hour12) {
    const ampm = parts.hour >= 12 ? 'PM' : 'AM';
    const h12 = parts.hour % 12 || 12;
    timeFmt = withSeconds
      ? `${pad2(h12)}:${pad2(parts.minute)}:${pad2(parts.second)} ${ampm}`
      : `${pad2(h12)}:${pad2(parts.minute)} ${ampm}`;
  } else {
    timeFmt = withSeconds
      ? `${pad2(parts.hour)}:${pad2(parts.minute)}:${pad2(parts.second)}`
      : `${pad2(parts.hour)}:${pad2(parts.minute)}`;
  }

  return {
    dateYmd: parts.ymd,
    timeFmt,
    offsetMinutes: parts.offsetMinutes,
    dstActive: parts.dstActive,
    timeZone: parts.timeZone,
  };
}

function toMinutesOfDay(hhmm) {
  const [h, m] = String(hhmm || '00:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Determine if the store is currently open using store operating hours & store timezone.
 */
export function isStoreOpenNow(dateInput = new Date(), overrideConfig = null) {
  const cfg = overrideConfig ? { ...getStoreHoursConfig(), ...overrideConfig } : getStoreHoursConfig();
  const tz = cfg.timeZone && cfg.timeZone !== 'auto' ? cfg.timeZone : resolveEffectiveTimeZone();
  const local = getStoreLocalParts(dateInput, tz);

  if (!cfg.enabled) {
    return {
      isOpen: true,
      reason: 'Jadwal operasional tidak dibatasi',
      localTime: local.hhmm,
      localDate: local.ymd,
      timeZone: local.timeZone,
      dstActive: local.dstActive,
    };
  }

  if (Array.isArray(cfg.holidays) && cfg.holidays.includes(local.ymd)) {
    return {
      isOpen: false,
      reason: `Tutup (Hari Libur: ${local.ymd})`,
      localTime: local.hhmm,
      localDate: local.ymd,
      timeZone: local.timeZone,
      dstActive: local.dstActive,
    };
  }

  const openMin = toMinutesOfDay(cfg.openTime);
  const closeMin = toMinutesOfDay(cfg.closeTime);
  const nowMin = local.hour * 60 + local.minute;
  const openDays = Array.isArray(cfg.openWeekdays) ? cfg.openWeekdays : [0, 1, 2, 3, 4, 5, 6];

  // Overnight shift (e.g. 18:00 -> 02:00)
  if (closeMin < openMin) {
    const prevWeekday = (local.weekday + 6) % 7;
    const isTodayShift = openDays.includes(local.weekday) && nowMin >= openMin;
    const isYesterdayCarryOver = openDays.includes(prevWeekday) && nowMin < closeMin;
    const isOpen = isTodayShift || isYesterdayCarryOver;
    return {
      isOpen,
      reason: isOpen ? `Buka (${cfg.openTime}–${cfg.closeTime})` : `Tutup di luar jam operasional (${cfg.openTime}–${cfg.closeTime})`,
      localTime: local.hhmm,
      localDate: local.ymd,
      timeZone: local.timeZone,
      dstActive: local.dstActive,
    };
  }

  if (!openDays.includes(local.weekday)) {
    return {
      isOpen: false,
      reason: 'Tutup (Hari libur mingguan toko)',
      localTime: local.hhmm,
      localDate: local.ymd,
      timeZone: local.timeZone,
      dstActive: local.dstActive,
    };
  }

  const isOpen = nowMin >= openMin && nowMin < closeMin;
  return {
    isOpen,
    reason: isOpen ? `Buka (${cfg.openTime}–${cfg.closeTime})` : `Tutup di luar jam operasional (${cfg.openTime}–${cfg.closeTime})`,
    localTime: local.hhmm,
    localDate: local.ymd,
    timeZone: local.timeZone,
    dstActive: local.dstActive,
  };
}

/**
 * Iterate calendar dates strictly in UTC (1 day = 86400000ms) so DST 23h/25h transitions
 * never skip or duplicate a calendar date.
 */
export function getScheduledOpenDaysList(startYmd, endYmd, overrideConfig = null) {
  if (!startYmd || !endYmd) return [];
  const cfg = overrideConfig ? { ...getStoreHoursConfig(), ...overrideConfig } : getStoreHoursConfig();
  const [sy, sm, sd] = String(startYmd).slice(0, 10).split('-').map(Number);
  const [ey, em, ed] = String(endYmd).slice(0, 10).split('-').map(Number);
  if (!sy || !sm || !sd || !ey || !em || !ed) return [];

  let curMs = Date.UTC(sy, sm - 1, sd);
  const endMs = Date.UTC(ey, em - 1, ed);
  if (curMs > endMs) return [];

  const openWeekdays = new Set(Array.isArray(cfg.openWeekdays) ? cfg.openWeekdays.map(Number) : [0, 1, 2, 3, 4, 5, 6]);
  const holidaySet = new Set(Array.isArray(cfg.holidays) ? cfg.holidays : []);
  const result = [];
  const pad2 = (n) => String(n).padStart(2, '0');
  let guard = 0;

  while (curMs <= endMs && guard < 3660) {
    const dt = new Date(curMs);
    const ymd = `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
    const weekday = dt.getUTCDay();
    if (openWeekdays.has(weekday) && !holidaySet.has(ymd)) {
      result.push(ymd);
    }
    curMs += 86400000;
    guard++;
  }

  return result;
}

export function countScheduledOpenDays(startYmd, endYmd, overrideConfig = null) {
  return getScheduledOpenDaysList(startYmd, endYmd, overrideConfig).length;
}

function formatOffsetLabel(offsetMinutes) {
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return m > 0 ? `UTC${sign}${h}:${String(m).padStart(2, '0')}` : `UTC${sign}${h}`;
}

export function mountStoreHoursDstPanel() {
  if (typeof document === 'undefined') return;
  const container = document.getElementById('store-hours-dst-panel');
  if (!container) return;

  const cfg = getStoreHoursConfig();
  const status = isStoreOpenNow(new Date(), cfg);
  const localParts = getStoreLocalParts(new Date(), cfg.timeZone);
  const dayNames = [
    { idx: 1, label: 'Sen' },
    { idx: 2, label: 'Sel' },
    { idx: 3, label: 'Rab' },
    { idx: 4, label: 'Kam' },
    { idx: 5, label: 'Jum' },
    { idx: 6, label: 'Sab' },
    { idx: 0, label: 'Min' },
  ];

  const tzOptions = SUPPORTED_TIMEZONES.map(
    (t) => `<option value="${t.id}" ${t.id === cfg.timeZone ? 'selected' : ''}>${t.label}</option>`
  ).join('');

  const dayCheckboxes = dayNames
    .map(
      (d) => `
      <label class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 cursor-pointer">
        <input type="checkbox" class="sh-weekday-cb accent-indigo-500" value="${d.idx}" ${cfg.openWeekdays.includes(d.idx) ? 'checked' : ''} />
        <span>${d.label}</span>
      </label>`
    )
    .join('');

  container.innerHTML = `
    <div class="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <h4 class="text-sm font-bold text-white flex items-center gap-2">
            <span>🕒</span> Jam Operasional Toko &amp; Zona Waktu (DST-Safe)
          </h4>
          <p class="text-[11px] text-slate-400">Jadwal buka-tutup terpisah dari jam perangkat, dipakai menghitung "Hari Buka" di Dashboard Laba-Rugi &amp; akurat untuk zona waktu DST.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2 text-[11px]">
          <span class="px-2.5 py-1 rounded-full font-bold ${status.isOpen ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'}">
            ${status.isOpen ? 'BUKA' : 'TUTUP'} • ${localParts.hhmm} (${formatOffsetLabel(localParts.offsetMinutes)})
          </span>
          <span class="px-2.5 py-1 rounded-full font-semibold ${localParts.dstActive ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30' : 'bg-slate-800 text-slate-300 border border-slate-700'}">
            ${localParts.dstActive ? 'DST Aktif (Musim Panas)' : 'Waktu Standar (Non-DST)'}
          </span>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div>
          <label class="block text-slate-300 font-semibold mb-1">Zona Waktu Resmi Toko (IANA)</label>
          <select id="sh-timezone-select" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white">
            ${tzOptions}
          </select>
        </div>
        <div>
          <label class="block text-slate-300 font-semibold mb-1">Jam Buka Toko</label>
          <input id="sh-open-time" type="time" value="${cfg.openTime}" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white" />
        </div>
        <div>
          <label class="block text-slate-300 font-semibold mb-1">Jam Tutup Toko</label>
          <input id="sh-close-time" type="time" value="${cfg.closeTime}" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white" />
        </div>
      </div>

      <div class="space-y-2 text-xs">
        <label class="block text-slate-300 font-semibold">Hari Buka Rutin Toko:</label>
        <div class="flex flex-wrap gap-2">${dayCheckboxes}</div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs items-center">
        <div>
          <label class="block text-slate-300 font-semibold mb-1">Tanggal Libur Khusus (YYYY-MM-DD, pisah koma)</label>
          <input id="sh-holidays-input" type="text" value="${(cfg.holidays || []).join(', ')}" placeholder="2026-12-25, 2027-01-01" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white" />
        </div>
        <div class="pt-4">
          <label class="flex items-center gap-2 cursor-pointer text-slate-200 font-semibold">
            <input type="checkbox" id="sh-use-schedule-cb" ${cfg.useScheduleForOpenDays ? 'checked' : ''} class="w-4 h-4 accent-indigo-500 rounded" />
            <span>Gunakan jadwal ini untuk menghitung Hari Buka di Dashboard Laba-Rugi</span>
          </label>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
        <span id="sh-save-feedback" class="text-[11px] text-slate-400"></span>
        <button id="sh-save-btn" type="button" class="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-4 py-2 rounded-lg cursor-pointer transition">
          Simpan Jam Operasional &amp; Zona Waktu
        </button>
      </div>
    </div>
  `;

  document.getElementById('sh-save-btn')?.addEventListener('click', () => {
    const selectedDays = Array.from(container.querySelectorAll('.sh-weekday-cb:checked')).map((cb) => Number(cb.value));
    const holidaysRaw = document.getElementById('sh-holidays-input')?.value || '';
    const holidays = holidaysRaw
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s));

    const nextCfg = saveStoreHoursConfig({
      timeZone: document.getElementById('sh-timezone-select')?.value || 'Asia/Jakarta',
      openTime: document.getElementById('sh-open-time')?.value || '08:00',
      closeTime: document.getElementById('sh-close-time')?.value || '21:00',
      openWeekdays: selectedDays,
      holidays,
      useScheduleForOpenDays: Boolean(document.getElementById('sh-use-schedule-cb')?.checked),
    });

    if (typeof window !== 'undefined' && typeof window.updateDashboardLabaRugi === 'function') {
      try {
        window.updateDashboardLabaRugi();
      } catch (_) {}
    }

    mountStoreHoursDstPanel();
    const fb = document.getElementById('sh-save-feedback');
    if (fb) {
      fb.textContent = `Tersimpan (${nextCfg.openTime}–${nextCfg.closeTime}, ${nextCfg.timeZone}).`;
      fb.className = 'text-[11px] text-emerald-400 font-semibold';
    }
  });
}

if (typeof window !== 'undefined') {
  window.StoreHoursTimezone = {
    SUPPORTED_TIMEZONES,
    DEFAULT_STORE_HOURS,
    getStoreHoursConfig,
    saveStoreHoursConfig,
    resolveEffectiveTimeZone,
    getTimezoneOffsetMinutes,
    isDstActive,
    getStoreLocalParts,
    formatUtcToStoreLocal,
    isStoreOpenNow,
    getScheduledOpenDaysList,
    countScheduledOpenDays,
    mountStoreHoursDstPanel,
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => setTimeout(mountStoreHoursDstPanel, 300));
    } else {
      setTimeout(mountStoreHoursDstPanel, 300);
    }
  }
}
