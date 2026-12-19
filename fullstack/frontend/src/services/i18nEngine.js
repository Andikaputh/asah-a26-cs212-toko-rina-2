// Mesin terjemahan seluruh aplikasi (Indonesia / English / Jawa).
// Bekerja 100% offline: kamus frasa (i18nDict.json) + pencocokan penuh + penggantian frasa terpanjang (case-insensitive).
import dict from './i18nDict.json';
import { BUSINESS_TERMINOLOGY_GLOSSARY } from './i18nPrintLocalizationService.js';

const state = {
  lang: 'id',
  maps: {},      // code -> Map(lowercase frasa id -> terjemahan)
  regexes: {},   // code -> RegExp alternation (frasa terpanjang dulu, case-insensitive)
  cache: {},     // code -> Map(core -> hasil)
  textRec: new WeakMap(),
  attrRec: new WeakMap(),
  observerReady: false,
  dialogsWrapped: false,
  extra: []
};

const TEXT_SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'CODE', 'TEXTAREA', 'NOSCRIPT', 'PRE']);
const ELEMENT_SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'CODE', 'NOSCRIPT', 'PRE']);
const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];

function norm(s) {
  return String(s).replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isAllUpper(s) {
  const letters = s.replace(/[^A-Za-z]/g, '');
  return letters.length >= 2 && letters === letters.toUpperCase();
}

function applyCase(matched, translated) {
  if (!translated) return matched;
  if (isAllUpper(matched)) return translated.toUpperCase();
  return translated;
}

function prepare(code) {
  if (state.maps[code]) return;
  const map = new Map();
  const src = (dict && dict[code]) || {};
  Object.keys(src).forEach(k => {
    const nk = norm(k).toLowerCase();
    if (nk && src[k]) map.set(nk, src[k]);
  });
  // Frasa kurasi manual (prioritas lebih tinggi untuk en/jv)
  if (code === 'en' || code === 'jv') {
    const idx = code === 'en' ? 1 : 2;
    (state.extra || []).forEach(p => {
      const nk = norm(p[0] || '').toLowerCase();
      if (nk && p[idx]) map.set(nk, p[idx]);
    });
  }
  // Glosarium istilah bisnis & akuntansi teraudit (prioritas tertinggi untuk semua bahasa)
  Object.keys(BUSINESS_TERMINOLOGY_GLOSSARY).forEach(srcPhrase => {
    const entry = BUSINESS_TERMINOLOGY_GLOSSARY[srcPhrase];
    const nk = norm(srcPhrase).toLowerCase();
    if (nk && entry && entry[code]) map.set(nk, entry[code]);
  });
  const keys = Array.from(map.keys())
    .filter(k => k.length >= 3 && /[a-z]/.test(k))
    .sort((a, b) => b.length - a.length);
  let re = null;
  if (keys.length) {
    try {
      re = new RegExp('(?<![A-Za-z0-9])(?:' + keys.map(escapeRe).join('|') + ')(?![A-Za-z0-9])', 'gi');
    } catch (_) {
      re = null;
    }
  }
  state.maps[code] = map;
  state.regexes[code] = re;
  state.cache[code] = new Map();
}

export function translateString(text, code) {
  code = code || state.lang;
  if (!text || code === 'id') return text;
  prepare(code);
  const raw = String(text);
  if (raw.includes('\n')) {
    return raw.split('\n').map(line => translateString(line, code)).join('\n');
  }
  const lead = (raw.match(/^\s*/) || [''])[0];
  const trail = (raw.match(/\s*$/) || [''])[0];
  const core = norm(raw);
  if (!core) return text;
  const cache = state.cache[code];
  let out = cache.get(core);
  if (out === undefined) {
    const map = state.maps[code];
    const low = core.toLowerCase();
    if (map.has(low)) {
      out = applyCase(core, map.get(low));
    } else {
      const re = state.regexes[code];
      out = re ? core.replace(re, m => applyCase(m, map.get(m.toLowerCase()) || m)) : core;
    }
    cache.set(core, out);
  }
  return lead + out + trail;
}

function translateTextNode(node, code) {
  const cur = node.nodeValue || '';
  if (!cur.trim()) return;
  let rec = state.textRec.get(node);
  if (!rec || (cur !== rec.orig && cur !== rec.out)) {
    rec = { orig: cur, out: cur };
  }
  const next = code === 'id' ? rec.orig : translateString(rec.orig, code);
  if (cur !== next) node.nodeValue = next;
  rec.out = next;
  state.textRec.set(node, rec);
}

function translateAttrs(el, code) {
  if (!el || el.nodeType !== 1) return;
  let recs = state.attrRec.get(el);
  if (!recs) { recs = {}; state.attrRec.set(el, recs); }
  const names = ATTRS.slice();
  const tag = el.tagName;
  if (tag === 'INPUT') {
    const t = String(el.getAttribute('type') || '').toLowerCase();
    if (t === 'button' || t === 'submit' || t === 'reset') names.push('value');
  }
  names.forEach(a => {
    if (!el.hasAttribute(a)) return;
    const cur = el.getAttribute(a) || '';
    let rec = recs[a];
    if (!rec || (cur !== rec.orig && cur !== rec.out)) rec = { orig: cur, out: cur };
    const next = code === 'id' ? rec.orig : translateString(rec.orig, code);
    if (cur !== next) el.setAttribute(a, next);
    rec.out = next;
    recs[a] = rec;
  });
}

function walk(root, code) {
  if (!root) return;
  if (root.nodeType === 3) {
    const p = root.parentElement;
    if (p && !TEXT_SKIP_TAGS.has(p.tagName)) translateTextNode(root, code);
    return;
  }
  if (root.nodeType !== 1) return;
  if (ELEMENT_SKIP_TAGS.has(root.tagName)) return;
  translateAttrs(root, code);
  if (TEXT_SKIP_TAGS.has(root.tagName)) return;
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null);
  let n;
  while ((n = tw.nextNode())) {
    if (n.nodeType === 3) {
      const p = n.parentElement;
      if (p && !TEXT_SKIP_TAGS.has(p.tagName)) translateTextNode(n, code);
    } else if (!ELEMENT_SKIP_TAGS.has(n.tagName)) {
      translateAttrs(n, code);
    }
  }
}

function wrapDialogs() {
  if (state.dialogsWrapped) return;
  state.dialogsWrapped = true;
  const origAlert = window.alert.bind(window);
  const origConfirm = window.confirm.bind(window);
  const origPrompt = window.prompt.bind(window);
  window.alert = (m) => origAlert(state.lang === 'id' ? m : translateString(String(m ?? ''), state.lang));
  window.confirm = (m) => origConfirm(state.lang === 'id' ? m : translateString(String(m ?? ''), state.lang));
  window.prompt = (m, d) => origPrompt(state.lang === 'id' ? m : translateString(String(m ?? ''), state.lang), d);
}

function ensureObserver() {
  if (state.observerReady) return;
  state.observerReady = true;
  let pending = new Set();
  let timer = null;
  const mo = new MutationObserver((muts) => {
    if (state.lang === 'id') return;
    muts.forEach(m => {
      if (m.type === 'childList') {
        m.addedNodes.forEach(n => { if (n && (n.nodeType === 1 || n.nodeType === 3)) pending.add(n); });
      } else if (m.type === 'characterData' && m.target) {
        const rec = state.textRec.get(m.target);
        if (!rec || m.target.nodeValue !== rec.out) pending.add(m.target);
      } else if (m.type === 'attributes' && m.target && m.attributeName) {
        const recs = state.attrRec.get(m.target);
        const rec = recs && recs[m.attributeName];
        if (!rec || m.target.getAttribute(m.attributeName) !== rec.out) pending.add(m.target);
      }
    });
    if (!pending.size) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      const batch = Array.from(pending);
      pending = new Set();
      batch.forEach(n => { if (n.isConnected) walk(n, state.lang); });
    }, 35);
  });
  mo.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['placeholder', 'title', 'aria-label']
  });
}

const SUPPORTED_LANGS = new Set(['id', 'en', 'jv', 'zh', 'ko', 'th', 'ar', 'ja']);

export function translateWithFallback(keyOrText, lang) {
  const code = SUPPORTED_LANGS.has(lang) ? lang : state.lang;
  const raw = String(keyOrText ?? '').trim();
  if (!raw) return '';

  // Deteksi key mentah seperti `label.save_button` -> fallback manusiawi agar tidak pernah tampil mentah
  if (/^[a-z0-9_]+(\.[a-z0-9_]+)+$/i.test(raw)) {
    prepare(code);
    const direct = state.maps[code]?.get(raw.toLowerCase());
    if (direct) return direct;
    if (code !== 'en') {
      prepare('en');
      const enVal = state.maps.en?.get(raw.toLowerCase());
      if (enVal) return enVal;
    }
    const lastSeg = raw.split('.').pop() || raw;
    const humanized = lastSeg
      .replace(/_/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());
    return code === 'id' ? humanized : translateString(humanized, code) || humanized;
  }

  if (code === 'id') return raw;
  const translated = translateString(raw, code);
  if (translated && translated.trim() && translated !== raw) return translated;
  if (code !== 'en') {
    const enFallback = translateString(raw, 'en');
    if (enFallback && enFallback.trim()) return enFallback;
  }
  return raw;
}

export function applyLanguageEngine(lang, extraPhrases) {
  const code = SUPPORTED_LANGS.has(lang) ? lang : 'id';
  if (Array.isArray(extraPhrases) && extraPhrases.length && !state.extra.length) {
    state.extra = extraPhrases;
  }
  state.lang = code;
  window._activeAppLang = code;
  window.t = translateWithFallback;
  document.documentElement.setAttribute('lang', code);
  document.documentElement.setAttribute('dir', code === 'ar' ? 'rtl' : 'ltr');
  wrapDialogs();
  walk(document.body, code);
  ensureObserver();
}
