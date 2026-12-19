/**
 * [PERAN: DATA SCIENCE - PREPROCESSING & NORMALIZATION]
 * Kamus normalisasi typo, singkatan chat ritel Indonesia, angka kata,
 * pemecah klausa multi-item, dan fuzzy similarity untuk Telegram NLP.
 */

const TYPO_SLANG_MAP = {
  // Intent & kata umum chat
  msaih: 'masih',
  msh: 'masih',
  masii: 'masih',
  nmoor: 'nomor',
  nomer: 'nomor',
  rek: 'rekening',
  rekeningg: 'rekening',
  psn: 'pesan',
  psen: 'pesan',
  pesen: 'pesan',
  ordr: 'order',
  krm: 'kirim',
  kirimkn: 'kirimkan',
  antr: 'antar',
  anter: 'antar',
  bli: 'beli',
  minta: 'minta',
  tlg: 'tolong',
  tolg: 'tolong',
  bntu: 'bantu',
  brp: 'berapa',
  brapa: 'berapa',
  hrg: 'harga',
  hrga: 'harga',
  stk: 'stok',
  stoknya: 'stok',
  adaa: 'ada',
  gak: 'tidak',
  ga: 'tidak',
  nggak: 'tidak',
  gk: 'tidak',
  tdk: 'tidak',
  buat: 'untuk',
  utk: 'untuk',
  tuk: 'untuk',
  yg: 'yang',
  dgn: 'dengan',
  ama: 'sama',
  sma: 'sama',
  trs: 'terus',
  trus: 'terus',
  // Produk umum toko sembako/kelontong
  mnyak: 'minyak',
  minyk: 'minyak',
  myk: 'minyak',
  grg: 'goreng',
  grng: 'goreng',
  gorengg: 'goreng',
  kpi: 'kopi',
  kopii: 'kopi',
  kpal: 'kapal',
  kpl: 'kapal',
  gday: 'goodday',
  gd: 'goodday',
  gooday: 'goodday',
  sriwangi: 'sariwangi',
  sariwngi: 'sariwangi',
  srwangi: 'sariwangi',
  brs: 'beras',
  bras: 'beras',
  gla: 'gula',
  gulaa: 'gula',
  indmi: 'indomie',
  indome: 'indomie',
  tlur: 'telur',
  telor: 'telur',
  dtj: 'deterjen',
  soklin: 'so klin',
  // Satuan / UOM slang & typo
  duss: 'dus',
  dos: 'dus',
  doss: 'dus',
  krdus: 'dus',
  kardus: 'dus',
  box: 'dus',
  boks: 'dus',
  puch: 'pouch',
  poch: 'pouch',
  pouc: 'pouch',
  pouchh: 'pouch',
  rtg: 'renceng',
  rncng: 'renceng',
  rencg: 'renceng',
  renteng: 'renceng',
  bks: 'pcs',
  bungkus: 'pcs',
  bji: 'pcs',
  biji: 'pcs',
  bh: 'pcs',
  buah: 'pcs',
  sct: 'pcs',
  sachet: 'pcs',
  saset: 'pcs',
  pc: 'pcs',
  bijian: 'pcs',
  ecer: 'pcs',
  krtn: 'karton',
  krt: 'karton',
  kartn: 'karton',
  btl: 'botol',
  botl: 'botol',
  kilo: 'kg',
  kilogram: 'kg',
  kiloan: 'kg',
  gr: 'gram',
  grm: 'gram',
  ball: 'bal',
  pck: 'pack',
};

const UOM_ALIASES = {
  dus: 'DUS',
  dos: 'DUS',
  box: 'DUS',
  kardus: 'DUS',
  renceng: 'RENCENG',
  renteng: 'RENCENG',
  pcs: 'PCS',
  bungkus: 'PCS',
  sachet: 'PCS',
  biji: 'PCS',
  pouch: 'POUCH',
  karton: 'KARTON',
  pack: 'PACK',
  pak: 'PACK',
  kg: 'KG',
  gram: 'GRAM',
  bal: 'BAL',
  botol: 'BOTOL',
};

const NUMBER_WORDS = {
  se: 1,
  satu: 1,
  dua: 2,
  tiga: 3,
  empat: 4,
  lima: 5,
  enam: 6,
  tujuh: 7,
  delapan: 8,
  sembilan: 9,
  sepuluh: 10,
  sebelas: 11,
  selusin: 12,
  lusin: 12,
  setengah: 0.5,
  stengah: 0.5,
};

function cleanRawText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ')
    .replace(/[^\p{L}\p{N}\s.,+\-&/\n]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeToken(token) {
  if (!token) return '';
  if (TYPO_SLANG_MAP[token]) return TYPO_SLANG_MAP[token];
  return token;
}

function normalizeChatText(text) {
  const raw = String(text || '')
    .toLowerCase()
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ')
    .replace(/(\d)([a-z]+)/gi, '$1 $2')
    .replace(/([a-z]+)(\d)/gi, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();

  const words = raw.split(' ').map((w) => {
    const clean = w.replace(/^[.,!?;:]+|[.,!?;:]+$/g, '');
    return normalizeToken(clean);
  });
  return words.filter(Boolean).join(' ');
}

function splitOrderClauses(rawText) {
  const pre = String(rawText || '')
    .replace(/\r?\n+/g, ' , ')
    .replace(/\s*(\+|&)\s*/g, ' , ')
    .replace(/\b(sama|dan|terus|serta|lalu|juga)\b/gi, ' , ');

  return pre
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
}

function levenshteinDistance(a, b) {
  const s = String(a || '');
  const t = String(b || '');
  if (!s.length) return t.length;
  if (!t.length) return s.length;
  const dp = Array.from({ length: s.length + 1 }, () => new Array(t.length + 1).fill(0));
  for (let i = 0; i <= s.length; i++) dp[i][0] = i;
  for (let j = 0; j <= t.length; j++) dp[0][j] = j;
  for (let i = 1; i <= s.length; i++) {
    for (let j = 1; j <= t.length; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[s.length][t.length];
}

function computeFuzzySimilarity(a, b) {
  const sa = String(a || '').toLowerCase().trim();
  const sb = String(b || '').toLowerCase().trim();
  if (!sa || !sb) return 0;
  if (sa === sb) return 1;
  const dist = levenshteinDistance(sa, sb);
  const maxLen = Math.max(sa.length, sb.length);
  return Math.max(0, 1 - dist / maxLen);
}

module.exports = {
  TYPO_SLANG_MAP,
  UOM_ALIASES,
  NUMBER_WORDS,
  cleanRawText,
  normalizeToken,
  normalizeChatText,
  splitOrderClauses,
  levenshteinDistance,
  computeFuzzySimilarity,
};
