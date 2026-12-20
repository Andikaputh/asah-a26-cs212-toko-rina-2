/**
 * licenseGateService.js
 * Sistem Aktivasi Lisensi F.OS 26 (v1.1.5)
 * - Terkunci per ID Perangkat fisik (ANDROID_ID di Android / deterministic cross-browser hardware seed di Web)
 * - Sinkronisasi otomatis antar browser pada perangkat fisik yang sama via server registry (/api/license/*)
 * - Tetap berjalan 100% offline dengan pure-JS SHA-256
 * - TIDAK mengubah skema database SQLite (pos_tokorina2.sqlite 100% utuh)
 */

import { resolveFrontendApiBase } from './apiClient.js';

export const APP_VERSION = 'v1.1.5';

const LIC_SECRET = 'FPOS26#FAJRAL!RINA2@OFFLINE_LIC_2026';
const STORAGE_LIC_KEY = 'fpos26_license_key_v1';
const STORAGE_DEV_FALLBACK = 'fpos26_device_seed_v1';
const STORAGE_LAST_DATE = 'fpos26_license_last_date_v1';
const STORAGE_LAST_EPOCH = 'fpos26_license_last_epoch_v1';
const STORAGE_TRIAL_USED = 'fpos26_trial_used_v1';
const TRIAL_DURATION_HOURS = 6;

function hasUsedTrialLocally(deviceId) {
  try {
    const raw = localStorage.getItem(STORAGE_TRIAL_USED) || '';
    if (!raw) return false;
    const list = JSON.parse(raw);
    return Array.isArray(list) && list.includes(String(deviceId || '').toUpperCase().trim());
  } catch (_) {
    return false;
  }
}

function markTrialUsedLocally(deviceId) {
  const norm = String(deviceId || '').toUpperCase().trim();
  if (!norm) return;
  try {
    const raw = localStorage.getItem(STORAGE_TRIAL_USED) || '[]';
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : [];
    if (!list.includes(norm)) {
      list.push(norm);
      localStorage.setItem(STORAGE_TRIAL_USED, JSON.stringify(list));
    }
  } catch (_) {
    try {
      localStorage.setItem(STORAGE_TRIAL_USED, JSON.stringify([norm]));
    } catch (__) {}
  }
}

function formatRemainingHms(ms) {
  const totalSec = Math.max(0, Math.floor(Number(ms || 0) / 1000));
  const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function generateOfflineTrialKey(deviceId) {
  const expSec = String(Math.floor(Date.now() / 1000) + TRIAL_DURATION_HOURS * 3600);
  const sig = computeSignature(deviceId, `TRIAL-${expSec}`);
  return `FP26-TRIAL-${expSec}-${sig.slice(0, 4)}-${sig.slice(4, 8)}`;
}

// Pure-JS SHA-256 (sinkron, 100% offline, tidak bergantung crypto.subtle)
function sha256Hex(ascii) {
  function rightRotate(value, amount) {
    return (value >>> amount) | (value << (32 - amount));
  }
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = '';
  const words = [];
  const asciiBitLength = ascii.length * 8;
  const hash = [];
  const k = [];
  let primeCounter = 0;
  const isComposite = {};

  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  ascii += '\x80';
  while ((ascii.length % 64) - 56) ascii += '\x00';
  for (let i = 0; i < ascii.length; i++) {
    const j = ascii.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15], w2 = w[i - 2];
      const a = hash[0], e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash[7] = hash[6];
      hash[6] = hash[5];
      hash[5] = hash[4];
      hash[4] = (hash[3] + temp1) | 0;
      hash[3] = hash[2];
      hash[2] = hash[1];
      hash[1] = hash[0];
      hash[0] = (temp1 + temp2) | 0;
    }
    for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result.toUpperCase();
}

function getTodayYmdNum() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return parseInt(`${y}${m}${d}`, 10);
}

function getNowYmdHmNum() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return parseInt(`${y}${m}${d}${hh}${mm}`, 10);
}

function formatYmdToDmy(ymdStr) {
  const s = String(ymdStr || '');
  if (/^\d{12}$/.test(s)) {
    return `${s.slice(6, 8)}/${s.slice(4, 6)}/${s.slice(0, 4)} ${s.slice(8, 10)}:${s.slice(10, 12)}`;
  }
  if (!/^\d{8}$/.test(s)) return s || '-';
  return `${s.slice(6, 8)}/${s.slice(4, 6)}/${s.slice(0, 4)}`;
}

function formatDeviceIdFromSeed(rawSeed) {
  const h = sha256Hex(`${rawSeed}|DEV|FPOS26`).slice(0, 8);
  return `FP26-${h.slice(0, 4)}-${h.slice(4, 8)}`;
}

function computeWebHardwareSeed() {
  try {
    const platRaw = String(
      (navigator.userAgentData && navigator.userAgentData.platform) ||
      navigator.platform ||
      navigator.userAgent ||
      ''
    ).toLowerCase();
    let osFamily = 'OTHER';
    if (platRaw.includes('win')) osFamily = 'WIN';
    else if (platRaw.includes('android')) osFamily = 'ANDROID';
    else if (platRaw.includes('iphone') || platRaw.includes('ipad') || platRaw.includes('ios')) osFamily = 'IOS';
    else if (platRaw.includes('mac')) osFamily = 'MAC';
    else if (platRaw.includes('linux')) osFamily = 'LINUX';

    const sw = Number(typeof screen !== 'undefined' ? screen.width : 0) || 0;
    const sh = Number(typeof screen !== 'undefined' ? screen.height : 0) || 0;
    const screenMax = Math.max(sw, sh);
    const screenMin = Math.min(sw, sh);
    const colorDepth = Number(typeof screen !== 'undefined' ? screen.colorDepth : 24) || 24;
    const cpuCores = Number(navigator.hardwareConcurrency) || 0;
    let tz = '';
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch (_) {}
    if (!tz) tz = String(new Date().getTimezoneOffset());
    const touchClass = (Number(navigator.maxTouchPoints) || 0) > 0 ? 'TOUCH' : 'DESKTOP';

    return `WEBHW|${osFamily}|${screenMax}x${screenMin}|${colorDepth}|${cpuCores}|${tz}|${touchClass}`;
  } catch (_) {
    return 'WEBHW|LOCAL-DEFAULT';
  }
}

export function getDeviceId() {
  let rawId = '';
  try {
    if (window.AndroidLicense && typeof window.AndroidLicense.getDeviceId === 'function') {
      rawId = String(window.AndroidLicense.getDeviceId() || '').trim();
    }
  } catch (_) {}

  if (!rawId) {
    rawId = computeWebHardwareSeed();
  }

  return formatDeviceIdFromSeed(rawId);
}

function getLicenseApiUrl(path) {
  const base = String(resolveFrontendApiBase() || '').replace(/\/+$/, '');
  return base ? `${base}${path}` : path;
}

async function syncLicenseFromServer(deviceId) {
  if (!deviceId) return { valid: false, deviceId, reason: '' };
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 2500) : null;
  try {
    const url = getLicenseApiUrl(`/api/license/status?device_id=${encodeURIComponent(deviceId)}&_t=${Date.now()}`);
    const resp = await fetch(url, {
      method: 'GET',
      headers: { 'Cache-Control': 'no-store' },
      signal: ctrl ? ctrl.signal : undefined,
    });
    if (!resp.ok) return { valid: false, deviceId, reason: '' };
    const data = await resp.json();
    if (data && data.trial_used) {
      markTrialUsedLocally(deviceId);
    }
    if (!data || !data.activated || !data.license_key) {
      return { valid: false, deviceId, trialUsed: Boolean(data && data.trial_used), reason: '' };
    }
    const serverKey = String(data.license_key || '').toUpperCase().replace(/\s+/g, '').trim();
    const check = validateLicenseKey(serverKey, deviceId);
    if (!check.valid) {
      if (check.trialExpired) {
        markTrialUsedLocally(deviceId);
        try {
          localStorage.setItem(STORAGE_LIC_KEY, serverKey);
        } catch (_) {}
      }
      return { ...check, deviceId };
    }

    if (check.mode === 'TRIAL') {
      markTrialUsedLocally(deviceId);
    }
    try {
      localStorage.setItem(STORAGE_LIC_KEY, serverKey);
      localStorage.setItem(STORAGE_LAST_DATE, String(getNowYmdHmNum()));
      localStorage.setItem(STORAGE_LAST_EPOCH, String(Date.now()));
    } catch (_) {}

    const overlay = document.getElementById('fpos26-license-gate');
    if (overlay) overlay.remove();

    const fullStatus = { ...check, deviceId, key: serverKey, syncedFromServer: true };
    updateLicenseBadges(fullStatus);
    return fullStatus;
  } catch (_) {
    return { valid: false, deviceId, reason: '' };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function registerLicenseToServer(deviceId, licenseKey) {
  if (!deviceId || !licenseKey) return;
  try {
    const url = getLicenseApiUrl('/api/license/activate');
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device_id: deviceId, license_key: licenseKey }),
    }).catch(() => {});
  } catch (_) {}
}

function computeSignature(deviceId, scope) {
  return sha256Hex(`${String(deviceId).toUpperCase().trim()}|${String(scope).toUpperCase().trim()}|${LIC_SECRET}`).slice(0, 8);
}

export function validateLicenseKey(rawKey, deviceId = getDeviceId()) {
  const cleaned = String(rawKey || '').toUpperCase().replace(/\s+/g, '').trim();
  if (!cleaned) return { valid: false, reason: 'Kode aktivasi belum diisi.' };

  // Format 1: LIFETIME -> FP26-LIFE-XXXX-XXXX
  const lifeMatch = cleaned.match(/^FP26-LIFE-([A-F0-9]{4})-([A-F0-9]{4})$/);
  if (lifeMatch) {
    const providedSig = lifeMatch[1] + lifeMatch[2];
    const expectedSig = computeSignature(deviceId, 'LIFETIME');
    if (providedSig === expectedSig) {
      return { valid: true, mode: 'LIFETIME', label: 'Lisensi Lifetime (Selamanya)', expiry: null };
    }
    return { valid: false, reason: 'Kode aktivasi tidak cocok dengan ID Perangkat ini.' };
  }

  // Format 2: BERJANGKA (Tanggal YYYYMMDD atau Tanggal+JamMenit YYYYMMDDHHMM)
  const expMatch = cleaned.match(/^FP26-(\d{8}|\d{12})-([A-F0-9]{4})-([A-F0-9]{4})$/);
  if (expMatch) {
    const expToken = expMatch[1];
    const isMinuteLevel = expToken.length === 12;
    const providedSig = expMatch[2] + expMatch[3];
    const expectedSig = computeSignature(deviceId, expToken);
    if (providedSig !== expectedSig) {
      return { valid: false, reason: 'Kode aktivasi tidak valid atau bukan untuk perangkat ini.' };
    }
    const nowNum = isMinuteLevel ? getNowYmdHmNum() : getTodayYmdNum();
    let lastSeenNum = 0;
    let clockTampered = false;
    try {
      const rawLast = parseInt(localStorage.getItem(STORAGE_LAST_DATE) || '0', 10) || 0;
      const lastEpoch = parseInt(localStorage.getItem(STORAGE_LAST_EPOCH) || '0', 10) || 0;
      // Deteksi manipulasi jam: jika jam perangkat dimundurkan > 10 menit dari sesi terakhir
      if (lastEpoch > 0 && (Date.now() + 10 * 60 * 1000) < lastEpoch) {
        clockTampered = true;
      }
      // Normalisasi panjang digit untuk perbandingan anti-mundur jam
      if (isMinuteLevel) {
        lastSeenNum = rawLast > 99999999 ? rawLast : (rawLast * 10000);
      } else {
        lastSeenNum = rawLast > 99999999 ? Math.floor(rawLast / 10000) : rawLast;
      }
    } catch (_) {}
    if (clockTampered) {
      return {
        valid: false,
        tampered: true,
        expiry: expToken,
        reason: '⚠️ Terdeteksi manipulasi tanggal/jam perangkat! Kembalikan tanggal & jam perangkat ke waktu sebenarnya untuk membuka kembali aplikasi.'
      };
    }
    const effectiveNow = Math.max(nowNum, lastSeenNum);
    const expNum = parseInt(expToken, 10);
    if (effectiveNow > expNum) {
      return {
        valid: false,
        expired: true,
        expiry: expToken,
        reason: `Masa aktif lisensi berakhir pada ${formatYmdToDmy(expToken)}. Data toko & database SQLite Anda tetap 100% aman — masukkan kode perpanjangan dari Admin.`
      };
    }
    return {
      valid: true,
      mode: 'TIMED',
      expiry: expToken,
      label: `Aktif s/d ${formatYmdToDmy(expToken)}`
    };
  }

  // Format 3: TRIAL 6 Jam -> FP26-TRIAL-{expSec}-XXXX-XXXX
  const trialMatch = cleaned.match(/^FP26-TRIAL-(\d{10})-([A-F0-9]{4})-([A-F0-9]{4})$/);
  if (trialMatch) {
    const expSec = trialMatch[1];
    const providedSig = trialMatch[2] + trialMatch[3];
    const expectedSig = computeSignature(deviceId, `TRIAL-${expSec}`);
    if (providedSig !== expectedSig) {
      return { valid: false, reason: 'Kode uji coba tidak valid atau bukan untuk perangkat ini.' };
    }
    let lastEpoch = 0;
    let clockTampered = false;
    try {
      lastEpoch = parseInt(localStorage.getItem(STORAGE_LAST_EPOCH) || '0', 10) || 0;
      if (lastEpoch > 0 && Date.now() + 10 * 60 * 1000 < lastEpoch) {
        clockTampered = true;
      }
    } catch (_) {}
    if (clockTampered) {
      return {
        valid: false,
        tampered: true,
        mode: 'TRIAL',
        expiry: expSec,
        reason:
          '⚠️ Terdeteksi manipulasi tanggal/jam perangkat! Kembalikan tanggal & jam perangkat ke waktu sebenarnya untuk melanjutkan uji coba.',
      };
    }
    const effectiveNowMs = Math.max(Date.now(), lastEpoch);
    const expMs = Number(expSec) * 1000;
    if (effectiveNowMs > expMs) {
      markTrialUsedLocally(deviceId);
      return {
        valid: false,
        expired: true,
        mode: 'TRIAL',
        trialExpired: true,
        expiry: expSec,
        reason:
          'Masa uji coba 6 jam pada perangkat ini telah berakhir. Data toko Anda tetap aman — masukkan Kode Aktivasi resmi untuk melanjutkan.',
      };
    }
    const remainingMs = Math.max(0, expMs - effectiveNowMs);
    return {
      valid: true,
      mode: 'TRIAL',
      expiry: expSec,
      expiresAtMs: expMs,
      remainingMs,
      label: `Uji Coba (${formatRemainingHms(remainingMs)})`,
    };
  }

  return { valid: false, reason: 'Format kode tidak dikenali (contoh: FP26-LIFE-XXXX-XXXX atau FP26-20261231-XXXX-XXXX).' };
}

export function getActiveLicenseStatus() {
  const deviceId = getDeviceId();
  let savedKey = '';
  try {
    savedKey = localStorage.getItem(STORAGE_LIC_KEY) || '';
    const nowHm = getNowYmdHmNum();
    const prev = parseInt(localStorage.getItem(STORAGE_LAST_DATE) || '0', 10) || 0;
    const normPrev = prev > 99999999 ? prev : (prev * 10000);
    if (nowHm > normPrev) localStorage.setItem(STORAGE_LAST_DATE, String(nowHm));
    const prevEpoch = parseInt(localStorage.getItem(STORAGE_LAST_EPOCH) || '0', 10) || 0;
    if (Date.now() > prevEpoch) localStorage.setItem(STORAGE_LAST_EPOCH, String(Date.now()));
  } catch (_) {}

  if (!savedKey) return { valid: false, deviceId, reason: '' };
  const res = validateLicenseKey(savedKey, deviceId);
  if (res.valid) {
    return { ...res, deviceId, key: savedKey };
  }
  try {
    const legacySeed = localStorage.getItem(STORAGE_DEV_FALLBACK) || '';
    if (legacySeed) {
      const legacyDeviceId = formatDeviceIdFromSeed(legacySeed);
      const legacyRes = validateLicenseKey(savedKey, legacyDeviceId);
      if (legacyRes.valid) {
        return { ...legacyRes, deviceId: legacyDeviceId, key: savedKey };
      }
    }
  } catch (_) {}
  return { ...res, deviceId, key: savedKey };
}

function syncTrialFloatingBanner(status) {
  let banner = document.getElementById('fpos26-trial-banner');
  if (!status || !status.valid || status.mode !== 'TRIAL') {
    if (banner) banner.remove();
    if (window._fposTrialTicker) {
      clearInterval(window._fposTrialTicker);
      window._fposTrialTicker = null;
    }
    return;
  }

  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'fpos26-trial-banner';
    banner.style.cssText =
      'position:fixed;right:14px;bottom:14px;z-index:9990;display:flex;align-items:center;gap:8px;background:rgba(15,23,42,0.94);color:#f8fafc;border:1px solid rgba(56,189,248,0.45);border-radius:999px;padding:6px 10px 6px 12px;box-shadow:0 10px 25px rgba(0,0,0,0.35);font-family:Inter,system-ui,sans-serif;font-size:11.5px;backdrop-filter:blur(6px);';
    banner.innerHTML = `
      <span id="fpos26-trial-countdown" style="font-weight:700;color:#38bdf8;font-variant-numeric:tabular-nums;"></span>
      <button type="button" id="fpos26-trial-upgrade-btn" style="background:linear-gradient(90deg,#0284c7,#059669);color:#ffffff;border:none;border-radius:999px;padding:4px 10px;font-size:11px;font-weight:700;cursor:pointer;">Aktivasi</button>
    `;
    document.body.appendChild(banner);
    banner.querySelector('#fpos26-trial-upgrade-btn').addEventListener('click', () => {
      if (typeof window.bukaModalAktivasiLisensi === 'function') {
        window.bukaModalAktivasiLisensi();
      }
    });
  }

  const labelEl = banner.querySelector('#fpos26-trial-countdown');
  if (labelEl) {
    labelEl.textContent = `🧪 Uji Coba · ${formatRemainingHms(status.remainingMs)}`;
  }

  if (!window._fposTrialTicker) {
    window._fposTrialTicker = setInterval(() => {
      const cur = getActiveLicenseStatus();
      updateLicenseBadges(cur);
      if (!cur.valid) {
        if (!document.getElementById('fpos26-license-gate')) {
          ensureLicenseModalDom(cur.deviceId, cur.reason || '');
        }
      }
    }, 1000);
  }
}

function updateLicenseBadges(status) {
  const badgeText = status.valid
    ? (status.mode === 'LIFETIME' ? `${APP_VERSION} · Lifetime` : `${APP_VERSION} · ${status.label}`)
    : `${APP_VERSION} · Belum Aktif`;
  document.querySelectorAll('.fpos-version-license-badge').forEach((el) => {
    el.textContent = badgeText;
  });
  syncTrialFloatingBanner(status);
}

function ensureLicenseModalDom(deviceId, initialError = '', options = {}) {
  let overlay = document.getElementById('fpos26-license-gate');
  const allowClose = Boolean(options && options.allowClose);
  const trialUsed = hasUsedTrialLocally(deviceId);
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'fpos26-license-gate';
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:2147483640;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(8,12,24,0.92);backdrop-filter:blur(6px);';
    overlay.innerHTML = `
      <div style="width:100%;max-width:430px;background:#111827;color:#f8fafc;border:1px solid #334155;border-radius:20px;padding:24px;box-shadow:0 24px 60px rgba(0,0,0,0.55);font-family:Inter,system-ui,sans-serif;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <img src="${document.documentElement.getAttribute('data-theme') === 'dark' ? './logo-fpos26-dark.svg' : './logo-fpos26-light.svg'}" alt="RinaFlow" class="fpos-brand-logo" style="width:36px;height:36px;border-radius:10px;object-fit:cover;" />
            <div>
              <div style="font-size:16px;font-weight:800;letter-spacing:-0.01em;">Aktivasi RinaFlow</div>
              <div style="font-size:11px;color:#94a3b8;">Lisensi Offline · ${APP_VERSION}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;background:rgba(245,158,11,0.18);color:#fbbf24;border:1px solid rgba(245,158,11,0.4);">🔒 Terkunci</span>
            <button type="button" id="fpos-lic-close-btn" style="display:none;background:#1e293b;color:#cbd5e1;border:1px solid #334155;border-radius:999px;width:28px;height:28px;font-size:13px;font-weight:800;cursor:pointer;line-height:1;">✕</button>
          </div>
        </div>

        <p style="font-size:12px;color:#cbd5e1;line-height:1.55;margin-bottom:14px;">
          Aplikasi ini dilindungi lisensi <strong>per perangkat fisik</strong> (otomatis terdeteksi lintas browser di perangkat yang sama &amp; tetap berjalan offline). Kirimkan <strong>ID Perangkat</strong> di bawah ini ke penyedia aplikasi untuk mendapatkan <strong>Kode Aktivasi</strong>.
        </p>

        <div style="background:#0b1220;border:1px solid #1e293b;border-radius:12px;padding:12px 14px;margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div>
            <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;">ID Perangkat Anda</div>
            <div id="fpos-lic-device-id" style="font-family:monospace;font-size:16px;font-weight:900;color:#38bdf8;letter-spacing:0.06em;margin-top:2px;"></div>
          </div>
          <button type="button" id="fpos-lic-copy-btn" style="background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:10px;padding:8px 12px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap;">
            📋 Salin ID
          </button>
        </div>

        <div style="margin-bottom:12px;">
          <label for="fpos-lic-key-input" style="display:block;font-size:11px;font-weight:700;color:#cbd5e1;margin-bottom:6px;">Masukkan Kode Aktivasi:</label>
          <input type="text" id="fpos-lic-key-input" placeholder="FP26-LIFE-XXXX-XXXX" autocomplete="off" spellcheck="false"
            style="width:100%;box-sizing:border-box;background:#0b1220;border:1.5px solid #334155;border-radius:12px;padding:11px 14px;color:#ffffff;font-family:monospace;font-size:14px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;outline:none;" />
        </div>

        <div id="fpos-lic-error" style="display:none;background:rgba(244,63,94,0.14);border:1px solid rgba(244,63,94,0.35);color:#fda4af;border-radius:10px;padding:9px 12px;font-size:11.5px;line-height:1.45;margin-bottom:12px;"></div>

        <button type="button" id="fpos-lic-activate-btn" style="width:100%;background:linear-gradient(90deg,#0284c7,#059669);color:#ffffff;border:none;border-radius:12px;padding:12px;font-size:13px;font-weight:800;cursor:pointer;box-shadow:0 8px 20px rgba(2,132,199,0.3);">
          🔓 Aktifkan RinaFlow Sekarang
        </button>

        <div style="display:flex;align-items:center;gap:10px;margin:12px 0 10px;">
          <div style="flex:1;height:1px;background:#1e293b;"></div>
          <span style="font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#64748b;">atau</span>
          <div style="flex:1;height:1px;background:#1e293b;"></div>
        </div>

        <button type="button" id="fpos-lic-trial-btn" style="width:100%;background:#1e293b;color:#38bdf8;border:1px solid #334155;border-radius:12px;padding:10px 12px;font-size:12.5px;font-weight:800;cursor:pointer;">
          🧪 Mulai Uji Coba Gratis (6 Jam)
        </button>
        <div style="margin-top:6px;text-align:center;font-size:10.5px;color:#94a3b8;">
          Akses penuh semua fitur (Online &amp; Offline) selama 6 jam · Berlaku 1x per perangkat
        </div>

        <div style="margin-top:10px;text-align:center;font-size:10.5px;color:#64748b;">
          100% Offline · Data &amp; database SQLite toko Anda tetap aman.
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const copyBtn = overlay.querySelector('#fpos-lic-copy-btn');
    copyBtn.addEventListener('click', () => {
      const idTxt = overlay.querySelector('#fpos-lic-device-id').textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(idTxt).catch(() => {});
      }
      copyBtn.textContent = '✅ Tersalin!';
      setTimeout(() => { copyBtn.textContent = '📋 Salin ID'; }, 1800);
    });

    const closeBtn = overlay.querySelector('#fpos-lic-close-btn');
    closeBtn.addEventListener('click', () => overlay.remove());

    const inputEl = overlay.querySelector('#fpos-lic-key-input');
    const errEl = overlay.querySelector('#fpos-lic-error');
    const activateBtn = overlay.querySelector('#fpos-lic-activate-btn');
    const trialBtn = overlay.querySelector('#fpos-lic-trial-btn');

    const tryActivate = () => {
      const val = String(inputEl.value || '').trim().toUpperCase();
      const check = validateLicenseKey(val, deviceId);
      if (!check.valid) {
        errEl.textContent = '❌ ' + check.reason;
        errEl.style.display = 'block';
        inputEl.focus();
        return;
      }
      try {
        localStorage.setItem(STORAGE_LIC_KEY, val);
        localStorage.setItem(STORAGE_LAST_DATE, String(getNowYmdHmNum()));
        localStorage.setItem(STORAGE_LAST_EPOCH, String(Date.now()));
      } catch (_) {}
      registerLicenseToServer(deviceId, val);
      overlay.remove();
      updateLicenseBadges({ ...check, deviceId, key: val });
      alert(`✅ Aktivasi Berhasil!\n\nF.OS 26 ${APP_VERSION} kini aktif.\nStatus: ${check.label}\nID Perangkat: ${deviceId}`);
    };

    const tryStartTrial = async () => {
      if (hasUsedTrialLocally(deviceId)) {
        errEl.textContent = '⚠️ Masa uji coba 6 jam pada perangkat ini sudah pernah digunakan (maksimal 1x per perangkat). Silakan masukkan Kode Aktivasi resmi.';
        errEl.style.display = 'block';
        return;
      }
      trialBtn.disabled = true;
      trialBtn.textContent = '⏳ Mengaktifkan Uji Coba...';
      errEl.style.display = 'none';

      let trialKey = '';
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 2500) : null;
      try {
        const resp = await fetch(getLicenseApiUrl('/api/license/trial'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ device_id: deviceId }),
          signal: ctrl ? ctrl.signal : undefined,
        });
        const data = await resp.json().catch(() => ({}));
        if (resp.status === 409 && data && data.trial_used) {
          markTrialUsedLocally(deviceId);
          trialBtn.disabled = true;
          trialBtn.style.opacity = '0.55';
          trialBtn.style.cursor = 'not-allowed';
          trialBtn.textContent = '⏳ Uji Coba 6 Jam Sudah Digunakan';
          errEl.textContent = '⚠️ ' + (data.error || 'Masa uji coba 6 jam pada perangkat ini sudah pernah digunakan.');
          errEl.style.display = 'block';
          return;
        }
        if (resp.ok && data && data.license_key) {
          trialKey = String(data.license_key).toUpperCase().trim();
        }
      } catch (_) {
        // Offline fallback below
      } finally {
        if (timer) clearTimeout(timer);
      }

      if (!trialKey) {
        if (hasUsedTrialLocally(deviceId)) {
          trialBtn.disabled = true;
          trialBtn.textContent = '⏳ Uji Coba 6 Jam Sudah Digunakan';
          return;
        }
        trialKey = generateOfflineTrialKey(deviceId);
      }

      const check = validateLicenseKey(trialKey, deviceId);
      if (!check.valid) {
        trialBtn.disabled = false;
        trialBtn.textContent = '🧪 Mulai Uji Coba Gratis (6 Jam)';
        errEl.textContent = '❌ ' + (check.reason || 'Gagal mengaktifkan mode uji coba.');
        errEl.style.display = 'block';
        return;
      }

      markTrialUsedLocally(deviceId);
      try {
        localStorage.setItem(STORAGE_LIC_KEY, trialKey);
        localStorage.setItem(STORAGE_LAST_DATE, String(getNowYmdHmNum()));
        localStorage.setItem(STORAGE_LAST_EPOCH, String(Date.now()));
      } catch (_) {}
      overlay.remove();
      updateLicenseBadges({ ...check, deviceId, key: trialKey });
      alert(`✅ Mode Uji Coba 6 Jam Aktif!\n\nSemua fitur RinaFlow (Online & Offline) kini terbuka penuh selama 6 jam.\nID Perangkat: ${deviceId}`);
    };

    activateBtn.addEventListener('click', tryActivate);
    trialBtn.addEventListener('click', tryStartTrial);
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        tryActivate();
      }
    });
  }

  overlay.querySelector('#fpos-lic-device-id').textContent = deviceId;
  const closeBtn = overlay.querySelector('#fpos-lic-close-btn');
  if (closeBtn) closeBtn.style.display = allowClose ? 'inline-flex' : 'none';

  const trialBtn = overlay.querySelector('#fpos-lic-trial-btn');
  if (trialBtn) {
    if (trialUsed) {
      trialBtn.disabled = true;
      trialBtn.style.opacity = '0.55';
      trialBtn.style.cursor = 'not-allowed';
      trialBtn.textContent = '⏳ Uji Coba 6 Jam Sudah Digunakan';
    } else {
      trialBtn.disabled = false;
      trialBtn.style.opacity = '1';
      trialBtn.style.cursor = 'pointer';
      trialBtn.textContent = '🧪 Mulai Uji Coba Gratis (6 Jam)';
    }
  }

  const errEl = overlay.querySelector('#fpos-lic-error');
  if (initialError) {
    errEl.textContent = '⚠️ ' + initialError;
    errEl.style.display = 'block';
  } else {
    errEl.style.display = 'none';
  }
}

export function initLicenseGate() {
  const status = getActiveLicenseStatus();
  updateLicenseBadges(status);

  // Ekspos helper ke window untuk pengecekan / buka ulang modal lisensi
  window.getFposLicenseStatus = getActiveLicenseStatus;
  window.getFposDeviceId = getDeviceId;
  window.bukaModalAktivasiLisensi = () => {
    const cur = getActiveLicenseStatus();
    ensureLicenseModalDom(cur.deviceId, cur.valid ? '' : cur.reason, { allowClose: cur.valid });
  };

  if (status.valid) {
    if (status.deviceId === getDeviceId()) {
      registerLicenseToServer(status.deviceId, status.key);
    }
  } else {
    syncLicenseFromServer(status.deviceId).then((serverStatus) => {
      if (!serverStatus.valid && !document.getElementById('fpos26-license-gate')) {
        ensureLicenseModalDom(status.deviceId, serverStatus.reason || status.reason || '');
      }
    });
  }

  // Pantau berkala setiap 15 detik: jika lisensi berjangka (menit/jam/hari) habis saat app terbuka, langsung kunci otomatis
  if (!window._fposLicenseWatcher) {
    window._fposLicenseWatcher = setInterval(() => {
      const cur = getActiveLicenseStatus();
      updateLicenseBadges(cur);
      if (!cur.valid && !document.getElementById('fpos26-license-gate')) {
        ensureLicenseModalDom(cur.deviceId, cur.reason || '');
      }
    }, 15000);
  }
  return status;
}
