/**
 * credentials.js
 * Penyimpanan PIN/password: scrypt dengan salt unik. Nilai asli tidak pernah disimpan,
 * dicatat di log, atau dikirim balik ke browser.
 */
const crypto = require('node:crypto');

const COST = { N: 16384, r: 8, p: 1 };
// Kredensial bawaan versi lama yang tertulis di kode sumber. Tidak boleh dipakai untuk
// masuk maupun dipilih sebagai PIN baru.
const FACTORY_SECRETS = new Set(['1234', '1111', '2222', '8888', '0000', 'admin', 'password']);

const derive = (secret, salt, { N, r, p }) => new Promise((resolve, reject) =>
  crypto.scrypt(String(secret), salt, 32, { N, r, p, maxmem: 64 * 1024 * 1024 }, (err, key) => err ? reject(err) : resolve(key)));

const isHashed = stored => String(stored || '').startsWith('scrypt$');
const isFactorySecret = secret => FACTORY_SECRETS.has(String(secret || '').trim().toLowerCase());

async function hashSecret(secret) {
  const salt = crypto.randomBytes(16);
  const key = await derive(secret, salt, COST);
  return ['scrypt', COST.N, COST.r, COST.p, salt.toString('base64url'), key.toString('base64url')].join('$');
}

let decoy; // Pembanding agar akun yang tidak ada memakan waktu sama dengan akun yang ada.
async function verifySecret(secret, stored) {
  const input = String(secret ?? '');
  if (!stored) {
    decoy = decoy || hashSecret(crypto.randomBytes(16).toString('hex'));
    await verifySecret(input, await decoy);
    return false;
  }
  if (!isHashed(stored)) {
    // Baris lama (plaintext) tetap dapat diverifikasi sampai migrasi meng-hash-nya.
    const digest = value => crypto.createHash('sha256').update(String(value)).digest();
    return input.length > 0 && crypto.timingSafeEqual(digest(input), digest(stored));
  }
  const [, N, r, p, salt, hash] = String(stored).split('$');
  const expected = Buffer.from(hash || '', 'base64url');
  const actual = await derive(input, Buffer.from(salt || '', 'base64url'), { N: Number(N), r: Number(r), p: Number(p) });
  return expected.length === actual.length && crypto.timingSafeEqual(actual, expected);
}

/** Mengembalikan pesan penolakan (Bahasa Indonesia) atau null bila dapat diterima. */
function rejectNewSecret(secret, role = 'kasir') {
  if (typeof secret !== 'string') return 'PIN / password wajib diisi.';
  const value = secret.trim(), minimum = role === 'admin' ? 6 : 4;
  if (value.length < minimum) return `PIN / password minimal ${minimum} karakter.`;
  if (value.length > 100) return 'PIN / password terlalu panjang.';
  if (isFactorySecret(value) || /^(.)\1+$/.test(value)) return 'PIN / password terlalu mudah ditebak. Gunakan kombinasi lain.';
  return null;
}

module.exports = { hashSecret, verifySecret, isHashed, isFactorySecret, rejectNewSecret };
