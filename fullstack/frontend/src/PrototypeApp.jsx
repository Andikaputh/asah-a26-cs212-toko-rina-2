import React, { useReducer, useState } from 'react';
import { initialState, orderReducer } from './prototype/orderFlow';
import { formatRupiah } from './utils/currencyFormatter';
import './styles/prototype.css';

const pages = ['Input pesanan', 'Antrean kasir', 'Nota digital', 'Panduan'];

export default function App() {
  const [page, setPage] = useState('Panduan');
  const [state, dispatch] = useReducer(orderReducer, undefined, initialState);
  const { role, draft, orders, error, message } = state;
  const receipt = orders.find(order => order.id === state.receiptId);
  return (
    <main className="prototype">
      <header className="prototype-header">
        <div><h1>Toko Rina 2</h1><p>Prototipe alur pesanan</p></div>
        <label>Peran simulasi
          <select aria-label="Peran simulasi" value={role || ''} onChange={event => dispatch({ type: 'role', role: event.target.value })}>
            <option value="">Pilih peran simulasi</option>
            <option value="petugas">Petugas</option>
            <option value="kasir">Kasir</option>
          </select>
        </label>
      </header>
      <aside className="prototype-notice" aria-label="Status prototipe">
        <strong>Simulasi lokal. Belum terhubung ke backend.</strong>
        <p>Pemilihan peran bukan autentikasi. Data hanya di memori tab ini, hilang saat refresh. Tidak tersinkron antarperangkat.</p>
      </aside>
      <nav aria-label="Alur utama">{pages.map(name => <button key={name} type="button" aria-current={page === name ? 'page' : undefined} onClick={() => setPage(name)}>{name}</button>)}</nav>
      {error && <p className="prototype-error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <section className="prototype-panel"><h2>{page}</h2>
        {page === 'Input pesanan' && (role !== 'petugas' ? <p>Pilih Petugas untuk memasukkan pesanan simulasi.</p> : <>
          <p>Masukkan barang latihan secara manual. Harga dan satuan bukan dari katalog toko.</p>
          <form onSubmit={event => { event.preventDefault(); dispatch({ type: 'addItem', item: Object.fromEntries(new FormData(event.currentTarget)) }); }}>
            <div className="prototype-form">
              <label>Nama barang<input name="name" required maxLength={120} /></label>
              <label>Satuan<input name="unit" required maxLength={24} /></label>
              <label>Jumlah<input name="qty" type="number" min="1" step="1" required /></label>
              <label>Harga satuan (Rp)<input name="price" type="number" min="1" step="1" required /></label>
            </div>
            <div className="prototype-actions"><button type="submit">Tambah barang ke draf</button></div>
          </form>
          <h3>Draf lokal</h3>
          {!draft.length ? <p>Belum ada barang. Isi formulir lalu tambahkan ke draf.</p> : <ul>{draft.map((item, index) => <li key={index}>{item.name}: {item.qty} {item.unit} x {formatRupiah(item.price)}</li>)}</ul>}
          <div className="prototype-actions"><button className="primary" onClick={() => dispatch({ type: 'queue' })}>Tambahkan ke antrean simulasi</button><span>Setelah itu, pilih Kasir pada tab ini.</span></div>
        </>)}
        {page === 'Antrean kasir' && (role !== 'kasir' ? <p>Pilih Kasir untuk membaca antrean simulasi.</p> : <>
          <p>Data dari input Petugas pada tab browser ini, bukan dari perangkat lain atau server.</p>
          {!orders.length && <p>Antrean kosong. Pilih Petugas dan buat pesanan latihan terlebih dahulu.</p>}
          {orders.map(order => <article className="prototype-order" key={order.id}>
            <h3>{order.id} (simulasi)</h3>
            <ul>{order.items.map((item, index) => <li key={index}>{item.name}: {item.qty} {item.unit} x {formatRupiah(item.price)}</li>)}</ul>
            <p>Total: {formatRupiah(order.total)}</p>
            <button onClick={() => { dispatch({ type: 'receipt', id: order.id }); setPage('Nota digital'); }}>Lihat nota simulasi {order.id}</button>
          </article>)}
        </>)}
        {page === 'Nota digital' && (role !== 'kasir' ? <p>Pilih Kasir untuk melihat nota simulasi.</p> : !receipt ? <p>Belum ada nota dipilih. Buka Antrean kasir dan pilih pesanan.</p> : <>
          <p>Pratinjau lokal, bukan bukti pembayaran. Tidak disimpan ke server dan tidak dikirim ke pelanggan.</p>
          <div className="prototype-receipt" aria-label="Nota simulasi">
            <strong>Toko Rina 2 | Nota simulasi {receipt.id}</strong>
            <ul>{receipt.items.map((item, index) => <li key={index}>{item.name}: {item.qty} {item.unit} x {formatRupiah(item.price)} = {formatRupiah(item.qty * item.price)}</li>)}</ul>
            <strong>Total simulasi: {formatRupiah(receipt.total)}</strong>
            <p>Belum ada verifikasi pembayaran atau nomor nota resmi.</p>
          </div>
        </>)}
        {!role && <p>Pilih peran simulasi untuk mencoba alur. Tidak ada sesi pengguna otomatis.</p>}
        {page === 'Panduan' ? <ol className="prototype-guide">
          <li>Pilih Petugas, buka Input pesanan, lalu masukkan barang secara manual. Jangan gunakan data pelanggan asli.</li>
          <li>Tambahkan ke antrean simulasi. Pilih Kasir pada tab browser yang sama untuk membaca pesanan yang sama.</li>
          <li>Buka Antrean kasir, periksa rincian, lalu buat pratinjau Nota digital. Ini bukan bukti pembayaran dan tidak dikirim ke pelanggan.</li>
          <li>Untuk operasional, tetap gunakan pencatatan manual yang disepakati toko. Jangan mengandalkan prototipe sebagai arsip.</li>
        </ol> : null}
      </section>
    </main>
  );
}
