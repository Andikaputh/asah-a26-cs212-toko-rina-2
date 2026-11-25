/**
 * dynamicReports.js
 * Generator Dokumen Laporan Toko Resmi (iPOS 5 Standard).
 * Menerapkan Clean Architecture & Format Output iPOS 5 Standard (Identik dengan Berkas Cetak Resmi).
 * 100% Dinamis dari SQLite offline lokal. Jika database kosong (0 transaksi / 0 barang), menyajikan status kosong murni tanpa dummy data.
 */

import { ReportExporter } from './reportExporter.js';

function formatRp(val) {
  const num = parseInt(val) || 0;
  return num.toLocaleString('id-ID');
}

function parseUtcAwareDate(isoStr) {
  if (!isoStr) return null;
  const s = String(isoStr).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(s)) {
    return new Date(s.replace(' ', 'T') + 'Z');
  }
  return new Date(s);
}

function toLocalYmd(isoStr) {
  if (!isoStr) return '';
  const s = String(isoStr).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = parseUtcAwareDate(s);
  if (!d || isNaN(d.getTime())) return s.slice(0, 10);
  const yr = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const dy = String(d.getDate()).padStart(2, '0');
  return `${yr}-${mo}-${dy}`;
}

function getDocItems(doc) {
  if (!doc) return [];
  if (Array.isArray(doc.items)) return doc.items;
  if (typeof doc.items === 'string') {
    try { const p = JSON.parse(doc.items); if (Array.isArray(p)) return p; } catch (_) {}
  }
  if (typeof doc.items_json === 'string') {
    try { const p = JSON.parse(doc.items_json); if (Array.isArray(p)) return p; } catch (_) {}
  }
  return [];
}

function sumDocQty(doc, fallback = 1) {
  const arr = getDocItems(doc);
  if (arr.length === 0) return parseInt(doc && doc.item_count, 10) || fallback;
  return arr.reduce((sum, it) => sum + (parseInt(it.qty ?? it.quantity ?? it.jumlah, 10) || 1), 0);
}

function getTxRemainingDebt(tx) {
  if (!tx) return 0;
  const pm = String(tx.payment_method || '').toUpperCase();
  const st = String(tx.status || '').toUpperCase();
  if (st === 'PAID' || st === 'PAID_SETTLED' || st === 'LUNAS') return 0;
  const isTempo = (pm === 'TEMPO' || pm === 'BON' || pm === 'PIUTANG' || st === 'PENDING_TEMPO');
  const explicit = tx.sisa_piutang ?? tx.remaining_debt ?? tx.debt_amount;
  if (explicit !== undefined && explicit !== null && explicit !== '') {
    const val = parseInt(explicit, 10) || 0;
    if (val > 0 || !isTempo) return Math.max(0, val);
  }
  if (isTempo) {
    return Math.max(0, (parseInt(tx.grand_total, 10) || 0) - (parseInt(tx.paid_amount, 10) || 0));
  }
  return 0;
}

function getPurchaseRemainingDebt(p) {
  if (!p) return 0;
  const pm = String(p.payment_method || '').toUpperCase();
  const st = String(p.status || '').toUpperCase();
  if (st === 'PAID' || st === 'PAID_SETTLED' || st === 'LUNAS') return 0;
  const isTempo = (pm === 'TEMPO' || st === 'PENDING_TEMPO');
  if (p.debt_amount !== undefined && p.debt_amount !== null && p.debt_amount !== '') {
    const val = parseInt(p.debt_amount, 10) || 0;
    if (val > 0 || !isTempo) return Math.max(0, val);
  }
  if (isTempo) {
    return Math.max(0, (parseInt(p.grand_total ?? p.total_amount, 10) || 0) - (parseInt(p.paid_amount, 10) || 0));
  }
  return 0;
}

function formatCustOrSuppLabel(setObj, fallback = '-') {
  const arr = Array.from(setObj || []).filter(Boolean);
  return arr.length > 0 ? arr.join(', ') : fallback;
}

function formatDate(isoStr) {
  if (!isoStr) return '-';
  try {
    const d = parseUtcAwareDate(isoStr);
    if (!d || isNaN(d.getTime())) return isoStr;
    const day = String(d.getDate()).padStart(2, '0');
    const mon = String(d.getMonth() + 1).padStart(2, '0');
    const yr = d.getFullYear();
    return `${day}/${mon}/${yr}`;
  } catch (_) {
    return isoStr;
  }
}

export function getDynamicReport(repKey, filterOpts = {}) {
  const rawTxList = window.cachedTransactions || [];
  const rawPurList = window.cachedPurchases || [];
  const itemList = window.cachedMasterItems || [];
  const custList = window.cachedCustomers || [];
  const suppList = window.cachedSuppliers || [];
  const rawOpnames = window.cachedStockOpnames || [];
  const rawTransfers = window.cachedTransfers || [];
  const rawConversions = window.cachedConversions || [];
  const rawReturns = window.cachedReturns || [];
  const rawDebtPayments = window.cachedDebtPayments || [];

  const dateFrom = (filterOpts.dateFrom || '').trim();
  const dateTo = (filterOpts.dateTo || '').trim();
  const kw = (filterOpts.keyword || '').trim().toLowerCase();
  const activeDept = (filterOpts.dept || 'UTM').trim();

  const inDateRange = (isoStr) => {
    const d = toLocalYmd(isoStr);
    if (!d) return !dateFrom && !dateTo;
    if (dateFrom && d < dateFrom) return false;
    if (dateTo && d > dateTo) return false;
    return true;
  };

  const matchKw = (...fields) => {
    if (!kw) return true;
    return fields.some(f => String(f || '').toLowerCase().includes(kw));
  };

  const txList = rawTxList.filter(t =>
    inDateRange(t.created_at || t.invoice_date) &&
    matchKw(t.invoice_no, t.id, t.customer_name, t.customer_id, t.cashier_name)
  );
  const purList = rawPurList.filter(p =>
    inDateRange(p.invoice_date || p.created_at) &&
    matchKw(p.invoice_no, p.id, p.supplier_name, p.supplier_code)
  );
  const opnames = rawOpnames.filter(o =>
    inDateRange(o.date || o.created_at) &&
    matchKw(o.evidence_no, o.opname_no, o.warehouse_name, o.warehouse_id, o.notes)
  );
  const transfers = rawTransfers.filter(tr =>
    inDateRange(tr.date || tr.created_at) &&
    matchKw(
      tr.transfer_no, tr.evidence_no, tr.id,
      tr.from_warehouse_name, tr.from_warehouse, tr.from_warehouse_id,
      tr.to_warehouse_name, tr.to_warehouse, tr.to_warehouse_id,
      tr.item_name, tr.notes
    )
  );
  const conversions = rawConversions.filter(cv =>
    inDateRange(cv.created_at || cv.date) &&
    matchKw(cv.conversion_no, cv.id, cv.box_item_name, cv.piece_item_name, cv.box_uom, cv.piece_uom)
  );
  const returns = rawReturns.filter(r =>
    inDateRange(r.date || r.created_at) &&
    matchKw(r.return_no, r.invoice_no, r.contact_name, r.reason)
  );
  const debtPayments = rawDebtPayments.filter(dp =>
    inDateRange(dp.payment_date || dp.created_at) &&
    matchKw(dp.voucher_no, dp.payment_no, dp.invoice_no, dp.ref_id, dp.ref_invoice_no, dp.contact_name, dp.customer_name, dp.party_name)
  );

  const getTxCustomerName = (tx) => {
    if (!tx) return 'Pelanggan Umum';
    if (tx.customer_name && tx.customer_name !== 'CUST_UMUM') return tx.customer_name;
    if (tx.customer_id && tx.customer_id !== 'CUST_UMUM') return tx.customer_id;
    return 'Pelanggan Umum';
  };

  // Hitung rentang tanggal transaksi jika ada (gunakan tanggal lokal WIB/perangkat)
  const todayStr = toLocalYmd(new Date().toISOString());
  const nowDisplay = formatDate(todayStr);
  const filterPeriodeStr = (dateFrom || dateTo)
    ? `${dateFrom ? formatDate(dateFrom) : 'Awal'} - ${dateTo ? formatDate(dateTo) : nowDisplay}`
    : null;

  let reportData = null;

  // ==========================================
  // KATEGORI 1: LAPORAN PENJUALAN
  // ==========================================

  // 1.1 Laporan Penjualan Harian (Sesuai PENJUALAN HARIAN.pdf)
  if (repKey === 'jual-kasir' || repKey === 'jual-harian') {
    // Kelompokkan per tanggal
    const byDate = {};
    txList.forEach(tx => {
      const tgl = toLocalYmd(tx.created_at || tx.invoice_date) || todayStr;
      if (!byDate[tgl]) {
        byDate[tgl] = { count: 0, customers: new Set(), total: 0, tunai: 0, kredit: 0, debit: 0, kkredit: 0 };
      }
      byDate[tgl].customers.add(getTxCustomerName(tx));
      const gTotal = parseInt(tx.grand_total) || 0;
      const pm = (tx.payment_method || 'CASH').toUpperCase();
      byDate[tgl].count++;
      byDate[tgl].total += gTotal;

      if (pm === 'CASH' || pm === 'TUNAI') {
        byDate[tgl].tunai += gTotal;
      } else if (pm === 'TEMPO' || tx.status === 'PENDING_TEMPO') {
        byDate[tgl].kredit += gTotal;
      } else if (pm === 'DEBIT' || pm === 'BCA' || pm === 'TRANSFER') {
        byDate[tgl].debit += gTotal;
      } else {
        byDate[tgl].tunai += gTotal;
      }
    });

    const dates = Object.keys(byDate).sort();
    const periodeStr = filterPeriodeStr || (dates.length > 0
      ? `${formatDate(dates[0])} - ${formatDate(dates[dates.length - 1])}`
      : `${nowDisplay} - ${nowDisplay}`);

    let sumTrs = 0, sumTotal = 0, sumTunai = 0, sumKredit = 0, sumDebit = 0, sumKKredit = 0;
    const rows = dates.map(d => {
      const v = byDate[d];
      sumTrs += v.count;
      sumTotal += v.total;
      sumTunai += v.tunai;
      sumKredit += v.kredit;
      sumDebit += v.debit;
      sumKKredit += v.kkredit;

      return {
        cells: [
          formatDate(d),
          v.count,
          formatCustOrSuppLabel(v.customers, 'Pelanggan Umum'),
          formatRp(v.total),
          formatRp(v.tunai),
          formatRp(v.kredit),
          formatRp(v.debit),
          formatRp(v.kkredit)
        ]
      };
    });

    reportData = {
      title: "LAPORAN PENJUALAN HARIAN",
      periode: periodeStr,
      dept: "UTM",
      columns: [
        { label: "Tanggal", align: "left", width: "12%" },
        { label: "Jml Trs", align: "right", width: "8%" },
        { label: "Pelanggan", align: "left", width: "20%" },
        { label: "Total Transaksi", align: "right", width: "14%" },
        { label: "Jml Bayar Tunai", align: "right", width: "13%" },
        { label: "Jml Bayar Kredit", align: "right", width: "12%" },
        { label: "Jml Bayar K.Debit", align: "right", width: "11%" },
        { label: "Jml Bayar K.Kredit", align: "right", width: "10%" }
      ],
      rows: rows,
      grandTotalRow: [
        { value: "TOTAL :", align: "right", span: 1 },
        { value: sumTrs, align: "right" },
        { value: "-", align: "left" },
        { value: formatRp(sumTotal), align: "right" },
        { value: formatRp(sumTunai), align: "right" },
        { value: formatRp(sumKredit), align: "right" },
        { value: formatRp(sumDebit), align: "right" },
        { value: formatRp(sumKKredit), align: "right" }
      ]
    };
  }

  // 1.1b Laporan Penjualan Bulanan & Tahunan
  else if (repKey === 'jual-bulanan' || repKey === 'jual-tahunan') {
    const isYearly = repKey === 'jual-tahunan';
    const byBucket = {};
    txList.forEach(tx => {
      const rawDate = toLocalYmd(tx.created_at || tx.invoice_date) || todayStr;
      const bucket = isYearly ? rawDate.slice(0, 4) : rawDate.slice(0, 7); // YYYY or YYYY-MM
      if (!byBucket[bucket]) {
        byBucket[bucket] = { count: 0, customers: new Set(), total: 0, tunai: 0, kredit: 0, debit: 0, qris: 0 };
      }
      byBucket[bucket].customers.add(getTxCustomerName(tx));
      const gTotal = parseInt(tx.grand_total) || 0;
      const pm = (tx.payment_method || 'CASH').toUpperCase();
      byBucket[bucket].count++;
      byBucket[bucket].total += gTotal;
      if (pm === 'TEMPO' || tx.status === 'PENDING_TEMPO') byBucket[bucket].kredit += gTotal;
      else if (pm === 'DEBIT' || pm === 'BCA' || pm === 'TRANSFER') byBucket[bucket].debit += gTotal;
      else if (pm === 'QRIS') byBucket[bucket].qris += gTotal;
      else byBucket[bucket].tunai += gTotal;
    });

    const buckets = Object.keys(byBucket).sort();
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    let sumTrs = 0, sumTotal = 0, sumTunai = 0, sumKredit = 0, sumDebit = 0, sumQris = 0;

    const rows = buckets.map(b => {
      const v = byBucket[b];
      sumTrs += v.count; sumTotal += v.total; sumTunai += v.tunai;
      sumKredit += v.kredit; sumDebit += v.debit; sumQris += v.qris;
      let label = b;
      if (!isYearly && b.includes('-')) {
        const [yr, mo] = b.split('-');
        label = `${monthNames[(parseInt(mo, 10) || 1) - 1] || mo} ${yr}`;
      }
      return {
        cells: [
          label,
          v.count,
          formatCustOrSuppLabel(v.customers, 'Pelanggan Umum'),
          formatRp(v.total),
          formatRp(v.tunai),
          formatRp(v.kredit),
          formatRp(v.debit),
          formatRp(v.qris)
        ]
      };
    });

    reportData = {
      title: isYearly ? 'LAPORAN PENJUALAN TAHUNAN' : 'LAPORAN PENJUALAN BULANAN',
      periode: filterPeriodeStr || `${nowDisplay} - ${nowDisplay}`,
      dept: activeDept,
      columns: [
        { label: isYearly ? 'Tahun' : 'Bulan / Tahun', align: 'left', width: '14%' },
        { label: 'Jml Trs', align: 'right', width: '8%' },
        { label: 'Pelanggan', align: 'left', width: '20%' },
        { label: 'Total Transaksi', align: 'right', width: '14%' },
        { label: 'Bayar Tunai', align: 'right', width: '12%' },
        { label: 'Bayar Kredit', align: 'right', width: '11%' },
        { label: 'Transfer / Debit', align: 'right', width: '11%' },
        { label: 'Bayar QRIS', align: 'right', width: '10%' }
      ],
      rows,
      grandTotalRow: [
        { value: 'TOTAL :', align: 'right', span: 1 },
        { value: sumTrs, align: 'right' },
        { value: '-', align: 'left' },
        { value: formatRp(sumTotal), align: 'right' },
        { value: formatRp(sumTunai), align: 'right' },
        { value: formatRp(sumKredit), align: 'right' },
        { value: formatRp(sumDebit), align: 'right' },
        { value: formatRp(sumQris), align: 'right' }
      ]
    };
  }

  // 1.1c Laporan Retur Penjualan Kasir
  else if (repKey === 'retur-jual-lap') {
    const returJual = returns.filter(r => (r.type || '').toUpperCase() === 'RETUR_JUAL');
    let sumRetur = 0;
    const rows = returJual.map((r, idx) => {
      const amt = parseInt(r.total_amount) || 0;
      sumRetur += amt;
      return {
        cells: [idx + 1, r.return_no || r.id || '-', formatDate(r.date || r.created_at), r.invoice_no || '-', r.contact_name || 'Pelanggan Umum', r.reason || '-', formatRp(amt)]
      };
    });
    reportData = {
      title: 'LAPORAN RETUR PENJUALAN (KASIR)',
      periode: filterPeriodeStr || `${nowDisplay} - ${nowDisplay}`,
      dept: activeDept,
      columns: [
        { label: 'No', align: 'center', width: '6%' },
        { label: 'No. Retur', align: 'left', width: '18%' },
        { label: 'Tanggal', align: 'left', width: '12%' },
        { label: 'Nota Asal', align: 'left', width: '16%' },
        { label: 'Pelanggan', align: 'left', width: '18%' },
        { label: 'Alasan Retur', align: 'left', width: '16%' },
        { label: 'Total Retur', align: 'right', width: '14%' }
      ],
      rows,
      grandTotalRow: [
        { value: 'TOTAL NILAI RETUR PENJUALAN :', align: 'right', span: 6 },
        { value: formatRp(sumRetur), align: 'right' }
      ]
    };
  }

  // 1.2 Laporan Jual per Pelanggan (Sesuai PENJUALAN REKAP TGL 05 11 26.pdf)
  else if (repKey === 'jual-pelanggan') {
    const byCust = {};
    txList.forEach(tx => {
      const cName = getTxCustomerName(tx);
      if (!byCust[cName]) {
        byCust[cName] = { total: 0, tunai: 0, kredit: 0, debit: 0, kkredit: 0 };
      }
      const gTotal = parseInt(tx.grand_total) || 0;
      const pm = (tx.payment_method || 'CASH').toUpperCase();
      byCust[cName].total += gTotal;

      if (pm === 'TEMPO' || tx.status === 'PENDING_TEMPO') {
        byCust[cName].kredit += gTotal;
      } else if (pm === 'DEBIT' || pm === 'BCA' || pm === 'TRANSFER') {
        byCust[cName].debit += gTotal;
      } else {
        byCust[cName].tunai += gTotal;
      }
    });

    let sumTotal = 0, sumTunai = 0, sumKredit = 0, sumDebit = 0, sumKKredit = 0;
    const custNames = Object.keys(byCust).sort();
    const rows = custNames.map(name => {
      const v = byCust[name];
      sumTotal += v.total;
      sumTunai += v.tunai;
      sumKredit += v.kredit;
      sumDebit += v.debit;
      sumKKredit += v.kkredit;

      return {
        cells: [
          name,
          formatRp(v.total),
          formatRp(v.tunai),
          formatRp(v.kredit),
          formatRp(v.debit),
          formatRp(v.kkredit)
        ]
      };
    });

    reportData = {
      title: "LAPORAN JUAL PER PELANGGAN",
      periode: filterPeriodeStr || `${nowDisplay} - ${nowDisplay}`,
      dept: "UTM",
      columns: [
        { label: "Pelanggan", align: "left", width: "32%" },
        { label: "Total Transaksi", align: "right", width: "16%" },
        { label: "Jml Bayar Tunai", align: "right", width: "13%" },
        { label: "Jml Bayar Kredit", align: "right", width: "13%" },
        { label: "Jml Bayar K.Debit", align: "right", width: "13%" },
        { label: "Jml Bayar K.Kredit", align: "right", width: "13%" }
      ],
      rows: rows,
      grandTotalRow: [
        { value: "TOTAL :", align: "right", span: 1 },
        { value: formatRp(sumTotal), align: "right" },
        { value: formatRp(sumTunai), align: "right" },
        { value: formatRp(sumKredit), align: "right" },
        { value: formatRp(sumDebit), align: "right" },
        { value: formatRp(sumKKredit), align: "right" }
      ]
    };
  }

  // 1.3 Laporan Piutang Beredar (HANYA transaksi TEMPO/bon dengan sisa piutang > 0)
  else if (repKey === 'jual-piutang' || repKey === 'piutang-beredar') {
    const tempoTxs = txList.filter(tx => getTxRemainingDebt(tx) > 0);

    // Kelompokkan berdasarkan Pelanggan
    const byCust = {};
    let totalNilaiKredit = 0;
    let totalSisaKredit = 0;

    tempoTxs.forEach(tx => {
      const cId = tx.customer_id || 'PL0001';
      const cName = getTxCustomerName(tx);
      const key = `${cId} - ${cName}`;
      if (!byCust[key]) {
        byCust[key] = { custId: cId, custName: cName, items: [], subNilai: 0, subSisa: 0 };
      }

      const nilai = parseInt(tx.grand_total) || 0;
      const sisa = getTxRemainingDebt(tx);
      const tgl = toLocalYmd(tx.created_at || tx.invoice_date) || todayStr;
      const jt = tx.due_date || tgl;

      // Hitung umur dari JT dalam hari
      const diffDays = Math.round((new Date().getTime() - new Date(jt).getTime()) / (1000 * 3600 * 24));
      const umurStr = isNaN(diffDays) ? '0' : (diffDays > 0 ? `+${diffDays}` : `${diffDays}`);

      byCust[key].items.push({
        invoice: tx.invoice_no || tx.id,
        tgl: formatDate(tgl),
        jt: formatDate(jt),
        nilai: formatRp(nilai),
        sisa: formatRp(sisa),
        umur: umurStr
      });

      byCust[key].subNilai += nilai;
      byCust[key].subSisa += sisa;
      totalNilaiKredit += nilai;
      totalSisaKredit += sisa;
    });

    const rows = [];
    Object.keys(byCust).forEach(k => {
      const group = byCust[k];
      rows.push({
        isGroupHeader: true,
        content: `<span class="font-mono text-gray-500 mr-2">IDR</span> <span class="font-mono font-bold mr-3 text-sky-800">${group.custId}</span> <span class="font-bold">${group.custName}</span>`
      });

      group.items.forEach(itm => {
        rows.push({
          cells: [itm.invoice, itm.tgl, itm.jt, itm.nilai, itm.sisa, itm.umur]
        });
      });

      rows.push({
        isSubTotal: true,
        span: 4,
        label: "Sub Total :",
        value: `<span class="inline-block w-28 text-right font-mono">${formatRp(group.subNilai)}</span> <span class="inline-block w-28 text-right font-mono ml-4">${formatRp(group.subSisa)}</span>`
      });
    });

    reportData = {
      title: "LAPORAN PIUTANG BEREDAR",
      periode: `SAMPAI : ${nowDisplay}`,
      dept: "UTM",
      columns: [
        { label: "No Transaksi", align: "left", width: "18%" },
        { label: "Tanggal", align: "left", width: "14%" },
        { label: "Tanggal JT", align: "left", width: "14%" },
        { label: "Nilai Kredit", align: "right", width: "18%" },
        { label: "Sisa Kredit", align: "right", width: "18%" },
        { label: "Umur dari JT", align: "right", width: "18%" }
      ],
      rows: rows,
      grandTotalRow: [
        { value: "TOTAL KESELURUHAN :", align: "right", span: 3 },
        { value: formatRp(totalNilaiKredit), align: "right" },
        { value: formatRp(totalSisaKredit), align: "right" },
        { value: "-", align: "right" }
      ]
    };
  }

  // 1.4 Laporan Pembayaran Piutang (Sesuai PEMBAYARAN PIUTANG.pdf)
  else if (repKey === 'bayar-piutang-lap' || repKey === 'jual-piutang-bayar') {
    const payRows = debtPayments.filter(p => p.type === 'PIUTANG_PELANGGAN' || p.type === 'PIUTANG');
    let totalBayar = 0;
    const rows = payRows.map(p => {
      const amt = parseInt(p.amount) || 0;
      totalBayar += amt;
      const party = p.contact_name || p.party_name || p.customer_name || 'Pelanggan';
      return {
        cells: [
          p.payment_no || p.ref_no || `BP-${p.id}`,
          formatDate(p.created_at || p.payment_date),
          party,
          p.payment_method || 'Tunai',
          p.ref_id || p.ref_invoice_no || '-',
          '0',
          formatRp(amt)
        ]
      };
    });

    reportData = {
      title: "LAPORAN PEMBAYARAN PIUTANG",
      periode: filterPeriodeStr || `01/${new Date().getMonth() + 1}/${new Date().getFullYear()} - ${nowDisplay}`,
      dept: "UTM",
      columns: [
        { label: "No Transaksi", align: "left", width: "20%" },
        { label: "Tanggal", align: "left", width: "12%" },
        { label: "Pelanggan", align: "left", width: "26%" },
        { label: "Cara Byr", align: "left", width: "10%" },
        { label: "No Transaksi Bon", align: "left", width: "12%" },
        { label: "Potongan", align: "right", width: "8%" },
        { label: "Jumlah Bayar", align: "right", width: "12%" }
      ],
      rows: rows,
      grandTotalRow: [
        { value: "TOTAL :", align: "right", span: 5 },
        { value: "0", align: "right" },
        { value: formatRp(totalBayar), align: "right" }
      ]
    };
  }

  // 1.5 Laporan Penjualan per Item Barang
  else if (repKey === 'jual-item') {
    const itemMap = {};
    txList.forEach(tx => {
      const custName = getTxCustomerName(tx);
      const txItems = getDocItems(tx);
      txItems.forEach(itm => {
        const k = (itm.item_name || itm.name || 'Produk').trim();
        if (!itemMap[k]) {
          itemMap[k] = { name: k, unit: (itm.uom || itm.satuan || 'PCS').toUpperCase(), customers: new Set(), qty: 0, omzet: 0 };
        }
        itemMap[k].customers.add(custName);
        const q = parseInt(itm.qty ?? itm.quantity ?? itm.jumlah, 10) || 1;
        const pr = parseInt(itm.price, 10) || 0;
        const sub = parseInt(itm.subtotal, 10) || (q * pr);
        itemMap[k].qty += q;
        itemMap[k].omzet += sub;
      });
    });

    let sumQty = 0, sumOmzet = 0;
    const rows = Object.keys(itemMap).map((k, idx) => {
      const it = itemMap[k];
      sumQty += it.qty;
      sumOmzet += it.omzet;
      return {
        cells: [
          idx + 1,
          it.name,
          formatCustOrSuppLabel(it.customers, 'Pelanggan Umum'),
          `${it.qty} ${it.unit}`,
          formatRp(Math.round(it.omzet / (it.qty || 1))),
          formatRp(it.omzet)
        ]
      };
    });

    reportData = {
      title: "LAPORAN PENJUALAN PER ITEM PRODUK",
      periode: filterPeriodeStr || `${nowDisplay} - ${nowDisplay}`,
      dept: "UTM",
      columns: [
        { label: "No", align: "center", width: "6%" },
        { label: "Nama Item Produk", align: "left", width: "30%" },
        { label: "Pelanggan (Pembeli)", align: "left", width: "22%" },
        { label: "Total Kuantiti Terjual", align: "center", width: "16%" },
        { label: "Rata-rata Harga", align: "right", width: "13%" },
        { label: "Total Omzet (Rp)", align: "right", width: "13%" }
      ],
      rows: rows,
      grandTotalRow: [
        { value: "TOTAL KESELURUHAN :", align: "right", span: 3 },
        { value: `${sumQty} Total Qty`, align: "center" },
        { value: "-", align: "right" },
        { value: formatRp(sumOmzet), align: "right" }
      ]
    };
  }

  // ==========================================
  // KATEGORI 2: LAPORAN PEMBELIAN
  // ==========================================

  // 2.1 Laporan Pembelian Rekap / Harian / Bulanan / Tahunan
  else if (repKey === 'beli-rekap' || repKey === 'beli-harian' || repKey === 'beli-bulanan' || repKey === 'beli-tahunan') {
    if (repKey === 'beli-harian' || repKey === 'beli-bulanan' || repKey === 'beli-tahunan') {
      const byPeriod = {};
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      purList.forEach(p => {
        const rawDate = toLocalYmd(p.invoice_date || p.created_at) || todayStr;
        const key = repKey === 'beli-tahunan' ? rawDate.slice(0, 4) : (repKey === 'beli-bulanan' ? rawDate.slice(0, 7) : rawDate);
        if (!byPeriod[key]) byPeriod[key] = { count: 0, qty: 0, suppliers: new Set(), total: 0, tunai: 0, kredit: 0 };
        byPeriod[key].suppliers.add(p.supplier_name || p.supplier_code || 'Supplier Umum');
        const gTotal = parseInt(p.grand_total ?? p.total_amount) || 0;
        const itemQty = sumDocQty(p, 1);
        const pm = (p.payment_method || 'CASH').toUpperCase();
        const isTempo = pm === 'TEMPO' || (parseInt(p.debt_amount) || 0) > 0;
        byPeriod[key].count++;
        byPeriod[key].qty += itemQty;
        byPeriod[key].total += gTotal;
        if (isTempo) byPeriod[key].kredit += gTotal;
        else byPeriod[key].tunai += gTotal;
      });
      const keys = Object.keys(byPeriod).sort();
      let sumCnt = 0, sumQty = 0, sumTot = 0, sumCash = 0, sumCred = 0;
      const rows = keys.map(k => {
        const v = byPeriod[k];
        sumCnt += v.count; sumQty += v.qty; sumTot += v.total; sumCash += v.tunai; sumCred += v.kredit;
        let lbl = k;
        if (repKey === 'beli-harian') lbl = formatDate(k);
        else if (repKey === 'beli-bulanan' && k.includes('-')) {
          const [yr, mo] = k.split('-');
          lbl = `${monthNames[(parseInt(mo, 10) || 1) - 1] || mo} ${yr}`;
        }
        return {
          cells: [
            lbl,
            v.count,
            formatCustOrSuppLabel(v.suppliers, 'Supplier Umum'),
            v.qty,
            formatRp(v.total),
            formatRp(v.tunai),
            formatRp(v.kredit)
          ]
        };
      });
      const titleMap = {
        'beli-harian': 'LAPORAN PEMBELIAN HARIAN (PER TANGGAL)',
        'beli-bulanan': 'LAPORAN PEMBELIAN BULANAN',
        'beli-tahunan': 'LAPORAN PEMBELIAN TAHUNAN'
      };
      reportData = {
        title: titleMap[repKey],
        periode: filterPeriodeStr || `${nowDisplay} - ${nowDisplay}`,
        dept: activeDept,
        columns: [
          { label: repKey === 'beli-tahunan' ? 'Tahun' : (repKey === 'beli-bulanan' ? 'Bulan' : 'Tanggal'), align: 'left', width: '14%' },
          { label: 'Jml Faktur', align: 'right', width: '10%' },
          { label: 'Supplier (Distributor)', align: 'left', width: '24%' },
          { label: 'Jml Item (Qty)', align: 'right', width: '12%' },
          { label: 'Total Pembelian', align: 'right', width: '14%' },
          { label: 'Bayar Tunai', align: 'right', width: '13%' },
          { label: 'Hutang (Tempo)', align: 'right', width: '13%' }
        ],
        rows,
        grandTotalRow: [
          { value: 'TOTAL :', align: 'right', span: 1 },
          { value: sumCnt, align: 'right' },
          { value: '-', align: 'left' },
          { value: sumQty, align: 'right' },
          { value: formatRp(sumTot), align: 'right' },
          { value: formatRp(sumCash), align: 'right' },
          { value: formatRp(sumCred), align: 'right' }
        ]
      };
    } else {
      let sumJmlItem = 0, sumSubTotal = 0, sumTotalAkhir = 0, sumBayarTunai = 0, sumBayarKredit = 0;

      const rows = purList.map(p => {
        const gTotal = parseInt(p.grand_total ?? p.total_amount) || 0;
        const pm = (p.payment_method || 'CASH').toUpperCase();
        const itemCount = sumDocQty(p, 1);
        const isTempo = pm === 'TEMPO' || (parseInt(p.debt_amount) || 0) > 0;
        const bayarTunai = isTempo ? 0 : gTotal;
        const bayarKredit = isTempo ? gTotal : 0;

        sumJmlItem += itemCount;
        sumSubTotal += gTotal;
        sumTotalAkhir += gTotal;
        sumBayarTunai += bayarTunai;
        sumBayarKredit += bayarKredit;

        return {
          cells: [
            p.invoice_no || p.id,
            formatDate(p.invoice_date || p.created_at),
            p.dept || activeDept,
            p.supplier_name || p.supplier_code || 'Supplier Umum',
            itemCount,
            formatRp(gTotal),
            '0',
            '0',
            '0',
            formatRp(gTotal),
            formatRp(bayarTunai),
            formatRp(bayarKredit)
          ]
        };
      });

      reportData = {
        title: "LAPORAN PEMBELIAN REKAP",
        periode: filterPeriodeStr || `01/${new Date().getMonth() + 1}/${new Date().getFullYear()} - ${nowDisplay}`,
        dept: activeDept,
        columns: [
          { label: "No Transaksi", align: "left", width: "16%" },
          { label: "Tanggal", align: "left", width: "10%" },
          { label: "Dept.", align: "center", width: "6%" },
          { label: "Supplier", align: "left", width: "12%" },
          { label: "Jml Item", align: "right", width: "7%" },
          { label: "Sub Total", align: "right", width: "10%" },
          { label: "Pot. %", align: "right", width: "5%" },
          { label: "Pajak", align: "right", width: "5%" },
          { label: "Biaya Lain", align: "right", width: "6%" },
          { label: "Total Akhir", align: "right", width: "10%" },
          { label: "Bayar Tunai", align: "right", width: "10%" },
          { label: "Bayar Kredit", align: "right", width: "10%" }
        ],
        rows: rows,
        summaryBox: [
          { label: "Jumlah Item", value: sumJmlItem },
          { label: "Sub Total", value: formatRp(sumSubTotal) },
          { label: "Potongan", value: "0" },
          { label: "Pajak", value: "0" },
          { label: "Biaya Lain", value: "0" },
          { label: "Total Akhir", value: formatRp(sumTotalAkhir) },
          { label: "Bayar Tunai", value: formatRp(sumBayarTunai) },
          { label: "Bayar Kredit", value: formatRp(sumBayarKredit) }
        ]
      };
    }
  }

  // 2.1b Laporan Retur Pembelian Distributor
  else if (repKey === 'retur-beli-lap') {
    const returBeli = returns.filter(r => (r.type || '').toUpperCase() === 'RETUR_BELI');
    let sumRetur = 0;
    const rows = returBeli.map((r, idx) => {
      const amt = parseInt(r.total_amount) || 0;
      sumRetur += amt;
      return {
        cells: [idx + 1, r.return_no || r.id || '-', formatDate(r.date || r.created_at), r.invoice_no || '-', r.contact_name || 'Supplier', r.reason || '-', formatRp(amt)]
      };
    });
    reportData = {
      title: 'LAPORAN RETUR PEMBELIAN DISTRIBUTOR',
      periode: filterPeriodeStr || `${nowDisplay} - ${nowDisplay}`,
      dept: activeDept,
      columns: [
        { label: 'No', align: 'center', width: '6%' },
        { label: 'No. Retur', align: 'left', width: '18%' },
        { label: 'Tanggal', align: 'left', width: '12%' },
        { label: 'Faktur Beli', align: 'left', width: '16%' },
        { label: 'Supplier', align: 'left', width: '18%' },
        { label: 'Alasan Retur', align: 'left', width: '16%' },
        { label: 'Nilai Potong', align: 'right', width: '14%' }
      ],
      rows,
      grandTotalRow: [
        { value: 'TOTAL NILAI RETUR PEMBELIAN :', align: 'right', span: 6 },
        { value: formatRp(sumRetur), align: 'right' }
      ]
    };
  }

  // 2.2 Laporan Hutang Beredar Supplier (HANYA faktur pembelian TEMPO dengan sisa hutang > 0)
  else if (repKey === 'beli-hutang' || repKey === 'hutang-beredar') {
    const tempoPurs = purList.filter(p => getPurchaseRemainingDebt(p) > 0);

    const bySupp = {};
    let totalNilaiKredit = 0;
    let totalSisaKredit = 0;

    tempoPurs.forEach(p => {
      const sId = p.supplier_code || 'SP0001';
      const sName = p.supplier_name || 'PT Distributor Utama';
      const key = `${sId} - ${sName}`;
      if (!bySupp[key]) {
        bySupp[key] = { suppId: sId, suppName: sName, items: [], subNilai: 0, subSisa: 0 };
      }

      const nilai = parseInt(p.grand_total ?? p.total_amount) || 0;
      const sisa = getPurchaseRemainingDebt(p);
      const tgl = toLocalYmd(p.invoice_date || p.created_at) || todayStr;
      const jt = p.due_date || tgl;
      const diffDays = Math.round((new Date().getTime() - new Date(jt).getTime()) / (1000 * 3600 * 24));
      const umurStr = isNaN(diffDays) ? '0' : (diffDays > 0 ? `+${diffDays}` : `${diffDays}`);

      bySupp[key].items.push({
        invoice: p.invoice_no || p.id,
        tgl: formatDate(tgl),
        jt: formatDate(jt),
        nilai: formatRp(nilai),
        sisa: formatRp(sisa),
        umur: umurStr
      });

      bySupp[key].subNilai += nilai;
      bySupp[key].subSisa += sisa;
      totalNilaiKredit += nilai;
      totalSisaKredit += sisa;
    });

    const rows = [];
    Object.keys(bySupp).forEach(k => {
      const group = bySupp[k];
      rows.push({
        isGroupHeader: true,
        content: `<span class="font-mono text-gray-500 mr-2">IDR</span> <span class="font-mono font-bold mr-3 text-amber-800">${group.suppId}</span> <span class="font-bold">${group.suppName}</span>`
      });

      group.items.forEach(itm => {
        rows.push({
          cells: [itm.invoice, itm.tgl, itm.jt, itm.nilai, itm.sisa, itm.umur]
        });
      });

      rows.push({
        isSubTotal: true,
        span: 4,
        label: "Sub Total :",
        value: `<span class="inline-block w-28 text-right font-mono">${formatRp(group.subNilai)}</span> <span class="inline-block w-28 text-right font-mono ml-4">${formatRp(group.subSisa)}</span>`
      });
    });

    reportData = {
      title: "LAPORAN HUTANG BEREDAR SUPPLIER",
      periode: `SAMPAI : ${nowDisplay}`,
      dept: "UTM",
      columns: [
        { label: "No Transaksi", align: "left", width: "18%" },
        { label: "Tanggal", align: "left", width: "14%" },
        { label: "Tanggal JT", align: "left", width: "14%" },
        { label: "Nilai Tagihan", align: "right", width: "18%" },
        { label: "Sisa Hutang", align: "right", width: "18%" },
        { label: "Umur dari JT", align: "right", width: "18%" }
      ],
      rows: rows,
      grandTotalRow: [
        { value: "TOTAL KESELURUHAN :", align: "right", span: 3 },
        { value: formatRp(totalNilaiKredit), align: "right" },
        { value: formatRp(totalSisaKredit), align: "right" },
        { value: "-", align: "right" }
      ]
    };
  }

  // ==========================================
  // KATEGORI 3: LAPORAN MASTER DATA
  // ==========================================

  // 3.1 Daftar Item / Produk Toko (Sesuai DAFTAR ITEM.pdf)
  else if (repKey === 'daftar-item' || repKey === 'stok-posisi') {
    const rows = itemList.map(it => {
      const stok = parseInt(it.stock) || 0;
      const unit = it.base_uom || 'PCS';
      const price = parseInt(it.sell_price) || 0;
      return {
        cells: [
          it.barcode || it.id,
          it.name,
          it.brand || '-',
          it.category || 'MNM',
          it.rack || '-',
          `${stok} ${unit}`,
          formatRp(price)
        ]
      };
    });

    reportData = {
      title: "DAFTAR ITEM",
      periode: "",
      dept: "",
      columns: [
        { label: "Kode Item", align: "left", width: "14%" },
        { label: "Nama Item", align: "left", width: "32%" },
        { label: "Merek", align: "left", width: "10%" },
        { label: "Jenis", align: "center", width: "8%" },
        { label: "Rak", align: "center", width: "8%" },
        { label: "Stok Satuan", align: "right", width: "14%" },
        { label: "Harga Jual", align: "right", width: "14%" }
      ],
      rows: rows,
      grandTotalRow: [
        { value: `TOTAL ITEM: ${itemList.length} Macam Barang Terdaftar`, align: "left", span: 7 }
      ]
    };
  }

  // 3.2 Daftar Pelanggan (Sesuai DAFTAR PELANGGAN.pdf)
  else if (repKey === 'daftar-pelanggan') {
    const rows = custList.map(c => {
      return {
        cells: [
          c.code || c.id,
          c.name,
          c.address || '-',
          c.city || '-',
          c.province || '-',
          c.phone || '-'
        ]
      };
    });

    reportData = {
      title: "DAFTAR PELANGGAN",
      periode: "",
      dept: "",
      columns: [
        { label: "Kode", align: "left", width: "14%" },
        { label: "Nama", align: "left", width: "30%" },
        { label: "Alamat", align: "left", width: "24%" },
        { label: "Kota", align: "left", width: "10%" },
        { label: "Provinsi", align: "left", width: "10%" },
        { label: "Telepon", align: "left", width: "12%" }
      ],
      rows: rows,
      grandTotalRow: [
        { value: `TOTAL PELANGGAN: ${custList.length} Kontak Terdaftar`, align: "left", span: 6 }
      ]
    };
  }

  // 3.3 Daftar Supplier (Sesuai DAFTAR SUPPLIER.pdf)
  else if (repKey === 'daftar-supplier') {
    const rows = suppList.map(s => {
      return {
        cells: [
          s.code || s.id,
          s.name,
          s.address || '-',
          s.city || '-',
          s.province || '-',
          s.phone || '-'
        ]
      };
    });

    reportData = {
      title: "DAFTAR SUPPLIER",
      periode: "",
      dept: "",
      columns: [
        { label: "Kode", align: "left", width: "14%" },
        { label: "Nama", align: "left", width: "30%" },
        { label: "Alamat", align: "left", width: "24%" },
        { label: "Kota", align: "left", width: "10%" },
        { label: "Provinsi", align: "left", width: "10%" },
        { label: "Telepon", align: "left", width: "12%" }
      ],
      rows: rows,
      grandTotalRow: [
        { value: `TOTAL SUPPLIER: ${suppList.length} Distributor Terdaftar`, align: "left", span: 6 }
      ]
    };
  }

  // ==========================================
  // KATEGORI 4: LAPORAN PERSEDIAAN & AUDIT
  // ==========================================

  // 4.1 Laporan Stok Opname Fisik
  else if (repKey === 'stok-opname-lap') {
    const rows = opnames.map((op, idx) => {
      const diffQty = op.total_diff_qty ?? op.qty_diff ?? 0;
      const diffRp = op.total_diff_rp ?? op.diff_value ?? 0;
      return {
        cells: [
          idx + 1,
          op.opname_no || op.evidence_no || op.id || `OP-${idx + 1}`,
          formatDate(op.date || op.created_at),
          op.account_code || '5-2200 Penyesuaian Persediaan',
          op.warehouse_name || op.warehouse_id || 'GUDANG UTAMA',
          op.notes || 'Opname Rutin Fisik',
          `${op.total_items || 1} Item`,
          diffQty !== undefined ? `${diffQty > 0 ? '+' : ''}${diffQty}` : '0 (Cocok)',
          formatRp(diffRp),
          op.status || 'SELESAI'
        ]
      };
    });

    reportData = {
      title: "LAPORAN AUDIT STOK OPNAME FISIK",
      periode: filterPeriodeStr || `${nowDisplay} - ${nowDisplay}`,
      dept: activeDept,
      columns: [
        { label: "No", align: "center", width: "5%" },
        { label: "No. Bukti", align: "left", width: "15%" },
        { label: "Tanggal", align: "left", width: "10%" },
        { label: "Kode Akun", align: "left", width: "18%" },
        { label: "Gudang", align: "left", width: "12%" },
        { label: "Keterangan", align: "left", width: "16%" },
        { label: "Total Item", align: "center", width: "8%" },
        { label: "Selisih (+/-)", align: "center", width: "8%" },
        { label: "Nilai Selisih (Rp)", align: "right", width: "12%" },
        { label: "Status", align: "center", width: "8%" }
      ],
      rows: rows,
      grandTotalRow: [
        { value: `TOTAL BERITA ACARA AUDIT OPNAME: ${opnames.length}`, align: "left", span: 10 }
      ]
    };
  }

  // 4.2 Laporan Nilai Aset Stok Fisik Toko & Nilai Mutasi Item
  else if (repKey === 'stok-valuasi') {
    let totalAsetBeli = 0;
    let totalAsetJual = 0;

    const rows = itemList.map((it, idx) => {
      const stok = parseInt(it.stock) || 0;
      const hpp = parseInt(it.buy_price) || 0;
      const jual = parseInt(it.sell_price) || 0;
      const subBeli = stok * hpp;
      const subJual = stok * jual;
      totalAsetBeli += subBeli;
      totalAsetJual += subJual;

      return {
        cells: [
          idx + 1,
          it.barcode || it.id,
          it.name,
          `${stok} ${it.base_uom || 'PCS'}`,
          formatRp(hpp),
          formatRp(subBeli),
          formatRp(jual),
          formatRp(subJual)
        ]
      };
    });

    reportData = {
      title: "LAPORAN NILAI & VALUASI PERSEDIAAN ITEM",
      periode: `PER : ${nowDisplay}`,
      dept: "UTM",
      columns: [
        { label: "No", align: "center", width: "5%" },
        { label: "Kode Item", align: "left", width: "15%" },
        { label: "Nama Item", align: "left", width: "30%" },
        { label: "Stok Fisik", align: "right", width: "10%" },
        { label: "Harga Pokok (HPP)", align: "right", width: "10%" },
        { label: "Total Aset HPP", align: "right", width: "10%" },
        { label: "Harga Jual", align: "right", width: "10%" },
        { label: "Potensi Omzet", align: "right", width: "10%" }
      ],
      rows: rows,
      grandTotalRow: [
        { value: "TOTAL NILAI VALUASI ASET BARANG :", align: "right", span: 5 },
        { value: formatRp(totalAsetBeli), align: "right" },
        { value: "-", align: "center" },
        { value: formatRp(totalAsetJual), align: "right" }
      ]
    };
  }

  else if (repKey === 'stok-mutasi-nilai') {
    const matchItemLine = (line, itm) => {
      const lineId = String(line.item_id || line.barcode || line.productId || line.id || '').trim().toLowerCase();
      const itId = String(itm.id || '').trim().toLowerCase();
      const itBc = String(itm.barcode || '').trim().toLowerCase();
      if (lineId && (lineId === itId || lineId === itBc)) return true;
      const lineNm = String(line.item_name || line.name || '').trim().toLowerCase();
      const itNm = String(itm.name || '').trim().toLowerCase();
      return lineNm && itNm && (lineNm === itNm || lineNm.startsWith(itNm));
    };
    let sumMasuk = 0, sumKeluar = 0, sumAkhir = 0, totalAsetHpp = 0;
    const rows = itemList.map((it, idx) => {
      const stok = parseInt(it.stock) || 0;
      const hpp = parseInt(it.buy_price) || 0;
      let masuk = 0;
      purList.forEach(p => {
        getDocItems(p).forEach(pi => {
          if (matchItemLine(pi, it)) masuk += (parseInt(pi.qty ?? pi.quantity ?? pi.jumlah, 10) || 1);
        });
      });
      let keluar = 0;
      txList.forEach(t => {
        getDocItems(t).forEach(ti => {
          if (matchItemLine(ti, it)) keluar += (parseInt(ti.qty ?? ti.quantity ?? ti.jumlah, 10) || 1);
        });
      });
      const saldoAwal = Math.max(0, stok - masuk + keluar);
      const subBeli = stok * hpp;
      sumMasuk += masuk;
      sumKeluar += keluar;
      sumAkhir += stok;
      totalAsetHpp += subBeli;
      return {
        cells: [
          idx + 1,
          it.barcode || it.id,
          it.name,
          it.base_uom || 'PCS',
          saldoAwal,
          masuk > 0 ? `+${masuk}` : '0',
          keluar > 0 ? `-${keluar}` : '0',
          stok,
          formatRp(hpp),
          formatRp(subBeli)
        ]
      };
    });
    reportData = {
      title: "LAPORAN NILAI & MUTASI PERSEDIAAN ITEM",
      periode: filterPeriodeStr || `PER : ${nowDisplay}`,
      dept: activeDept,
      columns: [
        { label: "No", align: "center", width: "5%" },
        { label: "Kode Item", align: "left", width: "14%" },
        { label: "Nama Item", align: "left", width: "24%" },
        { label: "Satuan", align: "center", width: "8%" },
        { label: "Saldo Awal", align: "right", width: "8%" },
        { label: "Masuk (+)", align: "right", width: "8%" },
        { label: "Keluar (-)", align: "right", width: "8%" },
        { label: "Stok Akhir", align: "right", width: "8%" },
        { label: "HPP", align: "right", width: "8%" },
        { label: "Nilai Aset", align: "right", width: "9%" }
      ],
      rows,
      grandTotalRow: [
        { value: "TOTAL MUTASI & NILAI PERSEDIAAN :", align: "right", span: 5 },
        { value: `+${sumMasuk}`, align: "right" },
        { value: `-${sumKeluar}`, align: "right" },
        { value: sumAkhir, align: "right" },
        { value: "-", align: "center" },
        { value: formatRp(totalAsetHpp), align: "right" }
      ]
    };
  }

  // 4.2b Laporan Pemindahan Antar Gudang & Pemecahan Barang (iPOS 5)
  else if (repKey === 'stok-transfer-lap') {
    const rows = transfers.map((tr, idx) => {
      const fromWh = tr.from_warehouse_name || tr.from_warehouse || tr.from_warehouse_id || 'Gudang Utama';
      const toWh = tr.to_warehouse_name || tr.to_warehouse || tr.to_warehouse_id || 'Rak Toko Depan';
      const itemText = tr.item_name
        ? `${tr.item_name} (${parseInt(tr.qty, 10) || 1} ${tr.uom || 'PCS'})`
        : (tr.items_summary || '-');
      return {
        cells: [
          idx + 1,
          tr.transfer_no || tr.evidence_no || tr.id || '-',
          formatDate(tr.date || tr.created_at),
          fromWh,
          toWh,
          itemText,
          tr.notes || '-'
        ]
      };
    });
    reportData = {
      title: 'LAPORAN PEMINDAHAN ANTAR GUDANG',
      periode: filterPeriodeStr || `${nowDisplay} - ${nowDisplay}`,
      dept: activeDept,
      columns: [
        { label: 'No', align: 'center', width: '6%' },
        { label: 'No. Bukti', align: 'left', width: '16%' },
        { label: 'Tanggal', align: 'left', width: '12%' },
        { label: 'Gudang Asal', align: 'left', width: '18%' },
        { label: 'Gudang Tujuan', align: 'left', width: '18%' },
        { label: 'Item / Qty', align: 'left', width: '16%' },
        { label: 'Keterangan', align: 'left', width: '14%' }
      ],
      rows,
      grandTotalRow: [
        { value: `TOTAL TRANSFER GUDANG: ${transfers.length} Bukti`, align: 'left', span: 7 }
      ]
    };
  }

  else if (repKey === 'stok-pecah-lap') {
    let sumBox = 0;
    let sumAdded = 0;
    const rows = conversions.map((cv, idx) => {
      const bQty = parseInt(cv.box_qty, 10) || 0;
      const ratio = parseInt(cv.conversion_ratio, 10) || 1;
      const pAdd = parseInt(cv.piece_added, 10) || (bQty * ratio);
      sumBox += bQty;
      sumAdded += pAdd;
      return {
        cells: [
          idx + 1,
          cv.conversion_no || cv.id || '-',
          formatDate(cv.created_at || cv.date),
          cv.box_item_name || cv.box_item_id || '-',
          `-${bQty} ${cv.box_uom || 'DUS'}`,
          `1 : ${ratio}`,
          cv.piece_item_name || cv.piece_item_id || '-',
          `+${pAdd} ${cv.piece_uom || 'PCS'}`
        ]
      };
    });
    reportData = {
      title: 'LAPORAN PEMECAHAN BARANG (KONVERSI SATUAN)',
      periode: filterPeriodeStr || `${nowDisplay} - ${nowDisplay}`,
      dept: activeDept,
      columns: [
        { label: 'No', align: 'center', width: '5%' },
        { label: 'No. Bukti', align: 'left', width: '14%' },
        { label: 'Tanggal', align: 'left', width: '11%' },
        { label: 'Barang Asal (Kemasan)', align: 'left', width: '24%' },
        { label: 'Jml Dipecah', align: 'right', width: '11%' },
        { label: 'Rasio', align: 'center', width: '8%' },
        { label: 'Barang Tujuan (Eceran)', align: 'left', width: '17%' },
        { label: 'Hasil Masuk', align: 'right', width: '10%' }
      ],
      rows,
      grandTotalRow: [
        { value: `TOTAL KONVERSI (${conversions.length} Bukti) :`, align: 'right', span: 4 },
        { value: `-${sumBox}`, align: 'right' },
        { value: '-', align: 'center' },
        { value: 'Total Hasil Pecah :', align: 'right' },
        { value: `+${sumAdded}`, align: 'right' }
      ]
    };
  }

  else if (repKey === 'stok-tanggal') {
    const targetDate = dateTo || todayStr;
    const matchLineItem = (ln, it) => {
      const lid = String(ln.item_id || ln.barcode || ln.productId || ln.id || '').trim().toLowerCase();
      const itId = String(it.id || '').trim().toLowerCase();
      const itBc = String(it.barcode || '').trim().toLowerCase();
      if (lid && (lid === itId || lid === itBc)) return true;
      const lnm = String(ln.item_name || ln.name || '').trim().toLowerCase();
      const itNm = String(it.name || '').trim().toLowerCase();
      return lnm && itNm && (lnm === itNm || lnm.startsWith(itNm));
    };
    let sumQty = 0, sumNilai = 0;
    const rows = itemList.map((it, idx) => {
      let stokPadaTgl = parseInt(it.stock) || 0;
      // Koreksi balik transaksi/pembelian yang terjadi SETELAH targetDate untuk rekonstruksi stok per tanggal
      rawTxList.forEach(t => {
        const td = toLocalYmd(t.created_at || t.invoice_date);
        if (td && td > targetDate) {
          getDocItems(t).forEach(ti => {
            if (matchLineItem(ti, it)) {
              stokPadaTgl += parseInt(ti.qty ?? ti.quantity ?? ti.jumlah, 10) || 0;
            }
          });
        }
      });
      rawPurList.forEach(p => {
        const pd = toLocalYmd(p.invoice_date || p.created_at);
        if (pd && pd > targetDate) {
          getDocItems(p).forEach(pi => {
            if (matchLineItem(pi, it)) {
              stokPadaTgl = Math.max(0, stokPadaTgl - (parseInt(pi.qty ?? pi.quantity ?? pi.jumlah, 10) || 0));
            }
          });
        }
      });
      const hpp = parseInt(it.buy_price) || 0;
      const nilai = stokPadaTgl * hpp;
      sumQty += stokPadaTgl;
      sumNilai += nilai;
      return {
        cells: [idx + 1, it.barcode || it.id || '-', it.name || '-', it.base_uom || 'PCS', stokPadaTgl, formatRp(hpp), formatRp(nilai)]
      };
    });

    reportData = {
      title: 'LAPORAN POSISI STOK PER TANGGAL (iPOS 5)',
      periode: `PER TANGGAL : ${formatDate(targetDate)}`,
      dept: activeDept,
      columns: [
        { label: 'No', align: 'center', width: '6%' },
        { label: 'Kode Item', align: 'left', width: '16%' },
        { label: 'Nama Barang', align: 'left', width: '32%' },
        { label: 'Satuan', align: 'center', width: '10%' },
        { label: 'Stok Per Tgl', align: 'right', width: '10%' },
        { label: 'HPP Modal', align: 'right', width: '12%' },
        { label: 'Nilai Aset (Rp)', align: 'right', width: '14%' }
      ],
      rows,
      grandTotalRow: [
        { value: 'TOTAL STOK & NILAI ASET PER TANGGAL :', align: 'right', span: 4 },
        { value: sumQty, align: 'right' },
        { value: '-', align: 'center' },
        { value: formatRp(sumNilai), align: 'right' }
      ]
    };
  }

  // 4.3 Kartu Stok Barang (In/Out)
  else if (repKey === 'stok-kartu') {
    const logs = [];
    purList.forEach(p => {
      const pQty = sumDocQty(p, 1);
      const pItems = getDocItems(p).map(pi => `${pi.item_name || pi.name || 'Item'} (${pi.qty || 1})`).join(', ');
      logs.push({
        tgl: formatDate(p.invoice_date || p.created_at),
        bukti: p.invoice_no || p.id,
        ket: `Pembelian dari ${p.supplier_name || 'Supplier'}${pItems ? ' [' + pItems + ']' : ''}`,
        masuk: pQty,
        keluar: 0
      });
    });
    txList.forEach(t => {
      const tQty = sumDocQty(t, 1);
      const tItems = getDocItems(t).map(ti => `${ti.item_name || ti.name || 'Item'} (${ti.qty || 1})`).join(', ');
      logs.push({
        tgl: formatDate(t.created_at),
        bukti: t.invoice_no || t.id,
        ket: `Penjualan Kasir (${t.customer_name || 'Umum'})${tItems ? ' [' + tItems + ']' : ''}`,
        masuk: 0,
        keluar: tQty
      });
    });
    conversions.forEach(cv => {
      logs.push({
        tgl: formatDate(cv.created_at || cv.date),
        bukti: cv.conversion_no || cv.id,
        ket: `Pecah Satuan (${cv.box_item_name || '-'} -> ${cv.piece_item_name || '-'})`,
        masuk: parseInt(cv.piece_added, 10) || 0,
        keluar: parseInt(cv.box_qty, 10) || 0
      });
    });
    transfers.forEach(tr => {
      const q = parseInt(tr.qty, 10) || 1;
      logs.push({
        tgl: formatDate(tr.date || tr.created_at),
        bukti: tr.transfer_no || tr.evidence_no || tr.id,
        ket: `Transfer Gudang: ${tr.item_name || '-'} (${q} ${tr.uom || 'PCS'}) | ${tr.from_warehouse_name || tr.from_warehouse_id || 'Gudang'} -> ${tr.to_warehouse_name || tr.to_warehouse_id || 'Tujuan'}`,
        masuk: 0,
        keluar: 0
      });
    });

    let sumMasuk = 0, sumKeluar = 0;
    const rows = logs.map((l, idx) => {
      sumMasuk += l.masuk;
      sumKeluar += l.keluar;
      return {
        cells: [
          idx + 1,
          l.tgl,
          l.bukti,
          l.ket,
          l.masuk > 0 ? `+${l.masuk}` : '0',
          l.keluar > 0 ? `-${l.keluar}` : '0'
        ]
      };
    });

    reportData = {
      title: "KARTU MUTASI STOK BARANG (IN / OUT)",
      periode: `01/${new Date().getMonth() + 1}/${new Date().getFullYear()} - ${nowDisplay}`,
      dept: "UTM",
      columns: [
        { label: "No", align: "center", width: "6%" },
        { label: "Tanggal", align: "left", width: "14%" },
        { label: "No. Bukti", align: "left", width: "18%" },
        { label: "Keterangan Aktivitas", align: "left", width: "38%" },
        { label: "Masuk (+)", align: "right", width: "12%" },
        { label: "Keluar (-)", align: "right", width: "12%" }
      ],
      rows: rows,
      grandTotalRow: [
        { value: "TOTAL MUTASI :", align: "right", span: 4 },
        { value: `+${sumMasuk}`, align: "right" },
        { value: `-${sumKeluar}`, align: "right" }
      ]
    };
  }

  // ==========================================
  // KATEGORI 5: LAPORAN KAS & BANK
  // ==========================================
  else if (repKey === 'kas-ringkasan' || repKey === 'kas-tunai' || repKey === 'kas-bank-bca' || repKey === 'kas-qris' || repKey === 'kas-transfer') {
    let cashIn = 0, cashOut = 0, bcaIn = 0, qrisIn = 0;

    txList.forEach(t => {
      const amt = parseInt(t.grand_total) || 0;
      const pm = (t.payment_method || 'CASH').toUpperCase();
      if (pm === 'CASH' || pm === 'TUNAI') cashIn += amt;
      else if (pm === 'BCA' || pm === 'DEBIT' || pm === 'TRANSFER') bcaIn += amt;
      else if (pm === 'QRIS') qrisIn += amt;
      else cashIn += amt;
    });

    purList.forEach(p => {
      const amt = parseInt(p.grand_total) || 0;
      const pm = (p.payment_method || 'CASH').toUpperCase();
      if (pm !== 'TEMPO') cashOut += amt;
    });

    const rows = (txList.length === 0 && purList.length === 0)
      ? []
      : [
          {
            cells: ['1', 'Kas Laci Kasir Utama (Tunai Fisik)', formatRp(cashIn), formatRp(cashOut), formatRp(cashIn - cashOut)]
          },
          {
            cells: ['2', 'Rekening Bank BCA (Operasional Toko)', formatRp(bcaIn), '0', formatRp(bcaIn)]
          },
          {
            cells: ['3', 'QRIS & Dompet Digital Toko', formatRp(qrisIn), '0', formatRp(qrisIn)]
          }
        ];

    const totalIn = cashIn + bcaIn + qrisIn;
    const totalNet = (cashIn - cashOut) + bcaIn + qrisIn;

    reportData = {
      title: "LAPORAN ARUS KAS & SALDO BANK",
      periode: `PER : ${nowDisplay}`,
      dept: "KAS UTAMA",
      columns: [
        { label: "No", align: "center", width: "8%" },
        { label: "Nama Akun Kas / Rekening Bank", align: "left", width: "42%" },
        { label: "Penerimaan Kas (Masuk)", align: "right", width: "18%" },
        { label: "Pengeluaran Kas (Keluar)", align: "right", width: "18%" },
        { label: "Saldo Akhir Tersedia", align: "right", width: "18%" }
      ],
      rows: rows,
      grandTotalRow: [
        { value: "TOTAL KESELURUHAN DANA TOKO :", align: "right", span: 2 },
        { value: formatRp(totalIn), align: "right" },
        { value: formatRp(cashOut), align: "right" },
        { value: formatRp(totalNet), align: "right" }
      ]
    };
  }

  // Fallback default jika tidak ada kunci yang cocok
  if (!reportData) {
    const storeNama = (window.appState?.storeProfile?.nama) || 'TOKO RINA 2';
    reportData = {
      title: `LAPORAN UMUM ${storeNama.toUpperCase()}`,
      periode: nowDisplay,
      dept: "UTM",
      columns: [
        { label: "Informasi", align: "left", width: "100%" }
      ],
      rows: [
        { cells: ["Modul laporan aktif. Pilih sub-kategori pada panel kiri atau dropdown di atas."] }
      ]
    };
  }

  // Selalu sematkan HTML hasil render standar iPOS 5
  reportData.html = ReportExporter.buildIposHtmlDocument(reportData);

  return reportData;
}
