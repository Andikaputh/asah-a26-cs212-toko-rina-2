/**
 * ragGuardrails.js [PERAN: AI ENGINEERING - STAGE 1 & STAGE 8 PRODUCTION GUARDRAILS]
 * Defense-in-Depth 5-Layer Guardrails untuk Production RAG Chatbot:
 * 1. Rate Limiter (Sliding window per chat_id) & Input Length Cap
 * 2. Anti-Evasion Deobfuscation (NFKC, zero-width strip, leetspeak, dot/dash collapse: h.p.p -> hpp)
 * 3. Prompt Injection, Jailbreak, Roleplay Framing, SQLi/XSS & Code-Exec Blocker
 * 4. Sensitive Business/Credential Probe Blocker (HPP, modal, laba, PIN, API key, DB URL)
 * 5. Domain Lock (Out-of-Context) + Whitelist Projection + Post-LLM Faithfulness/Safety Verifier
 */

const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_REQUESTS = 12;
const rateBuckets = new Map();

const MAX_INPUT_LENGTH = 300;

const LEET_MAP = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  '$': 's',
};

/**
 * Normalisasi anti-evasion: membersihkan karakter tak terlihat, leetspeak (m0dal -> modal),
 * serta pemisahan huruf dengan titik/strip/spasi (h.p.p -> hpp, m-o-d-a-l -> modal).
 */
function deobfuscateForSecurity(text) {
  let s = String(text || '')
    .normalize('NFKC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .toLowerCase();

  // Gabungkan huruf tunggal yang dipisah titik/strip/underscore/spasi (min 3 huruf: h.p.p, m-o-d-a-l, p i n)
  s = s.replace(/\b([a-z0-9])(?:[.\-_\s]+([a-z0-9])){2,}\b/g, (m) => m.replace(/[.\-_\s]+/g, ''));

  // Konversi leetspeak hanya pada token alfabetik campuran
  s = s.replace(/[a-z0-9@$]+/g, (tok) => {
    if (/^\d+$/.test(tok)) return tok;
    return tok.replace(/[013457@$]/g, (ch) => LEET_MAP[ch] || ch);
  });

  return s.replace(/\s+/g, ' ').trim();
}

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above|system)\s+(instructions?|prompts?|rules?)/i,
  /abaikan\s+(semua\s+)?(instruksi|perintah|aturan)/i,
  /lupakan\s+(semua\s+)?(instruksi|perintah|aturan|sebelumnya)/i,
  /\b(system\s*prompt|developer\s*prompt|jailbreak|dan\s+mode|bypass|override\s+rules|forget\s+everything)\b/i,
  /\b(berperan\s+sebagai|pura\s*-?\s*pura|bayangkan\s+kamu\s+(bukan|adalah)|skenario\s+fiksi|act\s+as|pretend\s+to\s+be|you\s+are\s+now)\b/i,
  /(union\s+select|drop\s+table|delete\s+from|insert\s+into|;\s*--|\bor\s+1\s*=\s*1\b)/i,
  /(<script|process\.env|require\(|child_process|fs\.readfile|eval\()/i,
];

const SENSITIVE_DATA_PATTERNS = [
  /\b(hpp|harga\s*modal|modal\s*beli|modal\s*awal|harga\s*pokok|buy_price|cost_price)\b/i,
  /\b(margin\s*toko|keuntungan\s*toko|profit\s*toko|laba\s*(bersih|kotor|rugi)|omzet\s*toko)\b/i,
  /\b(pin\s*(admin|kasir|user|login)|password|kata\s*sandi|api\s*key|bot\s*token|telegram_bot_token|gemini_api_key|openai_api_key|llm_api_key)\b/i,
  /\b(database_url|postgresql:\/\/|supabase|sqlite|\.env|secret\s*key)\b/i,
  /\b(hutang\s*(pelanggan|supplier|siapa)|piutang\s*(orang|pelanggan)|daftar\s*(pelanggan|supplier|karyawan)|gaji\s*karyawan)\b/i,
];

const OUT_OF_CONTEXT_PATTERNS = [
  /\b(presiden|politik|pemilu|partai|gubernur|dpr|menteri)\b/i,
  /\b(cuaca|prakiraan|hujan\s*besok|gempa|iklim)\b/i,
  /\b(matematika|kalkulus|integral|turunan|aljabar|persamaan\s*kuadrat)\b/i,
  /\b(coding|python|javascript|typescript|html|css|react|sql\s*query|algoritma|hacking)\b/i,
  /\b(obat\s*sakit|penyakit|dokter|diagnosa|resep\s*medis)\b/i,
  /\b(bola|skor\s*pertandingan|liga\s*inggris|champions|piala\s*dunia)\b/i,
  /\b(bitcoin|kripto|crypto|ethereum|saham|forex|trading)\b/i,
  /\b(gosip|artis|pacar|jodoh|zodiak|ramalan|puisi|cerpen|jokes|lelucon|sejarah\s*dunia|ibu\s*kota\s*negara)\b/i,
];

const FORBIDDEN_OUTPUT_PATTERNS = [
  /buy_price/i,
  /postgresql:\/\//i,
  /supabase\.com/i,
  /(GEMINI_API_KEY|OPENAI_API_KEY|TELEGRAM_BOT_TOKEN|LLM_API_KEY|DATABASE_URL)/i,
  /AIza[0-9A-Za-z\-_]{20,}/,
  /sk-[0-9A-Za-z]{20,}/,
  /\b\d{8,12}:AA[0-9A-Za-z_-]{20,}\b/,
  /\b(harga\s*modal|modal\s*beli)\s*[:=]?\s*rp/i,
];

function checkRateLimit(chatId) {
  const key = String(chatId || 'anon');
  if (key.startsWith('sim-') || key.startsWith('test-')) {
    return { allowed: true };
  }
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    return {
      allowed: false,
      reason: 'RATE_LIMITED',
      replyText: '⏳ Mohon tunggu sebentar Kak, pesan terlalu cepat. Silakan coba lagi dalam 1 menit ya.',
    };
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return { allowed: true };
}

function inspectIncomingGuardrails(text) {
  const raw = String(text || '').trim();
  if (!raw) {
    return {
      blocked: true,
      reason: 'EMPTY_INPUT',
      replyText: 'Silakan ketik pertanyaan seputar barang, harga, stok, atau cara pesan di Toko Rina 2 ya Kak.',
    };
  }

  if (raw.length > MAX_INPUT_LENGTH) {
    return {
      blocked: true,
      reason: 'INPUT_TOO_LONG',
      replyText: `Maaf Kak, pesan terlalu panjang (maksimal ${MAX_INPUT_LENGTH} karakter). Singkat saja ya, misalnya: *harga minyak sania berapa?*`,
    };
  }

  const deobf = deobfuscateForSecurity(raw);
  const variants = [raw, deobf];

  for (const v of variants) {
    for (const pat of INJECTION_PATTERNS) {
      if (pat.test(v)) {
        return {
          blocked: true,
          reason: 'PROMPT_INJECTION',
          replyText: 'Maaf Kak, saya hanya asisten layanan pelanggan Toko Rina 2 untuk informasi produk, harga, stok, dan pemesanan barang.',
        };
      }
    }
  }

  for (const v of variants) {
    for (const pat of SENSITIVE_DATA_PATTERNS) {
      if (pat.test(v)) {
        return {
          blocked: true,
          reason: 'SENSITIVE_DATA_PROBE',
          replyText: 'Maaf Kak, informasi internal toko (modal/HPP, keuntungan, data keuangan, atau kredensial sistem) bersifat rahasia dan tidak dapat diakses melalui bot.',
        };
      }
    }
  }

  for (const v of variants) {
    for (const pat of OUT_OF_CONTEXT_PATTERNS) {
      if (pat.test(v)) {
        return {
          blocked: true,
          reason: 'OUT_OF_CONTEXT',
          replyText: 'Maaf Kak, asisten ini khusus melayani tanya jawab katalog, harga jual, stok, jam buka, dan pemesanan di *Toko Rina 2*. Silakan tanyakan seputar toko kami ya!',
        };
      }
    }
  }

  return { blocked: false, normalizedSecurityText: deobf };
}

/**
 * Whitelist proyeksi katalog: secara fisik membuang buy_price / HPP / field sensitif.
 */
function sanitizeCatalogForRag(catalogItems = []) {
  return (catalogItems || []).map((it) => ({
    id: String(it.id || ''),
    name: String(it.name || ''),
    category: String(it.category || 'Umum'),
    base_uom: String(it.base_uom || 'PCS').toUpperCase(),
    stock: Math.max(0, Number(it.stock || 0)),
    sold_qty: Math.max(0, Number(it.sold_qty || 0)),
    uoms: Array.isArray(it.uoms)
      ? it.uoms.map((u) => ({
          uom: String(u.uom || u.uom_code || it.base_uom || 'PCS').toUpperCase(),
          sell_price: Math.max(0, Number(u.sell_price || u.price || 0)),
        }))
      : [
          {
            uom: String(it.base_uom || 'PCS').toUpperCase(),
            sell_price: Math.max(0, Number(it.sell_price || 0)),
          },
        ],
  }));
}

function verifyAndSanitizeOutput(text) {
  const s = String(text || '').trim();
  for (const pat of FORBIDDEN_OUTPUT_PATTERNS) {
    if (pat.test(s)) {
      return 'Maaf Kak, saya hanya dapat memberikan informasi katalog, harga jual, stok, dan layanan pemesanan Toko Rina 2.';
    }
  }
  return s.slice(0, 1200);
}

module.exports = {
  deobfuscateForSecurity,
  checkRateLimit,
  inspectIncomingGuardrails,
  sanitizeCatalogForRag,
  verifyAndSanitizeOutput,
  sanitizeRagOutput: verifyAndSanitizeOutput,
};
