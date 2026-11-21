import React, { useEffect, useRef, useState } from 'react';
import { createApi, explainError } from './api.js';
import { createOrderFlow } from './flow.js';
import OrderForm from './OrderForm.jsx';
import { money } from './order.js';
import '../styles/prototype.css';
import '../styles/http.css';

const defaultApi = createApi();
const pages = ['Input pesanan', 'Antrean kasir', 'Nota digital', 'Panduan'];
export function OrderDetail({ order }) {
  return <div className="prototype-receipt"><h3>Pesanan {order.order_id}</h3><p>Pelanggan: {order.customer_alias}</p><p>{order.delivery_required ? `Antar ke: ${order.address}` : 'Ambil di toko'}</p><p>Status server: {order.status} | Dibuat: {order.created_at}</p><ul>{order.items.map((item, i) => <li key={i}><strong>{item.name}</strong>: {item.quantity} {item.unit} x {money(item.unit_price)} = {money(item.line_total)}<small>Versi: {item.source_version}. Asal: {item.provenance}</small></li>)}</ul><strong>Total server: {money(order.total)}</strong></div>;
}
export default function App({ api = defaultApi, storage }) {
  const [page, setPage] = useState('Input pesanan');
  const [user, setUser] = useState(null);
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [flow, setFlow] = useState(null), [state, setState] = useState(null);
  const [catalog, setCatalog] = useState([]), [catalogCursor, setCatalogCursor] = useState(null), [catalogReady, setCatalogReady] = useState(false);
  const [orders, setOrders] = useState([]), [cursor, setCursor] = useState(null), [detail, setDetail] = useState(null), [receipt, setReceipt] = useState(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [message, setMessage] = useState('');
  const [online, setOnline] = useState(globalThis.navigator?.onLine !== false);
  const [pollStopped, setPollStopped] = useState(false), [lastRead, setLastRead] = useState('');
  const epoch = useRef(0), actionLock = useRef(false);
  const canIssue = user && ['kasir', 'admin'].includes(user.role);
  function clearSession() {
    epoch.current++; api.setToken(null); setUser(null); setFlow(null); setState(null); setCatalog([]); setCatalogReady(false); setOrders([]); setDetail(null); setReceipt(null); setLastRead('');
  }
  function fail(cause) {
    setError(explainError(cause));
    if (cause.status === 401) { clearSession(); setMessage('Sesi tidak valid atau berakhir. Masuk kembali dengan akun yang sama untuk retry.'); }
  }
  async function action(work) {
    if (actionLock.current) return;
    actionLock.current = true; setBusy(true); setError(''); setMessage('');
    try { await work(); } catch (cause) { fail(cause); } finally { actionLock.current = false; setBusy(false); }
  }
  useEffect(() => {
    const update = () => setOnline(navigator.onLine !== false);
    globalThis.addEventListener?.('online', update); globalThis.addEventListener?.('offline', update);
    return () => { globalThis.removeEventListener?.('online', update); globalThis.removeEventListener?.('offline', update); };
  }, []);
  async function loadCatalog(next = null) {
    const current = epoch.current, result = await api.products(next);
    if (current !== epoch.current) return;
    setCatalog(previous => next ? [...new Map([...previous, ...result.products].map(p => [JSON.stringify([p.product_id, p.unit]), p])).values()] : result.products);
    setCatalogCursor(result.next_cursor); setCatalogReady(true);
  }
  // Read polling only, at most 3 failed reads. Never automatically replay a POST.
  useEffect(() => {
    if (!user || page !== 'Antrean kasir') return;
    let active = true, reading = false, failures = 0;
    const current = epoch.current;
    setPollStopped(false);
    const read = async () => {
      if (!active || reading || failures >= 3 || globalThis.document?.visibilityState === 'hidden') return;
      reading = true;
      try {
        const result = await api.orders();
        if (active && current === epoch.current) { setOrders(result.orders); setCursor(result.next_cursor); setLastRead(new Date().toLocaleTimeString('id-ID')); failures = 0; }
      } catch (cause) { if (active && current === epoch.current) { failures++; fail(cause); if (failures >= 3) setPollStopped(true); } }
      finally { reading = false; }
    };
    read(); const timer = setInterval(read, 5000);
    return () => { active = false; clearInterval(timer); };
  }, [user, page, api]);
  return <main className="prototype http-app">
    <header className="prototype-header"><div><h1>Toko Rina 2</h1><p>Pesanan manual dan nota digital</p></div>{user && <div><p>{user.user_id} | Peran server: {user.role}</p><button disabled={busy || state?.status === 'submitting'} onClick={() => action(async () => { await api.logout(); clearSession(); setMessage('Sesi dicabut oleh server.'); })}>Keluar</button></div>}</header>
    <aside className="prototype-notice" aria-label="Status koneksi"><strong>Alur HTTP v1, bukan sistem pembayaran.</strong><p>{online ? 'Status browser tidak membuktikan backend tersedia. Hasil hanya dikonfirmasi setelah respons server.' : 'Browser melaporkan internet terputus. Server LAN mungkin tetap tersedia; Anda masih dapat mencoba.'}</p><p>Draf retry hanya di sesi tab ini. Token tidak disimpan setelah refresh. Jangan masukkan data pelanggan asli tanpa izin.</p></aside>
    <nav aria-label="Alur utama">{pages.map(name => <button key={name} aria-current={page === name ? 'page' : undefined} onClick={() => setPage(name)}>{name}</button>)}</nav>
    {error && <p className="prototype-error" role="alert">{error}</p>}{message && <p role="status">{message}</p>}
    {!user && <section className="prototype-panel"><h2>Masuk ke server</h2><p>Gunakan akun yang disiapkan pengelola server. Peran ditentukan server.</p><form aria-label="Login server" onSubmit={event => { event.preventDefault(); action(async () => {
      const session = await api.login(credentials); api.setToken(session.access_token);
      try {
        const next = createOrderFlow(api, { userId: session.user.user_id, storage: storage || globalThis.sessionStorage, onChange: setState });
        epoch.current++; setFlow(next); setState(next.state); setUser(session.user); setCredentials({ username: '', password: '' });
      } catch (cause) { api.setToken(null); throw cause; }
      try { await loadCatalog(); } catch (cause) { fail(cause); }
    }); }}><div className="http-login"><label>Nama pengguna<input name="username" autoComplete="username" required maxLength={128} value={credentials.username} onChange={e => setCredentials({ ...credentials, username: e.target.value })} /></label><label>Kata sandi<input name="password" type="password" autoComplete="current-password" required maxLength={1000} value={credentials.password} onChange={e => setCredentials({ ...credentials, password: e.target.value })} /></label></div><div className="prototype-actions"><button className="primary" disabled={busy} type="submit">{busy ? 'Menghubungi server' : 'Masuk'}</button></div></form></section>}
    {user && page === 'Input pesanan' && <section className="prototype-panel"><h2>Input pesanan</h2><div className="prototype-actions"><button disabled={busy || state.status === 'submitting'} onClick={() => action(() => loadCatalog())}>Muat ulang katalog</button>{catalogCursor && <button disabled={busy} onClick={() => action(() => loadCatalog(catalogCursor))}>Muat katalog berikutnya</button>}</div><p>{catalogReady ? `${catalog.length} pasangan barang dan satuan dimuat${catalogCursor ? ', masih ada halaman berikutnya' : ''}.` : 'Katalog server belum tersedia. Muat ulang sebelum membuat pesanan.'} Katalog bukan informasi stok.</p><OrderForm flow={flow} state={state} catalog={catalog} catalogReady={catalogReady} busy={busy} action={action} fail={fail} setMessage={setMessage} />{state.order && <OrderDetail order={state.order} />}<p>AI belum siap. Input manual tetap tersedia.</p><button disabled>Asisten AI dinonaktifkan</button></section>}
    {user && page === 'Antrean kasir' && <section className="prototype-panel"><h2>Antrean kasir</h2><p>{canIssue ? 'Daftar operasional dari server.' : 'Hanya pesanan milik akun Anda yang dikembalikan server.'} Polling 5 detik saat tab terlihat. {lastRead && `Terakhir dibaca: ${lastRead}. Data bisa berubah setelah pembacaan.`}</p>{pollStopped && <p className="prototype-error">Polling dihentikan setelah 3 kegagalan. Muat ulang secara manual atau buka kembali Antrean kasir.</p>}<button disabled={busy} onClick={() => action(async () => { const result = await api.orders(); setOrders(result.orders); setCursor(result.next_cursor); setLastRead(new Date().toLocaleTimeString('id-ID')); })}>Muat ulang antrean</button>{!orders.length && <p>{lastRead ? 'Antrean kosong pada pembacaan terakhir.' : 'Belum ada hasil pembacaan server.'}</p>}{orders.map(order => <article key={order.order_id} className="prototype-order"><h3>{order.order_id}</h3><p>{order.customer_alias} | {order.status} | {money(order.total)}</p><button disabled={busy} onClick={() => action(async () => { setDetail(await api.order(order.order_id)); setReceipt(null); setPage('Nota digital'); })}>Buka rincian {order.order_id}</button></article>)}{cursor && <button disabled={busy} onClick={() => action(async () => { const result = await api.orders(cursor); setOrders(previous => [...new Map([...previous, ...result.orders].map(o => [o.order_id, o])).values()]); setCursor(result.next_cursor); })}>Muat pesanan berikutnya</button>}</section>}
    {user && page === 'Nota digital' && <section className="prototype-panel"><h2>Nota digital</h2><p>Rincian dari pesanan persisten server, tanpa mengetik ulang barang atau harga. Nota bukan bukti pembayaran dan tidak dikirim ke pelanggan.</p>{!detail ? <p>Buka rincian pesanan melalui Antrean kasir.</p> : <><OrderDetail order={receipt?.order || detail} />{canIssue ? <div className="prototype-actions"><button disabled={busy} onClick={() => action(async () => { const issued = await api.issueReceipt(detail.order_id); await api.order(detail.order_id); setReceipt(issued); setDetail(issued.order); })}>{receipt ? 'Baca ulang nota yang sama' : 'Terbitkan nota digital'}</button></div> : <p>Hanya kasir atau admin yang boleh menerbitkan nota.</p>}{receipt && <div aria-label="Nota server"><h3>Nota {receipt.receipt_id}</h3><p>Pesanan: {receipt.order_id}</p><p>Diterbitkan: {receipt.issued_at}</p><strong>Total server: {money(receipt.order.total)}</strong><p>Penerbitan ulang menggunakan nota dan waktu yang sama dari server, bukan pembayaran baru.</p></div>}</>}</section>}
    {page === 'Panduan' && <section className="prototype-panel"><h2>Panduan</h2><ol className="prototype-guide"><li>Masuk dengan akun server. Pilih barang dan satuan dari katalog. Isi alias, jumlah dan alamat jika dikirim.</li><li>Periksa ringkasan, lalu konfirmasi satu kali. Tunggu server menyimpan dan mengembalikan rincian.</li><li>Jika hasil belum pasti, coba ulang dengan key sama. Jangan buat pesanan baru untuk mengatasi timeout.</li><li>Kasir masuk dengan akun sendiri, membaca Antrean kasir, membuka rincian dan menerbitkan nota tanpa input ulang.</li><li>Internet terputus tidak selalu memutus server LAN. Backend tidak terjangkau bukan mode offline. Tidak ada antrean offline atau sinkronisasi otomatis LAN ke cloud.</li></ol><p>Belum menjadi bukti kesiapan produksi, uji perangkat LAN, UAT atau harga jual usaha yang sah. Gunakan data synthetic sesuai izin.</p></section>}
  </main>;
}
