import React, { useState } from 'react';
import { money } from './order.js';
const statuses = { draft: 'Draf belum dikirim', submitting: 'Mengirim ke server', submitted: 'Tersimpan di server', unconfirmed: 'Hasil belum pasti', failed: 'Permintaan gagal' };
const FieldError = ({ id, errors }) => errors[id] ? <small className="prototype-error" id={`error-${id}`}>{errors[id]}</small> : null;
export default function OrderForm({ flow, state, catalog, catalogReady, busy, action, fail, setMessage }) {
  const [editing, setEditing] = useState(!state.confirmed);
  const { draft, errors } = state;
  const edit = value => { try { flow.edit(value); } catch (cause) { fail(cause); } };
  const updateItem = (i, values) => edit({ ...draft, items: draft.items.map((item, index) => index === i ? { ...item, ...values } : item) });
  const fieldProps = id => ({ 'aria-invalid': !!errors[id], 'aria-describedby': errors[id] ? `error-${id}` : undefined });
  return <><p role="status">{statuses[state.status]}</p>
    {state.status === 'unconfirmed' && <p className="prototype-error">Hasil pengiriman belum pasti. Coba ulang dengan key yang sama, bukan pesanan baru. Draf dan key retry dipulihkan setelah masuk kembali pada tab yang sama.</p>}
    {state.status !== 'submitted' && <>
      <form aria-label="Draf pesanan" noValidate onSubmit={e => { e.preventDefault(); const invalid = flow.review(catalog); if (!Object.keys(invalid).length) setEditing(false); }}>
        <fieldset disabled={!editing || busy || state.status === 'submitting'}><legend>Rincian pelanggan dan barang</legend>
          <div className="http-customer"><label>Alias pelanggan<input aria-label="Alias pelanggan" value={draft.customer_alias} maxLength={1000} onChange={e => edit({ ...draft, customer_alias: e.target.value })} {...fieldProps('customer_alias')} /><FieldError id="customer_alias" errors={errors} /></label>
          <label className="http-checkbox"><input type="checkbox" checked={draft.delivery_required} onChange={e => edit({ ...draft, delivery_required: e.target.checked })} />Perlu pengiriman</label>
          <label>Alamat{draft.delivery_required ? ' (wajib)' : ' (opsional)'}<textarea aria-label="Alamat" maxLength={1000} value={draft.address} onChange={e => edit({ ...draft, address: e.target.value })} {...fieldProps('address')} /><FieldError id="address" errors={errors} /></label></div>
          <FieldError id="items" errors={errors} />
          {draft.items.map((item, i) => <div className="http-line" key={i}>
            <label>Barang dan satuan {i + 1}<select aria-label={`Barang dan satuan ${i + 1}`} value={JSON.stringify([item.product_id, item.unit])} onChange={e => { const [product_id, unit] = JSON.parse(e.target.value); updateItem(i, { product_id, unit }); }} {...fieldProps(`items.${i}.product_id`)}><option value={JSON.stringify(['', ''])}>Pilih dari katalog</option>{catalog.map(p => <option key={JSON.stringify([p.product_id, p.unit])} value={JSON.stringify([p.product_id, p.unit])}>{p.name} | {p.unit} | {money(p.unit_price)}</option>)}</select><FieldError id={`items.${i}.product_id`} errors={errors} /><FieldError id={`items.${i}.unit`} errors={errors} /></label>
            <label>Jumlah {i + 1}<input aria-label={`Jumlah ${i + 1}`} inputMode="decimal" value={item.quantity} onChange={e => updateItem(i, { quantity: e.target.value })} {...fieldProps(`items.${i}.quantity`)} /><FieldError id={`items.${i}.quantity`} errors={errors} /></label>
            <button type="button" onClick={() => edit({ ...draft, items: draft.items.filter((_, index) => index !== i) })}>Hapus baris {i + 1}</button>
          </div>)}
          <div className="prototype-actions"><button type="button" disabled={!catalogReady || draft.items.length >= 20} onClick={() => edit({ ...draft, items: [...draft.items, { product_id: '', unit: '', quantity: '' }] })}>Tambah baris barang</button><button className="primary" type="submit" disabled={!catalogReady}>Periksa ringkasan</button></div>
        </fieldset>
      </form>
      {state.confirmed && !editing && <section className="http-summary" aria-label="Ringkasan konfirmasi"><h3>Konfirmasi pesanan</h3><p>Alias: {draft.customer_alias}</p><p>{draft.delivery_required ? `Pengiriman: ${draft.address}` : 'Ambil di toko'}</p><ul>{draft.items.map((item, i) => <li key={i}>{catalog.find(p => p.product_id === item.product_id && p.unit === item.unit)?.name || item.product_id}: {item.quantity} {item.unit}</li>)}</ul><p>Harga katalog ditampilkan pada pilihan barang. Harga akhir dan total ditetapkan server saat disimpan. Tidak ada pembayaran atau mutasi stok.</p><div className="prototype-actions"><button disabled={busy || state.status === 'submitting'} onClick={() => { if (state.status === 'unconfirmed' && !globalThis.confirm?.('Order mungkin sudah tersimpan. Perubahan isi dapat membuat order baru. Periksa antrean lebih dahulu. Tetap ubah?')) return; setEditing(true); }}>Ubah draf</button><button className="primary" disabled={busy || state.status === 'submitting'} onClick={() => action(async () => { await flow.submit(); setMessage('Pesanan tersimpan dan dibaca kembali dari server.'); })}>{state.status === 'unconfirmed' || state.status === 'failed' ? 'Coba ulang dengan key sama' : 'Konfirmasi dan kirim pesanan'}</button></div></section>}
    </>}
    <div className="prototype-actions"><button disabled={busy || state.status === 'submitting'} onClick={() => { if (state.status === 'unconfirmed' && !globalThis.confirm?.('Pesanan mungkin sudah tersimpan. Periksa antrean sebelum membuat pesanan baru. Tetap lanjut?')) return; try { flow.newOrder(); setEditing(true); } catch (cause) { fail(cause); } }}>Pesanan baru</button></div>
  </>;
}
