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
    return Math.max(0, val);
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
    const s = String(isoStr).trim();
    const d = parseUtcAwareDate(s);
    if (!d || isNaN(d.getTime())) return isoStr;
    const day = String(d.getDate()).padStart(2, '0');
    const mon = String(d.getMonth() + 1).padStart(2, '0');
    const yr = d.getFullYear();
    const hasTime = s.includes('T') || /\d{2}:\d{2}/.test(s);
    if (hasTime) {
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      return `${day}/${mon}/${yr} ${hh}:${mm}`;
    }
    return `${day}/${mon}/${yr}`;
  } catch (_) {
    return isoStr;
  }
}

function formatDateTimeNow() {
  const d = new Date();
  const day = String(d.getDate()).padStart(2, '0');
  const mon = String(d.getMonth() + 1).padStart(2, '0');
  const yr = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${day}/${mon}/${yr} ${hh}:${mm}`;
}

function formatTxDateTime(createdAt, fallbackDate) {
  const s1 = String(createdAt || '').trim();
  const s2 = String(fallbackDate || '').trim();
  const hasTime = (s) => s.includes('T') || /\d{2}:\d{2}/.test(s);
  if (s1 && hasTime(s1)) return formatDate(s1);
  if (s2 && hasTime(s2)) return formatDate(s2);
  return formatDate(s1 || s2);
}

function pickLatestIso(curIso, nextIso) {
  if (!nextIso) return curIso || '';
  if (!curIso) return nextIso;
  const d1 = parseUtcAwareDate(curIso);
  const d2 = parseUtcAwareDate(nextIso);
  const t1 = d1 && !isNaN(d1.getTime()) ? d1.getTime() : 0;
  const t2 = d2 && !isNaN(d2.getTime()) ? d2.getTime() : 0;
  return t2 >= t1 ? nextIso : curIso;
}

function splitPayChannel(pmRaw) {
  const pm = String(pmRaw || 'CASH').toUpperCase();
  if (pm.startsWith('SPLIT|')) return 'SPLIT';
  if (pm.includes('QRIS') || pm.includes('DOMPET') || pm.includes('GOPAY') || pm.includes('OVO') || pm.includes('DANA')) return 'QRIS';
  if (pm.includes('BCA') || pm.includes('TRANSFER') || pm.includes('TRF') || pm.includes('DEBIT') || pm.includes('BANK')) return 'TRANSFER';
  if (pm.includes('TEMPO') || pm.includes('BON') || pm.includes('PIUTANG') || pm.includes('HUTANG') || pm.includes('KREDIT')) return 'TEMPO';
  return 'TUNAI';
}

function parseSplitPayment(pmRaw, invoiceNo = '') {
  let raw = String(pmRaw || '').trim().toUpperCase();
  if (!raw.startsWith('SPLIT|') && invoiceNo && typeof window !== 'undefined' && typeof window.getSavedTxSplitPayment === 'function') {
    const saved = window.getSavedTxSplitPayment(invoiceNo, pmRaw);
    if (saved && String(saved).toUpperCase().startsWith('SPLIT|')) {
      raw = String(saved).trim().toUpperCase();
    }
  }
  if (!raw.startsWith('SPLIT|')) return null;
  const out = { tunai: 0, transfer: 0, qris: 0, tempo: 0 };
  raw.slice(6).split('|').forEach(seg => {
    const [k, v] = seg.split(':');
    const amt = parseInt(v, 10) || 0;
    if (amt <= 0) return;
    if (k === 'TUNAI' || k === 'CASH') out.tunai += amt;
    else if (k === 'TRANSFER' || k === 'BCA' || k === 'BANK') out.transfer += amt;
    else if (k === 'QRIS') out.qris += amt;
    else if (k === 'TEMPO' || k === 'HUTANG' || k === 'PIUTANG') out.tempo += amt;
  });
  return out;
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
  const rawAdjustments = window.cachedStockAdjustments || [];

  const dateFrom = (filterOpts.dateFrom || '').trim();
  const dateTo = (filterOpts.dateTo || '').trim();
  const kw = (filterOpts.keyword || '').trim().toLowerCase();
  const searchCol = String(filterOpts.searchCol ?? 'all').trim();
  const activeDept = (filterOpts.dept || 'UTM').trim();

  const inDateRange = (isoStr) => {
    const d = toLocalYmd(isoStr);
    if (!d) return !dateFrom && !dateTo;
    if (dateFrom && d < dateFrom) return false;
    if (dateTo && d > dateTo) return false;
    return true;
  };

  // Pencarian universal dilakukan pada baris laporan final agar bisa mencari semua kolom (termasuk item, metode bayar, status, nominal, dll.)
  const matchKw = () => true;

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
  const stockAdjustments = rawAdjustments.filter(a =>
    inDateRange(a.date || a.created_at) &&
    matchKw(a.adj_no, a.item_name, a.item_barcode, a.reason, a.user_name, a.type)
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
  let earliestYmd = '';
  try {
    const savedStart = localStorage.getItem('pos_app_first_used_date');
    if (savedStart && /^\d{4}-\d{2}-\d{2}$/.test(savedStart)) {
      earliestYmd = savedStart;
    } else if (todayStr) {
      localStorage.setItem('pos_app_first_used_date', todayStr);
      earliestYmd = todayStr;
    }
  } catch (_) {}
  [
    ...rawTxList.map(t => toLocalYmd(t.created_at || t.invoice_date)),
    ...rawPurList.map(p => toLocalYmd(p.invoice_date || p.created_at)),
    ...rawOpnames.map(o => toLocalYmd(o.date || o.created_at)),
    ...rawTransfers.map(tr => toLocalYmd(tr.date || tr.created_at)),
    ...rawConversions.map(cv => toLocalYmd(cv.created_at || cv.date)),
    ...rawReturns.map(r => toLocalYmd(r.date || r.created_at)),
    ...rawDebtPayments.map(dp => toLocalYmd(dp.created_at || dp.payment_date)),
    ...rawAdjustments.map(a => toLocalYmd(a.date || a.created_at)),
    ...itemList.map(i => toLocalYmd(i.created_at)),
    ...custList.map(c => toLocalYmd(c.created_at)),
    ...suppList.map(s => toLocalYmd(s.created_at))
  ].forEach(d => {
    if (d && (!earliestYmd || d < earliestYmd)) earliestYmd = d;
  });
  try {
    if (earliestYmd) localStorage.setItem('pos_app_first_used_date', earliestYmd);
  } catch (_) {}
  const startDisplay = earliestYmd ? formatDate(earliestYmd) : nowDisplay;
  const allPeriodeStr = `Semua Tanggal (${startDisplay} - ${nowDisplay})`;
  const filterPeriodeStr = (dateFrom || dateTo)
    ? `${dateFrom ? formatDate(dateFrom) : startDisplay} - ${dateTo ? formatDate(dateTo) : nowDisplay}`
    : null;

  // Rekonsiliasi sisa piutang per nota & per pelanggan agar 100% sinkron dengan Laporan Piutang Beredar
  const custPiutangLedger = {};
  const paidByInvMap = {};
  const paidByInvChannel = {};
  const retByInvMap = {};
  const custNameById = {};
  custList.forEach(c => {
    if (c && c.id && c.name) custNameById[String(c.id).trim().toLowerCase()] = String(c.name).trim().toLowerCase();
  });
  rawDebtPayments.forEach(dp => {
    const t = String(dp.type || '').toUpperCase();
    if (t && t !== 'PIUTANG_PELANGGAN' && t !== 'PIUTANG') return;
    const amt = parseInt(dp.amount ?? dp.paid_amount, 10) || 0;
    if (amt <= 0) return;
    const inv = String(dp.ref_id || dp.invoice_no || dp.ref_no || '').trim();
    if (inv) {
      paidByInvMap[inv] = (paidByInvMap[inv] || 0) + amt;
      if (!paidByInvChannel[inv]) paidByInvChannel[inv] = { tunai: 0, transfer: 0, qris: 0 };
      const dpCh = splitPayChannel(dp.payment_method);
      if (dpCh === 'TRANSFER') paidByInvChannel[inv].transfer += amt;
      else if (dpCh === 'QRIS') paidByInvChannel[inv].qris += amt;
      else paidByInvChannel[inv].tunai += amt;
    }
    const rawParty = String(dp.contact_name || dp.customer_name || dp.party_name || '').trim().toLowerCase();
    const rawCid = String(dp.customer_id || dp.party_id || '').trim().toLowerCase();
    const cKey = (rawParty && !/^cust\d+$/i.test(rawParty)) ? rawParty : (custNameById[rawCid] || custNameById[rawParty] || rawParty || rawCid || 'umum');
    if (!custPiutangLedger[cKey]) custPiutangLedger[cKey] = { debit: 0, credit: 0 };
    custPiutangLedger[cKey].credit += amt;
  });
  rawReturns.forEach(r => {
    if (String(r.type || '').toUpperCase() !== 'RETUR_JUAL') return;
    const amt = parseInt(r.total_amount, 10) || 0;
    if (amt <= 0) return;
    const inv = String(r.invoice_no || '').trim();
    if (inv) retByInvMap[inv] = (retByInvMap[inv] || 0) + amt;
  });
  rawTxList.forEach(t => {
    const st = String(t.status || '').toUpperCase();
    if (st === 'VOID' || st === 'CANCELLED') return;
    const ch = splitPayChannel(t.payment_method);
    const isTempo = ch === 'TEMPO' || st === 'PENDING_TEMPO';
    if (!isTempo) return;
    const cKey = String(getTxCustomerName(t) || 'umum').trim().toLowerCase() || 'umum';
    if (!custPiutangLedger[cKey]) custPiutangLedger[cKey] = { debit: 0, credit: 0 };
    const gt = parseInt(t.grand_total, 10) || 0;
    const inv = String(t.invoice_no || t.id || '').trim();
    const paidTotal = Math.min(gt, parseInt(t.paid_amount, 10) || 0);
    const dpOnly = Math.max(0, paidTotal - (paidByInvMap[inv] || 0));
    const retAmt = retByInvMap[inv] || 0;
    custPiutangLedger[cKey].debit += gt;
    custPiutangLedger[cKey].credit += (dpOnly + retAmt);
  });

  const getEffectiveTxRemainingDebt = (tx) => {
    const baseDebt = getTxRemainingDebt(tx);
    if (baseDebt <= 0) return 0;
    const inv = String(tx.invoice_no || tx.id || '').trim();
    const extraRet = retByInvMap[inv] || 0;
    return Math.max(0, baseDebt - extraRet);
  };

  const resolveTempoPaidChannels = (tx, gTotal, sisaKredit) => {
    const paidPortion = Math.max(0, gTotal - sisaKredit);
    if (paidPortion <= 0) return { tunai: 0, transfer: 0, qris: 0 };
    const inv = String(tx.invoice_no || tx.id || '').trim();
    const chMap = paidByInvChannel[inv];
    if (!chMap) return { tunai: paidPortion, transfer: 0, qris: 0 };
    const tr = Math.min(paidPortion, chMap.transfer || 0);
    const qr = Math.min(Math.max(0, paidPortion - tr), chMap.qris || 0);
    const tn = Math.max(0, paidPortion - tr - qr);
    return { tunai: tn, transfer: tr, qris: qr };
  };

  // Helper bersama untuk 5 Laporan Pembelian (Per Transaksi, Harian, Bulanan, Tahunan, Rekap):
  const resolvePurchaseTempoBreakdown = (p, gTotal) => {
    const invKey = String(p.invoice_no || p.id || '').trim();
    const hutPays = (rawDebtPayments || []).filter(dp =>
      String(dp.type || '').toUpperCase() === 'HUTANG_SUPPLIER' &&
      String(dp.ref_id || dp.invoice_no || dp.ref_no || '').trim() === invKey
    );
    const retMap = {};
    (typeof rawReturns !== 'undefined' && Array.isArray(rawReturns) ? rawReturns : []).forEach(rt => {
      if (String(rt.type || '').toUpperCase() === 'RETUR_BELI' && String(rt.invoice_no || '').trim() === invKey) {
        const rtAmt = parseInt(rt.total_amount, 10) || 0;
        // Catat total retur yang memotong hutang
        retMap[invKey] = (retMap[invKey] || 0) + rtAmt;
      }
    });
    const retAmt = retMap[invKey] || 0;
    const sisaDb = Math.max(0, parseInt(p.debt_amount, 10) || 0);
    const tempo = Math.min(gTotal, sisaDb);
    const paidPortion = Math.max(0, gTotal - tempo - retAmt);
    if (paidPortion <= 0) return { tunai: 0, transfer: 0, qris: 0, tempo };
    let chTrf = 0, chQris = 0;
    hutPays.forEach(dp => {
      const amt = parseInt(dp.amount ?? dp.paid_amount, 10) || 0;
      if (amt <= 0) return;
      const c = splitPayChannel(dp.payment_method);
      if (c === 'TRANSFER') chTrf += amt;
      else if (c === 'QRIS') chQris += amt;
    });
    const transfer = Math.min(paidPortion, chTrf);
    const qris = Math.min(Math.max(0, paidPortion - transfer), chQris);
    const tunai = Math.max(0, paidPortion - transfer - qris);
    return { tunai, transfer, qris, tempo };
  };

  let reportData = null;

  // ==========================================
  // KATEGORI 1: LAPORAN PENJUALAN
  // ==========================================

  // 1.0 Laporan Penjualan Per Transaksi (Per Nota)
  if (repKey === 'jual-per-transaksi') {
    let sumTotal = 0, sumTunai = 0, sumTransfer = 0, sumQris = 0, sumTempo = 0;
    const sortedTxs = txList.slice().sort((a, b) => String(b.created_at || b.invoice_date || '').localeCompare(String(a.created_at || a.invoice_date || '')));
    const rows = sortedTxs.map((tx, idx) => {
      const gTotal = parseInt(tx.grand_total) || 0;
      const splitObj = parseSplitPayment(tx.payment_method, tx.invoice_no || tx.id);
      const ch = splitPayChannel(tx.payment_method);
      const isTempo = ch === 'TEMPO' || String(tx.status || '').toUpperCase() === 'PENDING_TEMPO';
      let tunai = 0, transfer = 0, qris = 0, tempo = 0;
      if (splitObj) {
        tunai = splitObj.tunai;
        transfer = splitObj.transfer;
        qris = splitObj.qris;
        tempo = splitObj.tempo;
      } else if (isTempo) {
        tempo = Math.min(gTotal, getEffectiveTxRemainingDebt(tx));
        const paidCh = resolveTempoPaidChannels(tx, gTotal, tempo);
        tunai = paidCh.tunai;
        transfer = paidCh.transfer;
        qris = paidCh.qris;
      } else if (ch === 'TRANSFER') {
        transfer = gTotal;
      } else if (ch === 'QRIS') {
        qris = gTotal;
      } else {
        tunai = gTotal;
      }
      sumTotal += gTotal; sumTunai += tunai; sumTransfer += transfer; sumQris += qris; sumTempo += tempo;
      const tglJam = formatDate(tx.created_at || tx.invoice_date);
      const metodeLbl = splitObj ? 'KOMBINASI' : (isTempo ? 'TEMPO' : (ch === 'TRANSFER' ? 'TRANSFER/BCA' : (ch === 'QRIS' ? 'QRIS' : 'TUNAI')));
      return {
        cells: [
          idx + 1,
          tglJam,
          tx.invoice_no || tx.id || '-',
          getTxCustomerName(tx),
          tx.cashier_name || 'Kasir',
          metodeLbl,
          formatRp(gTotal),
          formatRp(tunai),
          formatRp(transfer),
          formatRp(qris),
          formatRp(tempo)
        ]
      };
    });

    reportData = {
      title: `LAPORAN PENJUALAN PER TRANSAKSI (${sortedTxs.length} NOTA)`,
      periode: filterPeriodeStr || allPeriodeStr,
      dept: activeDept,
      columns: [
        { label: "No", align: "center", width: "4%" },
        { label: "Tanggal & Jam", align: "left", width: "13%" },
        { label: "No. Nota", align: "left", width: "14%" },
        { label: "Pelanggan", align: "left", width: "14%" },
        { label: "Kasir", align: "left", width: "8%" },
        { label: "Metode", align: "center", width: "9%" },
        { label: "Total Nota", align: "right", width: "10%" },
        { label: "Tunai", align: "right", width: "7%" },
        { label: "Transfer/BCA", align: "right", width: "7%" },
        { label: "QRIS", align: "right", width: "7%" },
        { label: "Tempo", align: "right", width: "7%" }
      ],
      rows,
      grandTotalRow: [
        { value: `TOTAL (${sortedTxs.length} Transaksi) :`, align: "right", span: 6 },
        { value: formatRp(sumTotal), align: "right" },
        { value: formatRp(sumTunai), align: "right" },
        { value: formatRp(sumTransfer), align: "right" },
        { value: formatRp(sumQris), align: "right" },
        { value: formatRp(sumTempo), align: "right" }
      ]
    };
  }

  // 1.1 Laporan Penjualan Harian (Sesuai PENJUALAN HARIAN.pdf)
  else if (repKey === 'jual-kasir' || repKey === 'jual-harian') {
    // Kelompokkan per tanggal
    const byDate = {};
    txList.forEach(tx => {
      const tgl = toLocalYmd(tx.created_at || tx.invoice_date) || todayStr;
      if (!byDate[tgl]) {
        byDate[tgl] = { count: 0, customers: new Set(), total: 0, tunai: 0, kredit: 0, debit: 0, qris: 0 };
      }
      byDate[tgl].customers.add(getTxCustomerName(tx));
      const gTotal = parseInt(tx.grand_total) || 0;
      const splitObj = parseSplitPayment(tx.payment_method, tx.invoice_no || tx.id);
      const ch = splitPayChannel(tx.payment_method);
      const isTempo = ch === 'TEMPO' || String(tx.status || '').toUpperCase() === 'PENDING_TEMPO';
      byDate[tgl].count++;
      byDate[tgl].total += gTotal;

      if (splitObj) {
        byDate[tgl].tunai += splitObj.tunai;
        byDate[tgl].debit += splitObj.transfer;
        byDate[tgl].qris += splitObj.qris;
        byDate[tgl].kredit += splitObj.tempo;
      } else if (isTempo) {
        const sisaKredit = Math.min(gTotal, getEffectiveTxRemainingDebt(tx));
        const paidCh = resolveTempoPaidChannels(tx, gTotal, sisaKredit);
        byDate[tgl].tunai += paidCh.tunai;
        byDate[tgl].debit += paidCh.transfer;
        byDate[tgl].qris += paidCh.qris;
        byDate[tgl].kredit += sisaKredit;
      } else if (ch === 'TRANSFER') {
        byDate[tgl].debit += gTotal;
      } else if (ch === 'QRIS') {
        byDate[tgl].qris += gTotal;
      } else {
        byDate[tgl].tunai += gTotal;
      }
    });

    const dates = Object.keys(byDate).sort();
    const periodeStr = filterPeriodeStr || allPeriodeStr;

    let sumTrs = 0, sumTotal = 0, sumTunai = 0, sumKredit = 0, sumDebit = 0, sumQris = 0;
    const rows = dates.map(d => {
      const v = byDate[d];
      sumTrs += v.count;
      sumTotal += v.total;
      sumTunai += v.tunai;
      sumKredit += v.kredit;
      sumDebit += v.debit;
      sumQris += v.qris;

      return {
        cells: [
          formatDate(d),
          v.count,
          formatCustOrSuppLabel(v.customers, 'Pelanggan Umum'),
          formatRp(v.total),
          formatRp(v.tunai),
          formatRp(v.debit),
          formatRp(v.qris),
          formatRp(v.kredit)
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
        { label: "Bayar Tunai", align: "right", width: "12%" },
        { label: "Transfer / BCA", align: "right", width: "12%" },
        { label: "Bayar QRIS", align: "right", width: "11%" },
        { label: "Tempo (Kredit)", align: "right", width: "11%" }
      ],
      rows: rows,
      grandTotalRow: [
        { value: "TOTAL :", align: "right", span: 1 },
        { value: sumTrs, align: "right" },
        { value: "-", align: "left" },
        { value: formatRp(sumTotal), align: "right" },
        { value: formatRp(sumTunai), align: "right" },
        { value: formatRp(sumDebit), align: "right" },
        { value: formatRp(sumQris), align: "right" },
        { value: formatRp(sumKredit), align: "right" }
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
      const splitObj = parseSplitPayment(tx.payment_method, tx.invoice_no || tx.id);
      const ch = splitPayChannel(tx.payment_method);
      const isTempo = ch === 'TEMPO' || String(tx.status || '').toUpperCase() === 'PENDING_TEMPO';
      byBucket[bucket].count++;
      byBucket[bucket].total += gTotal;
      if (splitObj) {
        byBucket[bucket].tunai += splitObj.tunai;
        byBucket[bucket].debit += splitObj.transfer;
        byBucket[bucket].qris += splitObj.qris;
        byBucket[bucket].kredit += splitObj.tempo;
      } else if (isTempo) {
        const sisaKredit = Math.min(gTotal, getEffectiveTxRemainingDebt(tx));
        const paidCh = resolveTempoPaidChannels(tx, gTotal, sisaKredit);
        byBucket[bucket].tunai += paidCh.tunai;
        byBucket[bucket].debit += paidCh.transfer;
        byBucket[bucket].qris += paidCh.qris;
        byBucket[bucket].kredit += sisaKredit;
      } else if (ch === 'TRANSFER') byBucket[bucket].debit += gTotal;
      else if (ch === 'QRIS') byBucket[bucket].qris += gTotal;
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
          formatRp(v.debit),
          formatRp(v.qris),
          formatRp(v.kredit)
        ]
      };
    });

    reportData = {
      title: isYearly ? 'LAPORAN PENJUALAN TAHUNAN' : 'LAPORAN PENJUALAN BULANAN',
      periode: filterPeriodeStr || allPeriodeStr,
      dept: activeDept,
      columns: [
        { label: isYearly ? 'Tahun' : 'Bulan / Tahun', align: 'left', width: '14%' },
        { label: 'Jml Trs', align: 'right', width: '8%' },
        { label: 'Pelanggan', align: 'left', width: '20%' },
        { label: 'Total Transaksi', align: 'right', width: '14%' },
        { label: 'Bayar Tunai', align: 'right', width: '12%' },
        { label: 'Transfer / BCA', align: 'right', width: '11%' },
        { label: 'Bayar QRIS', align: 'right', width: '10%' },
        { label: 'Tempo (Kredit)', align: 'right', width: '11%' }
      ],
      rows,
      grandTotalRow: [
        { value: 'TOTAL :', align: 'right', span: 1 },
        { value: sumTrs, align: 'right' },
        { value: '-', align: 'left' },
        { value: formatRp(sumTotal), align: 'right' },
        { value: formatRp(sumTunai), align: 'right' },
        { value: formatRp(sumDebit), align: 'right' },
        { value: formatRp(sumQris), align: 'right' },
        { value: formatRp(sumKredit), align: 'right' }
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
      periode: filterPeriodeStr || allPeriodeStr,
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

  // 1.1d Laporan Retur Penjualan per Item
  else if (repKey === 'retur-jual-item') {
    const returJual = returns.filter(r => (r.type || '').toUpperCase() === 'RETUR_JUAL');
    const itemMap = {};
    returJual.forEach(r => {
      const custName = r.contact_name || 'Pelanggan Umum';
      const rTime = r.created_at || r.date || '';
      getDocItems(r).forEach(it => {
        const nm = (it.item_name || it.name || 'Produk').trim();
        const uom = (it.uom || it.satuan || 'PCS').toUpperCase();
        const key = `${nm}||${uom}`;
        if (!itemMap[key]) {
          itemMap[key] = { code: it.item_id || it.barcode || it.id || '-', name: nm, uom, customers: new Set(), qty: 0, total: 0, lastTime: '' };
        }
        itemMap[key].lastTime = pickLatestIso(itemMap[key].lastTime, rTime);
        itemMap[key].customers.add(custName);
        const q = parseFloat(it.qty) || 0;
        const sub = parseFloat(it.subtotal) || (q * (parseFloat(it.price) || 0));
        itemMap[key].qty += q;
        itemMap[key].total += sub;
      });
    });

    let sumQty = 0, sumTotal = 0;
    const rows = Object.values(itemMap).map((it, idx) => {
      sumQty += it.qty;
      sumTotal += it.total;
      return {
        cells: [
          idx + 1,
          formatTxDateTime(it.lastTime),
          it.code,
          it.name,
          it.uom,
          formatCustOrSuppLabel(it.customers, 'Pelanggan Umum'),
          it.qty,
          formatRp(it.total)
        ]
      };
    });

    reportData = {
      title: 'LAPORAN RETUR PENJUALAN PER ITEM',
      periode: filterPeriodeStr || allPeriodeStr,
      dept: activeDept,
      columns: [
        { label: 'No', align: 'center', width: '5%' },
        { label: 'Tanggal & Jam', align: 'left', width: '13%' },
        { label: 'Kode Item', align: 'left', width: '12%' },
        { label: 'Nama Barang', align: 'left', width: '24%' },
        { label: 'Satuan', align: 'center', width: '8%' },
        { label: 'Pelanggan', align: 'left', width: '16%' },
        { label: 'Qty Retur', align: 'center', width: '9%' },
        { label: 'Total Nilai Retur', align: 'right', width: '13%' }
      ],
      rows,
      grandTotalRow: [
        { value: 'TOTAL RETUR PENJUALAN PER ITEM :', align: 'right', span: 6 },
        { value: sumQty, align: 'center' },
        { value: formatRp(sumTotal), align: 'right' }
      ]
    };
  }

  // 1.2 Laporan Jual per Pelanggan (Sesuai PENJUALAN REKAP TGL 05 11 26.pdf)
  else if (repKey === 'jual-pelanggan') {
    const byCust = {};
    txList.forEach(tx => {
      const cName = getTxCustomerName(tx);
      if (!byCust[cName]) {
        byCust[cName] = { total: 0, tunai: 0, kredit: 0, debit: 0, kkredit: 0, lastTime: '' };
      }
      byCust[cName].lastTime = pickLatestIso(byCust[cName].lastTime, tx.created_at || tx.invoice_date || '');
      const gTotal = parseInt(tx.grand_total) || 0;
      const pm = (tx.payment_method || 'CASH').toUpperCase();
      byCust[cName].total += gTotal;

      if (pm === 'TEMPO' || pm === 'BON' || pm === 'PIUTANG' || tx.status === 'PENDING_TEMPO') {
        const sisaKredit = Math.min(gTotal, getEffectiveTxRemainingDebt(tx));
        const dpTunai = Math.max(0, gTotal - sisaKredit);
        byCust[cName].tunai += dpTunai;
        byCust[cName].kredit += sisaKredit;
      } else if (pm === 'DEBIT' || pm === 'BCA' || pm === 'TRANSFER' || pm.includes('QRIS') || pm.includes('EWALLET')) {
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
          formatTxDateTime(v.lastTime),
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
      periode: filterPeriodeStr || allPeriodeStr,
      dept: "UTM",
      columns: [
        { label: "Tanggal & Jam", align: "left", width: "14%" },
        { label: "Pelanggan", align: "left", width: "26%" },
        { label: "Total Transaksi", align: "right", width: "14%" },
        { label: "Jml Bayar Tunai", align: "right", width: "12%" },
        { label: "Jml Bayar Kredit", align: "right", width: "12%" },
        { label: "Jml Bayar K.Debit", align: "right", width: "11%" },
        { label: "Jml Bayar K.Kredit", align: "right", width: "11%" }
      ],
      rows: rows,
      grandTotalRow: [
        { value: "TOTAL :", align: "right", span: 2 },
        { value: formatRp(sumTotal), align: "right" },
        { value: formatRp(sumTunai), align: "right" },
        { value: formatRp(sumKredit), align: "right" },
        { value: formatRp(sumDebit), align: "right" },
        { value: formatRp(sumKKredit), align: "right" }
      ]
    };
  }

  // 1.3 Laporan Piutang Beredar & Cicilan Pelanggan (Buku Mutasi Piutang + Cicilan per Pelanggan)
  else if (repKey === 'jual-piutang' || repKey === 'piutang-beredar') {
    const byCust = {};
    const ensureCust = (custName) => {
      const name = String(custName || 'Pelanggan Umum').trim() || 'Pelanggan Umum';
      if (!byCust[name]) byCust[name] = { custName: name, openingSaldo: 0, events: [] };
      return byCust[name];
    };

    const piutangPaymentsAll = rawDebtPayments.filter(d =>
      String(d.type || '').toUpperCase() === 'PIUTANG_PELANGGAN' &&
      matchKw(d.voucher_no, d.payment_no, d.invoice_no, d.ref_id, d.ref_invoice_no, d.contact_name, d.customer_name, d.party_name)
    );
    const returJualAllRaw = rawReturns.filter(r =>
      String(r.type || '').toUpperCase() === 'RETUR_JUAL' &&
      matchKw(r.return_no, r.invoice_no, r.contact_name, r.reason)
    );
    const txAllMatched = rawTxList.filter(t =>
      matchKw(t.invoice_no, t.id, t.customer_name, t.customer_id, t.cashier_name)
    );

    const addEventOrOpening = (custName, tglYmd, evObj) => {
      if (dateTo && tglYmd > dateTo) return;
      const grp = ensureCust(custName);
      if (dateFrom && tglYmd < dateFrom) {
        grp.openingSaldo += (evObj.jumlah || 0) - (evObj.bayar || 0);
      } else {
        grp.events.push(evObj);
      }
    };

    const tempoInvoiceSet = new Set();
    txAllMatched.forEach(tx => {
      const pm = String(tx.payment_method || 'CASH').toUpperCase();
      const gTotal = parseInt(tx.grand_total, 10) || 0;
      const inv = tx.invoice_no || tx.id || '-';
      const cicilanInv = piutangPaymentsAll
        .filter(dp => String(dp.ref_id || '') === String(inv))
        .reduce((s, dp) => s + (parseInt(dp.amount, 10) || 0), 0);
      const retInv = returJualAllRaw
        .filter(r => String(r.invoice_no || '') === String(inv))
        .reduce((s, r) => s + (parseInt(r.total_amount, 10) || 0), 0);
      const rawPaid = parseInt(tx.paid_amount, 10) || 0;
      const isTempoMethod = pm === 'TEMPO' || pm === 'BON' || tx.status === 'PENDING_TEMPO';
      const rawSisaField = parseInt(tx.sisa_piutang ?? tx.remaining_debt, 10) || 0;
      const sisaDb = (rawSisaField > 0)
        ? rawSisaField
        : isTempoMethod
        ? Math.max(0, gTotal - Math.max(rawPaid, cicilanInv) - retInv)
        : Math.max(0, gTotal - rawPaid);
      const isTempo = pm === 'TEMPO' || pm === 'BON' || tx.status === 'PENDING_TEMPO' || sisaDb > 0 || cicilanInv > 0;
      if (!isTempo || gTotal <= 0) return;
      tempoInvoiceSet.add(String(inv));

      const tglYmd = toLocalYmd(tx.created_at || tx.invoice_date) || todayStr;
      const jtDisp = tx.due_date && tx.due_date !== '-' ? formatDate(tx.due_date) : '-';
      const custNm = getTxCustomerName(tx);
      const dpAmt = Math.max(0, gTotal - sisaDb - cicilanInv - retInv);
      addEventOrOpening(custNm, tglYmd, {
        sortKey: `${tglYmd}_1_${inv}`,
        tgl: formatDate(tx.created_at || tx.invoice_date || tglYmd),
        bukti: inv,
        ket: `Penjualan Tempo / Bon (JT: ${jtDisp})`,
        metode: dpAmt > 0 ? 'TEMPO (DP)' : 'TEMPO',
        jumlah: gTotal,
        bayar: dpAmt
      });
    });

    returJualAllRaw.forEach(r => {
      const amt = parseInt(r.total_amount, 10) || 0;
      if (amt <= 0 || !tempoInvoiceSet.has(String(r.invoice_no || ''))) return;
      const tglYmd = toLocalYmd(r.date || r.created_at) || todayStr;
      addEventOrOpening(r.contact_name, tglYmd, {
        sortKey: `${tglYmd}_3_${r.return_no || r.id}`,
        tgl: formatDate(r.created_at || r.date || tglYmd),
        bukti: r.return_no || r.id || '-',
        ket: `Retur Penjualan (${r.invoice_no || '-'})`,
        metode: 'POTONG PIUTANG',
        jumlah: 0,
        bayar: amt
      });
    });

    piutangPaymentsAll.forEach(dp => {
      const amt = parseInt(dp.amount, 10) || 0;
      if (amt <= 0) return;
      const tglYmd = toLocalYmd(dp.payment_date || dp.created_at) || todayStr;
      addEventOrOpening(dp.contact_name || dp.customer_name || dp.party_name, tglYmd, {
        sortKey: `${tglYmd}_4_${dp.id || dp.ref_no}`,
        tgl: formatDate(dp.payment_date || dp.created_at || tglYmd),
        bukti: dp.id || dp.ref_no || '-',
        ket: `Terima / Cicilan Piutang (${dp.ref_id || '-'})`,
        metode: dp.payment_method || 'TUNAI / CASH TOKO',
        jumlah: 0,
        bayar: amt
      });
    });

    const rows = [];
    let grandJumlah = 0, grandBayar = 0, grandSaldo = 0;

    Object.values(byCust).forEach(group => {
      group.openingSaldo = Math.max(0, group.openingSaldo);
      if (group.events.length === 0 && group.openingSaldo === 0) return;
      group.events.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
      rows.push({
        isGroupHeader: true,
        content: `<span class="text-slate-500 font-bold mr-2">PELANGGAN</span> <span class="font-bold text-sky-800">${group.custName}</span>`
      });
      let rawSaldo = group.openingSaldo;
      let subJumlah = group.openingSaldo;
      let subBayar = 0;
      if (group.openingSaldo > 0) {
        rows.push({
          cells: [
            dateFrom ? formatDate(dateFrom) : '-',
            'SALDO AWAL',
            'Saldo Piutang Sebelum Periode Ini',
            '-',
            `<span class="text-slate-600 font-bold">${formatRp(group.openingSaldo)}</span>`,
            formatRp(0),
            formatRp(rawSaldo)
          ]
        });
      }
      group.events.forEach(ev => {
        const jml = ev.jumlah || 0;
        const byr = ev.bayar || 0;
        subJumlah += jml;
        subBayar += byr;
        rawSaldo += (jml - byr);
        const sisaDisp = Math.max(0, rawSaldo);
        const jmlHtml = jml > 0 ? `<span class="text-rose-600 font-bold">${formatRp(jml)}</span>` : '0';
        const byrHtml = byr > 0 ? `<span class="text-emerald-600 font-bold">${formatRp(byr)}</span>` : '0';
        rows.push({
          cells: [ev.tgl, ev.bukti, ev.ket, ev.metode, jmlHtml, byrHtml, formatRp(sisaDisp)]
        });
      });
      const subSaldo = Math.max(0, rawSaldo);
      grandJumlah += subJumlah;
      grandBayar += subBayar;
      grandSaldo += subSaldo;
      rows.push({
        isSubTotal: true,
        span: 4,
        label: `Sub Total (${group.custName}) :`,
        values: [formatRp(subJumlah), formatRp(subBayar), formatRp(subSaldo)]
      });
    });

    reportData = {
      title: "LAPORAN PIUTANG BEREDAR & CICILAN",
      periode: filterPeriodeStr || allPeriodeStr,
      dept: activeDept,
      columns: [
        { label: "Tanggal", align: "left", width: "11%" },
        { label: "No. Bukti / Faktur", align: "left", width: "17%" },
        { label: "Keterangan", align: "left", width: "26%" },
        { label: "Metode Bayar", align: "left", width: "13%" },
        { label: "Jumlah", align: "right", width: "11%" },
        { label: "Bayar", align: "right", width: "11%" },
        { label: "Sisa", align: "right", width: "11%" }
      ],
      rows,
      grandTotalRow: [
        { value: "TOTAL KESELURUHAN :", align: "right", span: 4 },
        { value: formatRp(grandJumlah), align: "right" },
        { value: formatRp(grandBayar), align: "right" },
        { value: formatRp(grandSaldo), align: "right" }
      ]
    };
  }

  // 2.3 Laporan Pembayaran Hutang Supplier
  else if (repKey === 'bayar-hutang-lap' || repKey === 'beli-hutang-bayar') {
    const payRows = debtPayments.filter(p => p.type === 'HUTANG_SUPPLIER' || p.type === 'HUTANG');
    let totalBayar = 0;
    const rows = payRows.map(p => {
      const amt = parseInt(p.amount) || 0;
      totalBayar += amt;
      const party = p.contact_name || p.party_name || p.supplier_name || 'Supplier';
      return {
        cells: [
          p.payment_no || p.ref_no || p.id || `BH-${p.id}`,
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
      title: "LAPORAN PEMBAYARAN HUTANG",
      periode: filterPeriodeStr || allPeriodeStr,
      dept: "UTM",
      columns: [
        { label: "No Transaksi", align: "left", width: "20%" },
        { label: "Tanggal", align: "left", width: "12%" },
        { label: "Supplier", align: "left", width: "26%" },
        { label: "Cara Byr", align: "left", width: "10%" },
        { label: "No Faktur Hutang", align: "left", width: "12%" },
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
      periode: filterPeriodeStr || allPeriodeStr,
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

  // 1.5 Laporan Penjualan per Item per Pelanggan
  else if (repKey === 'jual-item') {
    const itemMap = {};
    txList.forEach(tx => {
      if (!tx || String(tx.status || '').toUpperCase() === 'VOID') return;
      const custName = getTxCustomerName(tx);
      const txTime = tx.created_at || tx.invoice_date || '';
      const txItems = getDocItems(tx);
      txItems.forEach(itm => {
        const itemName = (itm.item_name || itm.name || 'Produk').trim();
        const rawUom = String(itm.uom || itm.satuan || 'PCS').trim().toUpperCase();
        const key = `${itemName.toLowerCase()}__${custName.toLowerCase()}__${rawUom.toLowerCase()}`;
        if (!itemMap[key]) {
          itemMap[key] = { name: itemName, cust: custName, unit: rawUom, qty: 0, omzet: 0, lastTime: '' };
        }
        itemMap[key].lastTime = pickLatestIso(itemMap[key].lastTime, txTime);
        const q = parseFloat(itm.qty ?? itm.quantity ?? itm.jumlah) || 1;
        const pr = parseInt(itm.price, 10) || 0;
        const sub = parseInt(itm.subtotal, 10) || Math.round(q * pr);
        itemMap[key].qty = Math.round((itemMap[key].qty + q) * 100) / 100;
        itemMap[key].omzet += sub;
      });
    });

    const sortedEntries = Object.values(itemMap).sort((a, b) => {
      const da = parseUtcAwareDate(a.lastTime);
      const db = parseUtcAwareDate(b.lastTime);
      const ta = da && !isNaN(da.getTime()) ? da.getTime() : 0;
      const tb = db && !isNaN(db.getTime()) ? db.getTime() : 0;
      return (tb - ta) || a.cust.localeCompare(b.cust) || a.name.localeCompare(b.name) || a.unit.localeCompare(b.unit);
    });

    let sumQty = 0, sumOmzet = 0;
    const rows = sortedEntries.map((it, idx) => {
      sumQty = Math.round((sumQty + it.qty) * 100) / 100;
      sumOmzet += it.omzet;
      const dateTimeStr = formatTxDateTime(it.lastTime);
      const groupKey = `${dateTimeStr}__${it.cust.toLowerCase()}`;
      return {
        _dedupDateGroup: groupKey,
        cells: [
          idx + 1,
          dateTimeStr,
          it.name,
          it.cust,
          `${it.qty} ${it.unit}`,
          formatRp(Math.round(it.omzet / (it.qty || 1))),
          formatRp(it.omzet)
        ]
      };
    });

    reportData = {
      title: "LAPORAN PENJUALAN PER ITEM PER PELANGGAN",
      periode: filterPeriodeStr || allPeriodeStr,
      dept: "UTM",
      columns: [
        { label: "No", align: "center", width: "5%" },
        { label: "Tanggal & Jam", align: "left", width: "13%" },
        { label: "Nama Item Produk", align: "left", width: "25%" },
        { label: "Pelanggan (Pembeli)", align: "left", width: "21%" },
        { label: "Total Kuantiti Terjual", align: "center", width: "14%" },
        { label: "Rata-rata Harga", align: "right", width: "11%" },
        { label: "Total Omzet (Rp)", align: "right", width: "11%" }
      ],
      rows: rows,
      grandTotalRow: [
        { value: "TOTAL KESELURUHAN :", align: "right", span: 4 },
        { value: `${sumQty} Total Qty`, align: "center" },
        { value: "-", align: "right" },
        { value: formatRp(sumOmzet), align: "right" }
      ]
    };
  }

  // ==========================================
  // KATEGORI 2: LAPORAN PEMBELIAN
  // ==========================================

  // 2.0 Laporan Pembelian per Item per Supplier (per faktur agar tiap transaksi terlihat terpisah)
  else if (repKey === 'beli-item') {
    const itemMap = {};
    purList.forEach((p, pIdx) => {
      if (!p || String(p.status || '').toUpperCase() === 'VOID') return;
      const invoiceNo = String(p.invoice_no || p.id || `PUR_${pIdx}`).trim();
      const suppName = String(p.supplier_name || p.supplier_code || 'Supplier Umum').trim();
      const pTime = p.created_at || p.invoice_date || '';
      getDocItems(p).forEach(itm => {
        const itemName = (itm.item_name || itm.name || 'Produk').trim();
        const rawUom = String(itm.uom || itm.satuan || 'DUS').trim().toUpperCase();
        const key = `${invoiceNo}__${itemName.toLowerCase()}__${rawUom.toLowerCase()}`;
        if (!itemMap[key]) {
          itemMap[key] = {
            invoiceNo,
            code: itm.barcode || itm.item_id || itm.id || '-',
            name: itemName,
            unit: rawUom,
            supp: suppName,
            qty: 0,
            total: 0,
            time: pTime
          };
        }
        itemMap[key].time = pickLatestIso(itemMap[key].time, pTime);
        const q = parseFloat(itm.qty ?? itm.quantity ?? itm.jumlah) || 1;
        const pr = parseInt(itm.price ?? itm.buy_price, 10) || 0;
        const sub = parseInt(itm.subtotal, 10) || Math.round(q * pr);
        itemMap[key].qty = Math.round((itemMap[key].qty + q) * 100) / 100;
        itemMap[key].total += sub;
      });
    });

    const sortedEntries = Object.values(itemMap).sort((a, b) => {
      const da = parseUtcAwareDate(a.time);
      const db = parseUtcAwareDate(b.time);
      const ta = da && !isNaN(da.getTime()) ? da.getTime() : 0;
      const tb = db && !isNaN(db.getTime()) ? db.getTime() : 0;
      return (tb - ta) || a.invoiceNo.localeCompare(b.invoiceNo) || a.supp.localeCompare(b.supp) || a.name.localeCompare(b.name) || a.unit.localeCompare(b.unit);
    });

    let sumQty = 0, sumTotal = 0;
    const rows = sortedEntries.map((it, idx) => {
      sumQty = Math.round((sumQty + it.qty) * 100) / 100;
      sumTotal += it.total;
      const dateTimeStr = formatTxDateTime(it.time);
      const groupKey = `${it.invoiceNo}__${dateTimeStr}`;
      return {
        _dedupDateGroup: groupKey,
        cells: [
          idx + 1,
          dateTimeStr,
          it.code,
          it.name,
          it.unit,
          it.supp,
          it.qty,
          formatRp(it.total)
        ]
      };
    });

    reportData = {
      title: "LAPORAN PEMBELIAN PER ITEM PER SUPPLIER",
      periode: filterPeriodeStr || allPeriodeStr,
      dept: activeDept,
      columns: [
        { label: "No", align: "center", width: "5%" },
        { label: "Tanggal & Jam", align: "left", width: "13%" },
        { label: "Kode Item", align: "left", width: "13%" },
        { label: "Nama Barang", align: "left", width: "21%" },
        { label: "Satuan", align: "center", width: "7%" },
        { label: "Supplier", align: "left", width: "16%" },
        { label: "Qty Beli", align: "center", width: "10%" },
        { label: "Total Pembelian", align: "right", width: "15%" }
      ],
      rows,
      grandTotalRow: [
        { value: "TOTAL KESELURUHAN :", align: "right", span: 6 },
        { value: `${sumQty} Unit`, align: "center" },
        { value: formatRp(sumTotal), align: "right" }
      ]
    };
  }

  // 2.1 Laporan Pembelian Rekap / Harian / Bulanan / Tahunan
  else if (repKey === 'beli-per-transaksi') {
    let sumTotal = 0, sumTunai = 0, sumTransfer = 0, sumQris = 0, sumTempo = 0;
    const sortedPurs = purList.slice().sort((a, b) => String(b.created_at || b.invoice_date || '').localeCompare(String(a.created_at || a.invoice_date || '')));
    const rows = sortedPurs.map((p, idx) => {
      const gTotal = parseInt(p.grand_total ?? p.total_amount) || 0;
      const splitObj = parseSplitPayment(p.payment_method);
      const ch = splitPayChannel(p.payment_method);
      const isTempo = !splitObj && (ch === 'TEMPO' || (parseInt(p.debt_amount) || 0) > 0 || String(p.status || '').toUpperCase() === 'PENDING_TEMPO');
      let tunai = 0, transfer = 0, qris = 0, tempo = 0;
      if (splitObj) {
        tunai = splitObj.tunai;
        transfer = splitObj.transfer;
        qris = splitObj.qris;
        tempo = splitObj.tempo;
      } else if (isTempo) {
        const bd = resolvePurchaseTempoBreakdown(p, gTotal);
        tunai = bd.tunai;
        transfer = bd.transfer;
        qris = bd.qris;
        tempo = bd.tempo;
      } else if (ch === 'TRANSFER') {
        transfer = gTotal;
      } else if (ch === 'QRIS') {
        qris = gTotal;
      } else {
        tunai = gTotal;
      }
      sumTotal += gTotal; sumTunai += tunai; sumTransfer += transfer; sumQris += qris; sumTempo += tempo;
      const tglJam = formatDate(p.created_at || p.invoice_date);
      const metodeLbl = splitObj ? 'KOMBINASI' : (isTempo ? 'TEMPO' : (ch === 'TRANSFER' ? 'TRANSFER/BCA' : (ch === 'QRIS' ? 'QRIS' : 'TUNAI')));
      return {
        cells: [
          idx + 1,
          tglJam,
          p.invoice_no || p.id || '-',
          p.supplier_name || p.supplier_code || 'Supplier Umum',
          metodeLbl,
          formatRp(gTotal),
          formatRp(tunai),
          formatRp(transfer),
          formatRp(qris),
          formatRp(tempo)
        ]
      };
    });

    reportData = {
      title: `LAPORAN PEMBELIAN PER TRANSAKSI (${sortedPurs.length} FAKTUR)`,
      periode: filterPeriodeStr || allPeriodeStr,
      dept: activeDept,
      columns: [
        { label: "No", align: "center", width: "4%" },
        { label: "Tanggal & Jam", align: "left", width: "14%" },
        { label: "No. Faktur", align: "left", width: "15%" },
        { label: "Supplier", align: "left", width: "18%" },
        { label: "Metode", align: "center", width: "9%" },
        { label: "Total Faktur", align: "right", width: "10%" },
        { label: "Tunai", align: "right", width: "8%" },
        { label: "Transfer/BCA", align: "right", width: "8%" },
        { label: "QRIS", align: "right", width: "7%" },
        { label: "Hutang/Tempo", align: "right", width: "7%" }
      ],
      rows,
      grandTotalRow: [
        { value: `TOTAL (${sortedPurs.length} Faktur) :`, align: "right", span: 5 },
        { value: formatRp(sumTotal), align: "right" },
        { value: formatRp(sumTunai), align: "right" },
        { value: formatRp(sumTransfer), align: "right" },
        { value: formatRp(sumQris), align: "right" },
        { value: formatRp(sumTempo), align: "right" }
      ]
    };
  }

  else if (repKey === 'beli-rekap' || repKey === 'beli-harian' || repKey === 'beli-bulanan' || repKey === 'beli-tahunan') {
    if (repKey === 'beli-harian' || repKey === 'beli-bulanan' || repKey === 'beli-tahunan') {
      const byPeriod = {};
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      purList.forEach(p => {
        const rawDate = toLocalYmd(p.invoice_date || p.created_at) || todayStr;
        const key = repKey === 'beli-tahunan' ? rawDate.slice(0, 4) : (repKey === 'beli-bulanan' ? rawDate.slice(0, 7) : rawDate);
        if (!byPeriod[key]) byPeriod[key] = { count: 0, qty: 0, suppliers: new Set(), total: 0, tunai: 0, transfer: 0, qris: 0, kredit: 0 };
        byPeriod[key].suppliers.add(p.supplier_name || p.supplier_code || 'Supplier Umum');
        const gTotal = parseInt(p.grand_total ?? p.total_amount) || 0;
        const itemQty = sumDocQty(p, 1);
        const splitObj = parseSplitPayment(p.payment_method);
        const ch = splitPayChannel(p.payment_method);
        const isTempo = !splitObj && (ch === 'TEMPO' || (parseInt(p.debt_amount) || 0) > 0 || String(p.status || '').toUpperCase() === 'PENDING_TEMPO');
        byPeriod[key].count++;
        byPeriod[key].qty += itemQty;
        byPeriod[key].total += gTotal;
        if (splitObj) {
          byPeriod[key].tunai += splitObj.tunai;
          byPeriod[key].transfer += splitObj.transfer;
          byPeriod[key].qris += splitObj.qris;
          byPeriod[key].kredit += splitObj.tempo;
        } else if (isTempo) {
          const bd = resolvePurchaseTempoBreakdown(p, gTotal);
          byPeriod[key].tunai += bd.tunai;
          byPeriod[key].transfer += bd.transfer;
          byPeriod[key].qris += bd.qris;
          byPeriod[key].kredit += bd.tempo;
        } else if (ch === 'TRANSFER') {
          byPeriod[key].transfer += gTotal;
        } else if (ch === 'QRIS') {
          byPeriod[key].qris += gTotal;
        } else {
          byPeriod[key].tunai += gTotal;
        }
      });
      const keys = Object.keys(byPeriod).sort();
      let sumCnt = 0, sumQty = 0, sumTot = 0, sumCash = 0, sumTrf = 0, sumQris = 0, sumCred = 0;
      const rows = keys.map(k => {
        const v = byPeriod[k];
        sumCnt += v.count; sumQty += v.qty; sumTot += v.total; sumCash += v.tunai; sumTrf += v.transfer; sumQris += v.qris; sumCred += v.kredit;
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
            formatRp(v.transfer),
            formatRp(v.qris),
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
        periode: filterPeriodeStr || allPeriodeStr,
        dept: activeDept,
        columns: [
          { label: repKey === 'beli-tahunan' ? 'Tahun' : (repKey === 'beli-bulanan' ? 'Bulan' : 'Tanggal'), align: 'left', width: '11%' },
          { label: 'Jml Faktur', align: 'right', width: '7%' },
          { label: 'Supplier (Distributor)', align: 'left', width: '20%' },
          { label: 'Qty', align: 'right', width: '8%' },
          { label: 'Total Pembelian', align: 'right', width: '12%' },
          { label: 'Bayar Tunai', align: 'right', width: '11%' },
          { label: 'Transfer / BCA', align: 'right', width: '11%' },
          { label: 'Bayar QRIS', align: 'right', width: '10%' },
          { label: 'Hutang (Tempo)', align: 'right', width: '10%' }
        ],
        rows,
        grandTotalRow: [
          { value: 'TOTAL :', align: 'right', span: 1 },
          { value: sumCnt, align: 'right' },
          { value: '-', align: 'left' },
          { value: sumQty, align: 'right' },
          { value: formatRp(sumTot), align: 'right' },
          { value: formatRp(sumCash), align: 'right' },
          { value: formatRp(sumTrf), align: 'right' },
          { value: formatRp(sumQris), align: 'right' },
          { value: formatRp(sumCred), align: 'right' }
        ]
      };
    } else {
      let sumJmlItem = 0, sumSubTotal = 0, sumTotalAkhir = 0, sumBayarTunai = 0, sumBayarTransfer = 0, sumBayarQris = 0, sumBayarKredit = 0;
      let returnedPur = 0, returnedPurCount = 0;

      const rows = purList.map(p => {
        const gTotal = parseInt(p.grand_total ?? p.total_amount) || 0;
        const splitObj = parseSplitPayment(p.payment_method);
        const ch = splitPayChannel(p.payment_method);
        const itemCount = sumDocQty(p, 1);
        const isTempo = !splitObj && (ch === 'TEMPO' || (parseInt(p.debt_amount) || 0) > 0 || String(p.status || '').toUpperCase() === 'PENDING_TEMPO');
        let bayarTunai = 0, bayarTransfer = 0, bayarQris = 0, bayarKredit = 0;
        if (splitObj) {
          bayarTunai = splitObj.tunai;
          bayarTransfer = splitObj.transfer;
          bayarQris = splitObj.qris;
          bayarKredit = splitObj.tempo;
        } else if (isTempo) {
          const bd = resolvePurchaseTempoBreakdown(p, gTotal);
          bayarTunai = bd.tunai;
          bayarTransfer = bd.transfer;
          bayarQris = bd.qris;
          bayarKredit = bd.tempo;
        } else if (ch === 'TRANSFER') {
          bayarTransfer = gTotal;
        } else if (ch === 'QRIS') {
          bayarQris = gTotal;
        } else {
          bayarTunai = gTotal;
        }

        const invKey = String(p.invoice_no || p.id || '').trim();
        const st = String(p.status || '').toUpperCase();
        const retAmt = (st === 'RETURNED' || st === 'RETUR' || st === 'VOID' || st === 'CANCELLED')
          ? gTotal
          : (invKey
            ? Math.min(gTotal, rawReturns
                .filter(r => String(r.invoice_no || '').trim() === invKey && String(r.type || '').toUpperCase() === 'RETUR_BELI')
                .reduce((acc, r) => acc + (parseInt(r.total_amount, 10) || 0), 0))
            : 0);
        if (retAmt > 0) {
          returnedPur += retAmt;
          returnedPurCount += 1;
        }

        sumJmlItem += itemCount;
        sumSubTotal += gTotal;
        sumTotalAkhir += gTotal;
        sumBayarTunai += bayarTunai;
        sumBayarTransfer += bayarTransfer;
        sumBayarQris += bayarQris;
        sumBayarKredit += bayarKredit;

        return {
          cells: [
            p.invoice_no || p.id,
            formatDate(p.created_at || p.invoice_date),
            p.dept || activeDept,
            p.supplier_name || p.supplier_code || 'Supplier Umum',
            itemCount,
            formatRp(gTotal),
            formatRp(bayarTunai),
            formatRp(bayarTransfer),
            formatRp(bayarQris),
            formatRp(bayarKredit)
          ]
        };
      });

      const netPurAkhir = Math.max(0, sumTotalAkhir - returnedPur);

      reportData = {
        title: "LAPORAN PEMBELIAN REKAP",
        periode: filterPeriodeStr || allPeriodeStr,
        dept: activeDept,
        columns: [
          { label: "No Transaksi", align: "left", width: "14%" },
          { label: "Tanggal & Jam", align: "left", width: "13%" },
          { label: "Dept.", align: "center", width: "6%" },
          { label: "Supplier", align: "left", width: "17%" },
          { label: "Jml Item", align: "right", width: "7%" },
          { label: "Total Akhir", align: "right", width: "11%" },
          { label: "Tunai", align: "right", width: "8%" },
          { label: "Transfer/BCA", align: "right", width: "8%" },
          { label: "QRIS", align: "right", width: "8%" },
          { label: "Tempo", align: "right", width: "8%" }
        ],
        rows: rows,
        summaryBox: [
          { label: "Jumlah Item", value: sumJmlItem },
          { label: "Total Akhir (Kotor)", value: formatRp(sumTotalAkhir) },
          { label: "Bayar Tunai", value: formatRp(sumBayarTunai) },
          { label: "Transfer / BCA", value: formatRp(sumBayarTransfer) },
          { label: "Bayar QRIS", value: formatRp(sumBayarQris) },
          { label: "Bayar Tempo (Hutang)", value: formatRp(sumBayarKredit) },
          { label: `(-) Retur Pembelian (${returnedPurCount} Faktur)`, value: `- Rp ${formatRp(returnedPur)}` },
          { label: "(=) Total Pembelian Bersih", value: `Rp ${formatRp(netPurAkhir)}` }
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
      periode: filterPeriodeStr || allPeriodeStr,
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

  // 2.1c Laporan Retur Pembelian per Item
  else if (repKey === 'retur-beli-item') {
    const returBeli = returns.filter(r => (r.type || '').toUpperCase() === 'RETUR_BELI');
    const itemMap = {};
    returBeli.forEach(r => {
      const suppName = r.contact_name || 'Supplier';
      const rTime = r.created_at || r.date || '';
      getDocItems(r).forEach(it => {
        const nm = (it.item_name || it.name || 'Produk').trim();
        const uom = (it.uom || it.satuan || 'DUS').toUpperCase();
        const key = `${nm}||${uom}`;
        if (!itemMap[key]) {
          itemMap[key] = { code: it.item_id || it.barcode || it.id || '-', name: nm, uom, suppliers: new Set(), qty: 0, total: 0, lastTime: '' };
        }
        itemMap[key].lastTime = pickLatestIso(itemMap[key].lastTime, rTime);
        itemMap[key].suppliers.add(suppName);
        const q = parseFloat(it.qty) || 0;
        const sub = parseFloat(it.subtotal) || (q * (parseFloat(it.price) || 0));
        itemMap[key].qty += q;
        itemMap[key].total += sub;
      });
    });

    let sumQty = 0, sumTotal = 0;
    const rows = Object.values(itemMap).map((it, idx) => {
      sumQty += it.qty;
      sumTotal += it.total;
      return {
        cells: [
          idx + 1,
          formatTxDateTime(it.lastTime),
          it.code,
          it.name,
          it.uom,
          formatCustOrSuppLabel(it.suppliers, 'Supplier Umum'),
          it.qty,
          formatRp(it.total)
        ]
      };
    });

    reportData = {
      title: 'LAPORAN RETUR PEMBELIAN PER ITEM',
      periode: filterPeriodeStr || allPeriodeStr,
      dept: activeDept,
      columns: [
        { label: 'No', align: 'center', width: '5%' },
        { label: 'Tanggal & Jam', align: 'left', width: '13%' },
        { label: 'Kode Item', align: 'left', width: '12%' },
        { label: 'Nama Barang', align: 'left', width: '24%' },
        { label: 'Satuan', align: 'center', width: '8%' },
        { label: 'Supplier', align: 'left', width: '16%' },
        { label: 'Qty Retur', align: 'center', width: '9%' },
        { label: 'Total Nilai Potong', align: 'right', width: '13%' }
      ],
      rows,
      grandTotalRow: [
        { value: 'TOTAL RETUR PEMBELIAN PER ITEM :', align: 'right', span: 6 },
        { value: sumQty, align: 'center' },
        { value: formatRp(sumTotal), align: 'right' }
      ]
    };
  }

  // 2.2 Laporan Hutang Beredar & Cicilan Supplier (Buku Mutasi Hutang + Cicilan per Supplier)
  else if (repKey === 'beli-hutang' || repKey === 'hutang-beredar') {
    const bySupp = {};
    const ensureSupp = (suppName) => {
      const name = String(suppName || 'Supplier Umum').trim() || 'Supplier Umum';
      if (!bySupp[name]) bySupp[name] = { suppName: name, openingSaldo: 0, events: [] };
      return bySupp[name];
    };

    const hutangPaymentsAll = rawDebtPayments.filter(d =>
      String(d.type || '').toUpperCase() === 'HUTANG_SUPPLIER' &&
      matchKw(d.voucher_no, d.payment_no, d.invoice_no, d.ref_id, d.ref_invoice_no, d.contact_name, d.party_name)
    );
    const returBeliAllRaw = rawReturns.filter(r =>
      String(r.type || '').toUpperCase() === 'RETUR_BELI' &&
      matchKw(r.return_no, r.invoice_no, r.contact_name, r.reason)
    );
    const purAllMatched = rawPurList.filter(p =>
      matchKw(p.invoice_no, p.id, p.supplier_name, p.supplier_code)
    );

    const addEventOrOpening = (suppName, tglYmd, evObj) => {
      if (dateTo && tglYmd > dateTo) return;
      const grp = ensureSupp(suppName);
      if (dateFrom && tglYmd < dateFrom) {
        grp.openingSaldo += (evObj.jumlah || 0) - (evObj.bayar || 0);
      } else {
        grp.events.push(evObj);
      }
    };

    purAllMatched.forEach(p => {
      const pm = String(p.payment_method || 'CASH').toUpperCase();
      const gTotal = parseInt(p.grand_total ?? p.total_amount, 10) || 0;
      const inv = p.invoice_no || p.id || '-';
      const cicilanInv = hutangPaymentsAll
        .filter(dp => String(dp.ref_id || '') === String(inv))
        .reduce((s, dp) => s + (parseInt(dp.amount, 10) || 0), 0);
      const retInv = returBeliAllRaw
        .filter(r => String(r.invoice_no || '') === String(inv))
        .reduce((s, r) => s + (parseInt(r.total_amount, 10) || 0), 0);
      const sisaDb = parseInt(p.debt_amount, 10) || 0;
      const isTempo = pm === 'TEMPO' || sisaDb > 0 || cicilanInv > 0;
      if (!isTempo || gTotal <= 0) return;

      const tglYmd = toLocalYmd(p.invoice_date || p.created_at) || todayStr;
      const jtDisp = p.due_date && p.due_date !== '-' ? formatDate(p.due_date) : '-';
      const suppNm = p.supplier_name || p.supplier_code;
      const dpAmt = Math.max(0, gTotal - sisaDb - cicilanInv - retInv);
      addEventOrOpening(suppNm, tglYmd, {
        sortKey: `${tglYmd}_1_${inv}`,
        tgl: formatDate(p.created_at || p.invoice_date || tglYmd),
        bukti: inv,
        ket: `Pembelian Tempo (JT: ${jtDisp})`,
        metode: dpAmt > 0 ? 'TEMPO (DP)' : 'TEMPO',
        jumlah: gTotal,
        bayar: dpAmt
      });
    });

    returBeliAllRaw.forEach(r => {
      const amt = parseInt(r.total_amount, 10) || 0;
      if (amt <= 0) return;
      // Hanya potong hutang jika faktur pembelian asalnya TEMPO dan masih memiliki saldo hutang yang belum dilunasi cicilan
      const origPur = (rawPurList || []).find(p => String(p.invoice_no || p.id || '').trim() === String(r.invoice_no || '').trim());
      let effectiveCut = amt;
      if (origPur) {
        const pmOrig = String(origPur.payment_method || 'CASH').toUpperCase();
        const origDebt = parseInt(origPur.debt_amount, 10) || 0;
        const origTotal = parseInt(origPur.grand_total ?? origPur.total_amount, 10) || 0;
        const origPaid = parseInt(origPur.paid_amount, 10) || 0;
        const invNo = String(origPur.invoice_no || origPur.id || '').trim();
        const paidViaCicilan = hutangPaymentsAll
          .filter(dp => String(dp.ref_id || '') === invNo)
          .reduce((s, dp) => s + (parseInt(dp.amount, 10) || 0), 0);
        const wasTempo = pmOrig === 'TEMPO' || origDebt > 0 || (origTotal > 0 && origPaid < origTotal);
        if (!wasTempo) return;
        const maxCuttable = Math.max(0, origTotal - paidViaCicilan);
        effectiveCut = Math.min(amt, maxCuttable);
        if (effectiveCut <= 0) return;
      }
      const tglYmd = toLocalYmd(r.date || r.created_at) || todayStr;
      addEventOrOpening(r.contact_name, tglYmd, {
        sortKey: `${tglYmd}_3_${r.return_no || r.id}`,
        tgl: formatDate(r.created_at || r.date || tglYmd),
        bukti: r.return_no || r.id || '-',
        ket: `Retur Pembelian (${r.invoice_no || '-'})`,
        metode: 'POTONG HUTANG',
        jumlah: 0,
        bayar: effectiveCut
      });
    });

    hutangPaymentsAll.forEach(dp => {
      const amt = parseInt(dp.amount, 10) || 0;
      if (amt <= 0) return;
      const tglYmd = toLocalYmd(dp.created_at || dp.payment_date) || todayStr;
      addEventOrOpening(dp.contact_name || dp.party_name, tglYmd, {
        sortKey: `${tglYmd}_4_${dp.id || dp.ref_no}`,
        tgl: formatDate(dp.created_at || dp.payment_date || tglYmd),
        bukti: dp.id || dp.ref_no || '-',
        ket: `Bayar / Cicilan Hutang (${dp.ref_id || '-'})`,
        metode: dp.payment_method || 'TUNAI / CASH TOKO',
        jumlah: 0,
        bayar: amt
      });
    });

    const rows = [];
    let grandJumlah = 0, grandBayar = 0, grandSaldo = 0;

    Object.values(bySupp).forEach(group => {
      group.openingSaldo = Math.max(0, group.openingSaldo);
      if (group.events.length === 0 && group.openingSaldo === 0) return;
      group.events.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
      rows.push({
        isGroupHeader: true,
        content: `<span class="text-slate-500 font-bold mr-2">SUPPLIER</span> <span class="font-bold text-amber-800">${group.suppName}</span>`
      });
      let rawSaldo = group.openingSaldo;
      let subJumlah = group.openingSaldo;
      let subBayar = 0;
      if (group.openingSaldo > 0) {
        rows.push({
          cells: [
            dateFrom ? formatDate(dateFrom) : '-',
            'SALDO AWAL',
            'Saldo Hutang Sebelum Periode Ini',
            '-',
            `<span class="text-slate-600 font-bold">${formatRp(group.openingSaldo)}</span>`,
            formatRp(0),
            formatRp(rawSaldo)
          ]
        });
      }
      group.events.forEach(ev => {
        const jml = ev.jumlah || 0;
        const byr = ev.bayar || 0;
        subJumlah += jml;
        subBayar += byr;
        rawSaldo += (jml - byr);
        const sisaDisp = Math.max(0, rawSaldo);
        const jmlHtml = jml > 0 ? `<span class="text-rose-600 font-bold">${formatRp(jml)}</span>` : '0';
        const byrHtml = byr > 0 ? `<span class="text-emerald-600 font-bold">${formatRp(byr)}</span>` : '0';
        rows.push({
          cells: [ev.tgl, ev.bukti, ev.ket, ev.metode, jmlHtml, byrHtml, formatRp(sisaDisp)]
        });
      });
      const subSaldo = Math.max(0, rawSaldo);
      grandJumlah += subJumlah;
      grandBayar += subBayar;
      grandSaldo += subSaldo;
      rows.push({
        isSubTotal: true,
        span: 4,
        label: `Sub Total (${group.suppName}) :`,
        values: [formatRp(subJumlah), formatRp(subBayar), formatRp(subSaldo)]
      });
    });

    reportData = {
      title: "LAPORAN HUTANG BEREDAR & CICILAN",
      periode: filterPeriodeStr || allPeriodeStr,
      dept: activeDept,
      columns: [
        { label: "Tanggal", align: "left", width: "11%" },
        { label: "No. Bukti / Faktur", align: "left", width: "17%" },
        { label: "Keterangan", align: "left", width: "26%" },
        { label: "Metode Bayar", align: "left", width: "13%" },
        { label: "Jumlah", align: "right", width: "11%" },
        { label: "Bayar", align: "right", width: "11%" },
        { label: "Sisa", align: "right", width: "11%" }
      ],
      rows,
      grandTotalRow: [
        { value: "TOTAL KESELURUHAN :", align: "right", span: 4 },
        { value: formatRp(grandJumlah), align: "right" },
        { value: formatRp(grandBayar), align: "right" },
        { value: formatRp(grandSaldo), align: "right" }
      ]
    };
  }

  // 2.3 Laporan Pembayaran Hutang Supplier
  else if (repKey === 'bayar-hutang-lap' || repKey === 'beli-hutang-bayar') {
    const payRows = debtPayments.filter(p => p.type === 'HUTANG_SUPPLIER' || p.type === 'HUTANG');
    let totalBayar = 0;
    const rows = payRows.map(p => {
      const amt = parseInt(p.amount) || 0;
      totalBayar += amt;
      const party = p.contact_name || p.party_name || p.supplier_name || 'Supplier';
      return {
        cells: [
          p.payment_no || p.ref_no || p.id || `BH-${p.id}`,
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
      title: "LAPORAN PEMBAYARAN HUTANG",
      periode: filterPeriodeStr || allPeriodeStr,
      dept: "UTM",
      columns: [
        { label: "No Transaksi", align: "left", width: "20%" },
        { label: "Tanggal", align: "left", width: "12%" },
        { label: "Supplier", align: "left", width: "26%" },
        { label: "Cara Byr", align: "left", width: "10%" },
        { label: "No Faktur Hutang", align: "left", width: "12%" },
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

  // ==========================================
  // KATEGORI 3: LAPORAN MASTER DATA
  // ==========================================

  // 3.1 Daftar Item / Produk Toko (Sesuai DAFTAR ITEM.pdf)
  else if (repKey === 'stok-saldo-awal') {
    let sumSaldo = 0, sumNilai = 0;
    const rows = itemList.map((it, idx) => {
      const tCfg = typeof window !== 'undefined' && typeof window.getTimbanganConfig === 'function' ? window.getTimbanganConfig(it) : null;
      const isUnified = !tCfg && typeof window !== 'undefined' && typeof window.isUnifiedMultiUomItem === 'function' && window.isUnifiedMultiUomItem(it);
      const largestLvl = isUnified && typeof window.getLargestUomLevel === 'function' ? window.getLargestUomLevel(it) : null;
      const stkRaw = parseInt(it.initial_stock !== undefined ? it.initial_stock : (it.stock_awal || 0), 10) || 0;
      const curStkRaw = parseInt(it.stock, 10) || 0;
      const isLegacyDusInit = isUnified && largestLvl && largestLvl.conversion > 1 && stkRaw > 0 && stkRaw < largestLvl.conversion && curStkRaw >= (stkRaw * largestLvl.conversion);
      const stk = isLegacyDusInit ? (stkRaw * largestLvl.conversion) : stkRaw;
      const hpp = parseInt(it.buy_price, 10) || 0;
      const val = (typeof window !== 'undefined' && typeof window.calcExactStockAssetValue === 'function')
        ? window.calcExactStockAssetValue(it, stk)
        : (stk * hpp);
      sumSaldo += tCfg ? +(stk / tCfg.dusGram).toFixed(2) : (isUnified && largestLvl ? +(stk / largestLvl.conversion).toFixed(2) : stk);
      sumNilai += val;
      const baseUom = (it.base_uom || 'PCS').toUpperCase();
      const satTxt = tCfg
        ? `⚖️ DUS (${tCfg.dusKg}kg)`
        : (isUnified && largestLvl ? `📦 ${largestLvl.code} (${largestLvl.conversion} ${baseUom})` : baseUom);
      const stkTxt = tCfg && typeof window.formatTimbanganStock === 'function'
        ? `${window.formatTimbanganStock(stk, tCfg.dusGram)} (${stk.toLocaleString('id-ID')} gr)`
        : (isUnified && typeof window.formatMultiUomStock === 'function'
            ? `${window.formatMultiUomStock(it, stk)} (${stk.toLocaleString('id-ID')} ${baseUom})`
            : `${stk} ${baseUom}`);
      const hppTxt = tCfg
        ? `${formatRp(tCfg.hppDus || Math.round(hpp * tCfg.dusGram))}/Dus`
        : (isUnified && largestLvl
            ? `${formatRp(parseInt(largestLvl.buy_price, 10) || Math.round(hpp * largestLvl.conversion))}/${largestLvl.code}`
            : formatRp(hpp));
      return {
        cells: [
          idx + 1,
          it.barcode || it.id,
          it.name,
          satTxt,
          stkTxt,
          hppTxt,
          formatRp(val)
        ]
      };
    });
    reportData = {
      title: "LAPORAN SALDO AWAL ITEM",
      periode: filterPeriodeStr || allPeriodeStr,
      dept: activeDept,
      columns: [
        { label: "No", align: "center", width: "5%" },
        { label: "Kode / Barcode", align: "left", width: "16%" },
        { label: "Nama Item Produk", align: "left", width: "32%" },
        { label: "Satuan", align: "center", width: "9%" },
        { label: "Saldo Stok", align: "right", width: "10%" },
        { label: "Harga Pokok (HPP)", align: "right", width: "13%" },
        { label: "Total Nilai Saldo", align: "right", width: "15%" }
      ],
      rows,
      grandTotalRow: [
        { value: "TOTAL SALDO AWAL ITEM :", align: "right", span: 4 },
        { value: `${sumSaldo} Unit`, align: "right" },
        { value: "-", align: "center" },
        { value: formatRp(sumNilai), align: "right" }
      ]
    };
  }

  else if (repKey === 'stok-posisi') {
    const whMap = {};
    const whList = (typeof window !== 'undefined' && Array.isArray(window.cachedWarehouses) && window.cachedWarehouses.length > 0)
      ? window.cachedWarehouses
      : [{ id: 'WH_01', code: 'GD-01', name: 'Gudang Utama Toko', is_default: 1 }];
    whList.forEach(w => {
      if (w && w.id) whMap[w.id] = w.name || w.code || w.id;
      if (w && w.code) whMap[w.code] = w.name || w.code;
    });
    const transfers = (typeof window !== 'undefined' && Array.isArray(window.cachedTransfers)) ? window.cachedTransfers : [];
    const hasDistFn = typeof window !== 'undefined' && typeof window.computeItemWarehouseDist === 'function';
    const rows = [];
    let rowNo = 0;
    itemList.forEach(it => {
      const totalStok = Math.round((parseFloat(it.stock) || 0) * 1000) / 1000;
      const unit = it.base_uom || 'PCS';
      const tCfg = typeof window !== 'undefined' && typeof window.getTimbanganConfig === 'function' ? window.getTimbanganConfig(it) : null;
      const isUnified = !tCfg && typeof window !== 'undefined' && typeof window.isUnifiedMultiUomItem === 'function' && window.isUnifiedMultiUomItem(it);
      const uomCount = isUnified && typeof window.getItemUomLevelsSorted === 'function' ? window.getItemUomLevelsSorted(it).length : 1;
      const satDisp = tCfg ? 'TIMBANGAN' : (isUnified ? `${uomCount} Satuan` : unit);
      const minStok = tCfg ? Math.round((parseFloat(tCfg.minKg) || 2) * 1000) : (parseInt(it.min_stock, 10) || 2);

      let locEntries = null;
      if (hasDistFn) {
        const { homeMeta, dist } = window.computeItemWarehouseDist(it, whList, transfers);
        const entries = Object.entries(dist).filter(([, q]) => q > 0);
        if (entries.length === 0) entries.push([homeMeta.id, 0]);
        locEntries = entries;
      } else {
        locEntries = [[it.warehouse_id || 'WH_01', totalStok]];
      }

      locEntries.forEach(([locId, locQty]) => {
        rowNo++;
        const stokDisp = typeof window !== 'undefined' && typeof window.formatMultiUomStock === 'function'
          ? window.formatMultiUomStock(it, locQty)
          : `${locQty} ${unit}`;
        const statusTxt = locQty <= 0 ? 'HABIS' : (locQty <= minStok ? 'MENIPIS' : 'TERSEDIA');
        const whName = whMap[locId] || it.rack || locId || 'Gudang Utama Toko';
        rows.push({
          cells: [
            rowNo,
            it.barcode || it.id,
            it.name,
            whName,
            satDisp,
            stokDisp,
            statusTxt
          ]
        });
      });
    });

    reportData = {
      title: "LAPORAN DAFTAR POSISI STOK ITEM (PER LOKASI / GUDANG)",
      periode: `PER : ${nowDisplay}`,
      dept: activeDept,
      columns: [
        { label: "No", align: "center", width: "5%" },
        { label: "Kode Item", align: "left", width: "15%" },
        { label: "Nama Item", align: "left", width: "26%" },
        { label: "Lokasi Gudang / Rak", align: "left", width: "18%" },
        { label: "Satuan", align: "center", width: "10%" },
        { label: "Posisi Stok Fisik", align: "right", width: "16%" },
        { label: "Status", align: "center", width: "10%" }
      ],
      rows,
      grandTotalRow: [
        { value: `TOTAL POSISI STOK: ${itemList.length} Produk Terdaftar`, align: "left", span: 7 }
      ]
    };
  }

  else if (repKey === 'daftar-item') {
    const rows = itemList.map(it => {
      const stok = parseInt(it.stock) || 0;
      const unit = it.base_uom || 'PCS';
      const price = parseInt(it.sell_price) || 0;
      const tCfg = typeof window !== 'undefined' && typeof window.getTimbanganConfig === 'function' ? window.getTimbanganConfig(it) : null;
      const isUnified = !tCfg && typeof window !== 'undefined' && typeof window.isUnifiedMultiUomItem === 'function' && window.isUnifiedMultiUomItem(it);
      const stokDisp = typeof window !== 'undefined' && typeof window.formatMultiUomStock === 'function'
        ? window.formatMultiUomStock(it, stok)
        : `${stok} ${unit}`;
      const priceDisp = tCfg
        ? `${formatRp(parseInt(tCfg.p3 || tCfg.p1, 10) || price)}/kg`
        : (isUnified && typeof window.getLargestUomLevel === 'function'
            ? `${formatRp(window.getLargestUomLevel(it).price || price)}/${window.getLargestUomLevel(it).code}`
            : formatRp(price));
      return {
        cells: [
          it.barcode || it.id,
          it.name,
          it.brand || '-',
          it.category || 'MNM',
          it.rack || '-',
          stokDisp,
          priceDisp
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
      const code = c.code || c.id;
      const addr = (typeof window !== 'undefined' && typeof window.getSavedContactAddress === 'function')
        ? (window.getSavedContactAddress(code, c.address || '') || '-')
        : (c.address || '-');
      return {
        cells: [
          code,
          c.name,
          addr,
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
      const code = s.code || s.id;
      const addr = (typeof window !== 'undefined' && typeof window.getSavedContactAddress === 'function')
        ? (window.getSavedContactAddress(code, s.address || '') || '-')
        : (s.address || '-');
      return {
        cells: [
          code,
          s.name,
          addr,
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
      periode: filterPeriodeStr || allPeriodeStr,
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
      const tCfg = typeof window !== 'undefined' && typeof window.getTimbanganConfig === 'function' ? window.getTimbanganConfig(it) : null;
      const stok = parseInt(it.stock) || 0;
      const hpp = parseInt(it.buy_price) || 0;
      const jual = parseInt(it.sell_price) || 0;
      const subBeli = (typeof window !== 'undefined' && typeof window.calcExactStockAssetValue === 'function')
        ? window.calcExactStockAssetValue(it, stok)
        : (stok * hpp);
      const subJual = tCfg ? Math.round((stok / 1000) * (parseInt(tCfg.p3 || tCfg.p1, 10) || jual)) : (stok * jual);
      totalAsetBeli += subBeli;
      totalAsetJual += subJual;
      const isUnified = !tCfg && typeof window !== 'undefined' && typeof window.isUnifiedMultiUomItem === 'function' && window.isUnifiedMultiUomItem(it);
      const stokDisp = tCfg && typeof window.formatTimbanganStock === 'function'
        ? `${window.formatTimbanganStock(stok, tCfg.dusGram)} (${stok.toLocaleString('id-ID')} gr)`
        : (isUnified && typeof window.formatMultiUomStock === 'function'
            ? `${window.formatMultiUomStock(it, stok)} (${stok.toLocaleString('id-ID')} ${it.base_uom || 'PCS'})`
            : `${stok} ${it.base_uom || 'PCS'}`);
      const largestLvl = isUnified && typeof window.getLargestUomLevel === 'function' ? window.getLargestUomLevel(it) : null;
      const hppDisp = tCfg
        ? `${formatRp(tCfg.hppDus || Math.round(hpp * tCfg.dusGram))}/Dus`
        : (isUnified && largestLvl
            ? `${formatRp(parseInt(largestLvl.buy_price, 10) || Math.round(hpp * largestLvl.conversion))}/${largestLvl.code}`
            : formatRp(hpp));
      const jualDisp = tCfg
        ? `${formatRp(parseInt(tCfg.p3 || tCfg.p1, 10) || jual)}/kg`
        : (isUnified && largestLvl
            ? `${formatRp(parseInt(largestLvl.price, 10) || jual)}/${largestLvl.code}`
            : formatRp(jual));

      return {
        cells: [
          idx + 1,
          it.barcode || it.id,
          it.name,
          stokDisp,
          hppDisp,
          formatRp(subBeli),
          jualDisp,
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

  else if (repKey === 'stok-keluar-masuk') {
    const canViewAdjReport = typeof window.hasMatrixPerm === 'function'
      ? window.hasMatrixPerm('mat-l-keluar-masuk')
      : (String(window.appState?.role || 'admin').toLowerCase() === 'admin');
    if (!canViewAdjReport) {
      reportData = {
        title: "LAPORAN ITEM MASUK / KELUAR (KHUSUS ADMIN)",
        periode: filterPeriodeStr || allPeriodeStr,
        dept: activeDept,
        columns: [{ label: "Akses Ditolak", align: "center", width: "100%" }],
        rows: [{ cells: ["⚠️ Laporan Item Masuk / Keluar hanya dapat diakses oleh Admin."] }]
      };
    } else {
      let sumMasuk = 0;
      let sumKeluar = 0;
      const rows = stockAdjustments.map((a, idx) => {
        const isMasuk = ['MASUK', 'IN'].includes(String(a.type || '').toUpperCase());
        const q = parseInt(a.qty, 10) || 0;
        const eff = parseInt(a.effective_qty ?? q, 10) || 0;
        if (isMasuk) sumMasuk += eff;
        else sumKeluar += eff;
        return {
          cells: [
            idx + 1,
            a.adj_no || a.id || '-',
            formatDate(a.date || a.created_at),
            isMasuk ? 'MASUK (+)' : 'KELUAR (-)',
            a.item_barcode || a.item_id || '-',
            a.item_name || '-',
            a.uom || 'PCS',
            isMasuk ? `+${q}` : `-${q}`,
            a.reason || a.notes || '-',
            a.user_name || 'Admin'
          ]
        };
      });
      reportData = {
        title: "LAPORAN ITEM MASUK / KELUAR (NON-TRANSAKSI)",
        periode: filterPeriodeStr || allPeriodeStr,
        dept: activeDept,
        columns: [
          { label: "No", align: "center", width: "5%" },
          { label: "No. Bukti", align: "left", width: "13%" },
          { label: "Tanggal", align: "left", width: "10%" },
          { label: "Jenis", align: "center", width: "9%" },
          { label: "Kode Item", align: "left", width: "12%" },
          { label: "Nama Barang", align: "left", width: "18%" },
          { label: "Satuan", align: "center", width: "7%" },
          { label: "Qty", align: "right", width: "6%" },
          { label: "Alasan / Keterangan", align: "left", width: "13%" },
          { label: "Admin", align: "center", width: "7%" }
        ],
        rows,
        summaryBox: [
          { label: "Total Item Masuk (+)", value: `+${sumMasuk} Unit` },
          { label: "Total Item Keluar (-)", value: `-${sumKeluar} Unit` },
          { label: "Selisih Bersih Stok", value: `${sumMasuk - sumKeluar >= 0 ? '+' : ''}${sumMasuk - sumKeluar} Unit` }
        ]
      };
    }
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
      const getConv = (itmObj, uomCode) => {
        if (!uomCode) return 1;
        const sat = String(uomCode).trim().toUpperCase();
        const base = String(itmObj.base_uom || 'PCS').trim().toUpperCase();
        if (sat === base) return 1;
        if (typeof window !== 'undefined' && typeof window.getItemUomLevelsSorted === 'function') {
          const lv = window.getItemUomLevelsSorted(itmObj).find(l => l.code === sat);
          if (lv) return Math.max(1, parseInt(lv.conversion, 10) || 1);
        }
        return 1;
      };
      purList.forEach(p => {
        getDocItems(p).forEach(pi => {
          if (matchItemLine(pi, it)) {
            const q = parseInt(pi.qty ?? pi.quantity ?? pi.jumlah, 10) || 1;
            masuk += q * getConv(it, pi.uom || pi.unit);
          }
        });
      });
      let keluar = 0;
      txList.forEach(t => {
        getDocItems(t).forEach(ti => {
          if (matchItemLine(ti, it)) {
            const q = parseInt(ti.qty ?? ti.quantity ?? ti.jumlah, 10) || 1;
            keluar += q * getConv(it, ti.uom || ti.unit);
          }
        });
      });
      (rawReturns || []).filter(r => inDateRange(r.date || r.created_at)).forEach(r => {
        const rType = String(r.type || '').toUpperCase();
        getDocItems(r).forEach(ri => {
          if (!matchItemLine(ri, it)) return;
          const q = (parseInt(ri.qty ?? ri.quantity ?? ri.jumlah, 10) || 1) * getConv(it, ri.uom || ri.unit);
          if (rType === 'RETUR_JUAL') masuk += q;
          else if (rType === 'RETUR_BELI') keluar += q;
        });
      });
      stockAdjustments.forEach(a => {
        if (!matchItemLine({ item_id: a.item_id, barcode: a.item_barcode || a.barcode, item_name: a.item_name }, it)) return;
        const isMasuk = ['MASUK', 'IN'].includes(String(a.type || '').toUpperCase());
        const q = parseInt(a.effective_qty ?? a.qty, 10) || 0;
        if (isMasuk) masuk += q;
        else keluar += q;
      });
      const tCfgMut = typeof window !== 'undefined' && typeof window.getTimbanganConfig === 'function' ? window.getTimbanganConfig(it) : null;
      const isUnifiedMut = !tCfgMut && typeof window !== 'undefined' && typeof window.isUnifiedMultiUomItem === 'function' && window.isUnifiedMultiUomItem(it);
      const largestMut = isUnifiedMut && typeof window.getLargestUomLevel === 'function' ? window.getLargestUomLevel(it) : null;
      const uomCountMut = isUnifiedMut && typeof window.getItemUomLevelsSorted === 'function' ? window.getItemUomLevelsSorted(it).length : 1;
      const rawInitMut = parseInt(it.initial_stock !== undefined ? it.initial_stock : (it.stock_awal || 0), 10) || 0;
      const isLegacyDusInitMut = isUnifiedMut && largestMut && largestMut.conversion > 1 && rawInitMut > 0 && rawInitMut < largestMut.conversion && stok >= (rawInitMut * largestMut.conversion);
      const saldoAwal = isLegacyDusInitMut ? (rawInitMut * largestMut.conversion) : rawInitMut;
      const subBeli = (typeof window !== 'undefined' && typeof window.calcExactStockAssetValue === 'function')
        ? window.calcExactStockAssetValue(it, stok)
        : (stok * hpp);
      sumMasuk += masuk;
      sumKeluar += keluar;
      sumAkhir += stok;
      totalAsetHpp += subBeli;
      const satMutDisp = tCfgMut ? 'TIMBANGAN' : (isUnifiedMut ? `${uomCountMut} Satuan` : (it.base_uom || 'PCS'));
      const hppMutDisp = tCfgMut
        ? `${formatRp(tCfgMut.hppDus || Math.round(hpp * tCfgMut.dusGram))}/Dus`
        : (isUnifiedMut && largestMut
            ? `${formatRp(parseInt(largestMut.buy_price, 10) || Math.round(hpp * largestMut.conversion))}/${largestMut.code}`
            : formatRp(hpp));
      const saldoAwalDisp = typeof window !== 'undefined' && typeof window.formatMultiUomStock === 'function'
        ? window.formatMultiUomStock(it, saldoAwal)
        : String(saldoAwal);
      const stokAkhirDisp = typeof window !== 'undefined' && typeof window.formatMultiUomStock === 'function'
        ? window.formatMultiUomStock(it, stok)
        : String(stok);
      return {
        cells: [
          idx + 1,
          it.barcode || it.id,
          it.name,
          satMutDisp,
          saldoAwalDisp,
          masuk > 0 ? `+${masuk}` : '0',
          keluar > 0 ? `-${keluar}` : '0',
          stokAkhirDisp,
          hppMutDisp,
          formatRp(subBeli)
        ]
      };
    });
    reportData = {
      title: "LAPORAN NILAI & MUTASI PERSEDIAAN ITEM",
      periode: filterPeriodeStr || allPeriodeStr,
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
      periode: filterPeriodeStr || allPeriodeStr,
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
      const rawBoxQty = parseInt(cv.box_qty, 10) || 0;
      const rawPieceAdded = parseInt(cv.piece_added, 10) || 0;
      const ratio = parseInt(cv.conversion_ratio, 10) || 1;
      const uomRank = { GRAM: 1, GR: 1, ONS: 2, '250 GRAM': 2, '250GR': 2, '500 GRAM': 3, '500GR': 3, PCS: 1, BUNGKUS: 1, BTL: 1, BOTOL: 1, POUCH: 2, RENCENG: 3, PACK: 3, IKT: 4, IKAT: 4, KG: 4, SLOP: 4, BAL: 5, DUS: 6, KARTON: 6, SAK: 6, KARUNG: 6 };
      const rFrom = uomRank[String(cv.box_uom || '').toUpperCase()] || 0;
      const rTo = uomRank[String(cv.piece_uom || '').toUpperCase()] || 0;
      const isGabung =
        String(cv.conversion_no || '').startsWith('GB-') ||
        String(cv.mode || '').toLowerCase() === 'gabung' ||
        rawBoxQty < 0 ||
        (rFrom > 0 && rTo > 0 && rFrom < rTo) ||
        (rawBoxQty > 0 && rawPieceAdded > 0 && rawBoxQty > rawPieceAdded);
      const bQty = Math.abs(rawBoxQty);
      const pAdd = Math.abs(rawPieceAdded) || (isGabung ? Math.max(1, Math.round(bQty / ratio)) : (bQty * ratio));
      const fromName = isGabung && rawBoxQty < 0 ? (cv.piece_item_name || cv.piece_item_id || '-') : (cv.box_item_name || cv.box_item_id || '-');
      const fromUom = isGabung && rawBoxQty < 0 ? (cv.piece_uom || 'PCS') : (cv.box_uom || 'DUS');
      const toName = isGabung && rawBoxQty < 0 ? (cv.box_item_name || cv.box_item_id || '-') : (cv.piece_item_name || cv.piece_item_id || '-');
      const toUom = isGabung && rawBoxQty < 0 ? (cv.box_uom || 'DUS') : (cv.piece_uom || 'PCS');
      const outQty = isGabung && rawBoxQty < 0 ? pAdd : bQty;
      const inQty = isGabung && rawBoxQty < 0 ? bQty : pAdd;
      sumBox += outQty;
      sumAdded += inQty;
      return {
        cells: [
          idx + 1,
          cv.conversion_no || cv.id || '-',
          formatDate(cv.created_at || cv.date),
          fromName,
          `-${outQty} ${fromUom}`,
          isGabung ? `${ratio} : 1 (Gabung)` : `1 : ${ratio} (Pecah)`,
          toName,
          `+${inQty} ${toUom}`
        ]
      };
    });
    reportData = {
      title: 'LAPORAN PEMECAHAN BARANG (KONVERSI SATUAN)',
      periode: filterPeriodeStr || allPeriodeStr,
      dept: activeDept,
      columns: [
        { label: 'No', align: 'center', width: '5%' },
        { label: 'No. Bukti', align: 'left', width: '14%' },
        { label: 'Tanggal', align: 'left', width: '11%' },
        { label: 'Barang Asal', align: 'left', width: '22%' },
        { label: 'Jml Keluar (-)', align: 'right', width: '11%' },
        { label: 'Rasio / Mode', align: 'center', width: '11%' },
        { label: 'Barang Tujuan', align: 'left', width: '16%' },
        { label: 'Hasil Masuk (+)', align: 'right', width: '10%' }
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
    const getConvTgl = (itmObj, uomCode) => {
      if (!uomCode) return 1;
      const sat = String(uomCode).trim().toUpperCase();
      const base = String(itmObj.base_uom || 'PCS').trim().toUpperCase();
      if (sat === base) return 1;
      if (typeof window !== 'undefined' && typeof window.getItemUomLevelsSorted === 'function') {
        const lv = window.getItemUomLevelsSorted(itmObj).find(l => l.code === sat);
        if (lv) return Math.max(1, parseInt(lv.conversion, 10) || 1);
      }
      return 1;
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
              const q = parseInt(ti.qty ?? ti.quantity ?? ti.jumlah, 10) || 0;
              stokPadaTgl += q * getConvTgl(it, ti.uom || ti.unit);
            }
          });
        }
      });
      rawPurList.forEach(p => {
        const pd = toLocalYmd(p.invoice_date || p.created_at);
        if (pd && pd > targetDate) {
          getDocItems(p).forEach(pi => {
            if (matchLineItem(pi, it)) {
              const q = parseInt(pi.qty ?? pi.quantity ?? pi.jumlah, 10) || 0;
              stokPadaTgl = Math.max(0, stokPadaTgl - (q * getConvTgl(it, pi.uom || pi.unit)));
            }
          });
        }
      });
      const tCfg = typeof window !== 'undefined' && typeof window.getTimbanganConfig === 'function' ? window.getTimbanganConfig(it) : null;
      const isUnified = !tCfg && typeof window !== 'undefined' && typeof window.isUnifiedMultiUomItem === 'function' && window.isUnifiedMultiUomItem(it);
      const largestLvl = isUnified && typeof window.getLargestUomLevel === 'function' ? window.getLargestUomLevel(it) : null;
      const uomCount = isUnified && typeof window.getItemUomLevelsSorted === 'function' ? window.getItemUomLevelsSorted(it).length : 1;
      const hpp = parseInt(it.buy_price) || 0;
      const nilai = stokPadaTgl * hpp;
      sumQty += stokPadaTgl;
      sumNilai += nilai;
      const satDisp = tCfg ? 'TIMBANGAN' : (isUnified ? `${uomCount} Satuan` : (it.base_uom || 'PCS'));
      const stokDisp = typeof window !== 'undefined' && typeof window.formatMultiUomStock === 'function'
        ? window.formatMultiUomStock(it, stokPadaTgl)
        : `${stokPadaTgl} ${it.base_uom || 'PCS'}`;
      const hppDisp = tCfg
        ? `${formatRp(tCfg.hppDus || Math.round(hpp * tCfg.dusGram))}/Dus`
        : (isUnified && largestLvl
            ? `${formatRp(parseInt(largestLvl.buy_price, 10) || Math.round(hpp * largestLvl.conversion))}/${largestLvl.code}`
            : formatRp(hpp));
      return {
        cells: [idx + 1, it.barcode || it.id || '-', it.name || '-', satDisp, stokDisp, hppDisp, formatRp(nilai)]
      };
    });

    reportData = {
      title: 'LAPORAN POSISI STOK PER TANGGAL (F.OS 26)',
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

  // 4.3 Kartu Stok Barang (In/Out) — PURE (Pembelian, Penjualan, Retur, Item Masuk/Keluar, Transfer) terurut terbaru
  else if (repKey === 'stok-kartu') {
    const logs = [];
    const findMasterByLine = (line) => {
      const bc = String(line.barcode || line.item_id || line.productId || line.id || '').trim().toLowerCase();
      const nm = String(line.item_name || line.name || '').trim().toLowerCase();
      return (itemList || []).find(m => bc && (String(m.id || '').toLowerCase() === bc || String(m.barcode || '').toLowerCase() === bc))
        || (itemList || []).find(m => nm && String(m.name || '').toLowerCase() === nm)
        || null;
    };
    const calcLineBaseQty = (line) => {
      const q = parseInt(line.qty ?? line.quantity ?? line.jumlah, 10) || 1;
      const sat = String(line.uom || line.unit || '').trim().toUpperCase();
      const m = findMasterByLine(line);
      if (m && sat && typeof window !== 'undefined' && typeof window.getItemUomLevelsSorted === 'function') {
        const base = String(m.base_uom || 'PCS').trim().toUpperCase();
        if (sat !== base) {
          const lv = window.getItemUomLevelsSorted(m).find(l => l.code === sat);
          if (lv && lv.conversion > 1) {
            return { q, sat, baseQty: q * lv.conversion, baseUom: base, conv: lv.conversion };
          }
        }
      }
      return { q, sat: sat || (m?.base_uom || 'PCS'), baseQty: q, baseUom: (m?.base_uom || sat || 'PCS'), conv: 1 };
    };

    purList.forEach(p => {
      const docItems = getDocItems(p);
      let totalIn = 0;
      const pItems = docItems.map(pi => {
        const c = calcLineBaseQty(pi);
        totalIn += c.baseQty;
        return `${pi.item_name || pi.name || 'Item'} (${c.q} ${c.sat}${c.conv > 1 ? ` = ${c.baseQty} ${c.baseUom}` : ''})`;
      }).join(', ');
      logs.push({
        rawTime: p.created_at || p.invoice_date || '',
        tgl: formatDate(p.invoice_date || p.created_at),
        bukti: p.invoice_no || p.id,
        ket: `Pembelian dari ${p.supplier_name || 'Supplier'}${pItems ? ' [' + pItems + ']' : ''}`,
        masuk: totalIn || sumDocQty(p, 1),
        keluar: 0
      });
    });
    txList.forEach(t => {
      const docItems = getDocItems(t);
      let totalOut = 0;
      const tItems = docItems.map(ti => {
        const c = calcLineBaseQty(ti);
        totalOut += c.baseQty;
        return `${ti.item_name || ti.name || 'Item'} (${c.q} ${c.sat}${c.conv > 1 ? ` = ${c.baseQty} ${c.baseUom}` : ''})`;
      }).join(', ');
      logs.push({
        rawTime: t.created_at || t.invoice_date || '',
        tgl: formatDate(t.created_at || t.invoice_date),
        bukti: t.invoice_no || t.id,
        ket: `Penjualan Kasir (${getTxCustomerName(t)})${tItems ? ' [' + tItems + ']' : ''}`,
        masuk: 0,
        keluar: totalOut || sumDocQty(t, 1)
      });
    });
    (rawReturns || []).filter(r => inDateRange(r.date || r.created_at)).forEach(r => {
      const rType = String(r.type || '').toUpperCase();
      const isRetJual = rType === 'RETUR_JUAL';
      const isRetBeli = rType === 'RETUR_BELI';
      if (!isRetJual && !isRetBeli) return;
      const docItems = getDocItems(r);
      let totalR = 0;
      const rItems = docItems.map(ri => {
        const c = calcLineBaseQty(ri);
        totalR += c.baseQty;
        return `${ri.item_name || ri.name || 'Item'} (${c.q} ${c.sat})`;
      }).join(', ');
      logs.push({
        rawTime: r.created_at || r.date || '',
        tgl: formatDate(r.date || r.created_at),
        bukti: r.return_no || r.id || '-',
        ket: `${isRetJual ? 'Retur Penjualan (Masuk)' : 'Retur Pembelian (Keluar)'} (${r.invoice_no || '-'}) [${rItems}]`,
        masuk: isRetJual ? totalR : 0,
        keluar: isRetBeli ? totalR : 0
      });
    });
    stockAdjustments.forEach(a => {
      const isMasuk = ['MASUK', 'IN'].includes(String(a.type || '').toUpperCase());
      const q = parseInt(a.effective_qty ?? a.qty, 10) || 0;
      logs.push({
        rawTime: a.created_at || a.date || '',
        tgl: formatDate(a.date || a.created_at),
        bukti: a.adj_no || a.id,
        ket: `${isMasuk ? 'Item Masuk (Admin)' : 'Item Keluar (Admin)'}: ${a.item_name || '-'} (${a.reason || a.notes || '-'})`,
        masuk: isMasuk ? q : 0,
        keluar: isMasuk ? 0 : q
      });
    });
    transfers.forEach(tr => {
      const q = parseInt(tr.qty, 10) || 1;
      logs.push({
        rawTime: tr.created_at || tr.date || '',
        tgl: formatDate(tr.date || tr.created_at),
        bukti: tr.transfer_no || tr.evidence_no || tr.id,
        ket: `Transfer Gudang: ${tr.item_name || '-'} (${q} ${tr.uom || 'PCS'}) | ${tr.from_warehouse_name || tr.from_warehouse_id || 'Gudang'} -> ${tr.to_warehouse_name || tr.to_warehouse_id || 'Tujuan'}`,
        masuk: 0,
        keluar: 0
      });
    });

    logs.sort((a, b) => String(b.rawTime || '').localeCompare(String(a.rawTime || '')));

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
      periode: filterPeriodeStr || allPeriodeStr,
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
    const classifyChannel = (pmRaw) => {
      const s = String(pmRaw || 'CASH').toUpperCase();
      if (s.includes('QRIS') || s.includes('DOMPET') || s.includes('GOPAY') || s.includes('OVO') || s.includes('DANA')) return 'QRIS';
      if (s.includes('BCA') || s.includes('BANK') || s.includes('TRANSFER') || s.includes('TRF') || s.includes('DEBIT') || s.includes('KARTU')) return 'BCA';
      return 'TUNAI';
    };

    const rawCashTransfers = window.cachedCashTransfers || [];
    const cashTransfers = rawCashTransfers.filter(ct =>
      inDateRange(ct.date || ct.created_at) &&
      matchKw(ct.transfer_no, ct.from_account, ct.to_account, ct.notes)
    );

    const kasEntries = [];
    txList.forEach(t => {
      const pm = String(t.payment_method || 'CASH').toUpperCase();
      const gTotal = parseInt(t.grand_total, 10) || 0;
      const paid = parseInt(t.paid_amount, 10) || 0;
      const splitObj = parseSplitPayment(pm, t.invoice_no || t.id);
      if (splitObj) {
        const baseMeta = {
          rawDate: toLocalYmd(t.created_at || t.invoice_date) || todayStr,
          tgl: formatDate(t.created_at || t.invoice_date),
          bukti: t.invoice_no || t.id || '-',
          ket: `Penjualan Kombinasi (${getTxCustomerName(t)})`,
          keluar: 0
        };
        if (splitObj.tunai > 0) kasEntries.push({ ...baseMeta, channel: 'TUNAI', masuk: splitObj.tunai });
        if (splitObj.transfer > 0) kasEntries.push({ ...baseMeta, channel: 'BCA', masuk: splitObj.transfer });
        if (splitObj.qris > 0) kasEntries.push({ ...baseMeta, channel: 'QRIS', masuk: splitObj.qris });
        return;
      }
      const invKeyTx = String(t.invoice_no || t.id || '').trim();
      const dpOnlyTx = Math.max(0, paid - (paidByInvMap[invKeyTx] || 0));
      const inAmt = (pm === 'TEMPO' || pm === 'BON') ? dpOnlyTx : (paid > 0 ? Math.min(paid, gTotal) : gTotal);
      if (inAmt > 0) {
        kasEntries.push({
          rawDate: toLocalYmd(t.created_at || t.invoice_date) || todayStr,
          tgl: formatDate(t.created_at || t.invoice_date),
          bukti: t.invoice_no || t.id || '-',
          channel: classifyChannel(pm),
          ket: `Penjualan Kasir (${getTxCustomerName(t)})`,
          masuk: inAmt,
          keluar: 0
        });
      }
    });

    // Catatan: Laporan Kas & Bank dikhususkan untuk arus uang Tab Penjualan
    // (Penjualan Kasir + Pelunasan Piutang Pelanggan - Retur Penjualan Tunai/Bank + Mutasi Setor Antar Kas)
    // Tidak dikurangi oleh Pembelian Supplier / Bayar Hutang Supplier karena tidak ada saldo modal kas awal.
    const returJualKasList = (rawReturns || []).filter(rj =>
      String(rj.type || '').toUpperCase() === 'RETUR_JUAL' &&
      inDateRange(rj.date || rj.created_at) &&
      matchKw(rj.return_no, rj.invoice_no, rj.contact_name, rj.reason)
    );
    returJualKasList.forEach(rj => {
      const amt = parseInt(rj.total_amount, 10) || 0;
      if (amt <= 0) return;
      const origTx = txList.find(t => String(t.invoice_no || t.id || '') === String(rj.invoice_no || ''))
        || (window.cachedTransactions || []).find(t => String(t.invoice_no || t.id || '') === String(rj.invoice_no || ''));
      const pmOrig = String(origTx?.payment_method || 'CASH').toUpperCase();
      // Jika faktur asalnya Tempo tanpa bayar tunai, retur memotong piutang (bukan kas keluar)
      if (pmOrig === 'TEMPO' || pmOrig === 'BON') {
        const paidOrig = parseInt(origTx?.paid_amount, 10) || 0;
        if (paidOrig <= 0) return;
      }
      kasEntries.push({
        rawDate: toLocalYmd(rj.date || rj.created_at) || todayStr,
        tgl: formatDate(rj.date || rj.created_at),
        bukti: rj.return_no || rj.id || '-',
        channel: classifyChannel(pmOrig === 'TEMPO' || pmOrig === 'BON' ? 'CASH' : pmOrig),
        ket: `Retur Penjualan (${rj.invoice_no || rj.contact_name || 'Umum'})`,
        masuk: 0,
        keluar: amt
      });
    });

    // Arus kas HANYA dari Penjualan (Penjualan Kasir + Terima Cicilan Piutang - Retur Jual + Mutasi Antar Kas).
    // Pembelian Supplier & Bayar Hutang Supplier tidak mengurangi Kas & Bank.
    debtPayments.forEach(dp => {
      const amt = parseInt(dp.amount, 10) || 0;
      if (amt <= 0) return;
      const isHutang = String(dp.type || '').toUpperCase() === 'HUTANG_SUPPLIER';
      if (isHutang) return;
      kasEntries.push({
        rawDate: toLocalYmd(dp.payment_date || dp.created_at) || todayStr,
        tgl: formatDate(dp.payment_date || dp.created_at),
        bukti: dp.id || dp.ref_no || '-',
        channel: classifyChannel(dp.payment_method),
        ket: `Terima Cicilan Piutang (${dp.contact_name || dp.party_name || '-'})`,
        masuk: amt,
        keluar: 0
      });
    });

    cashTransfers.forEach(ct => {
      const amt = parseInt(ct.amount, 10) || 0;
      if (amt <= 0) return;
      const fromCh = classifyChannel(ct.from_account);
      const toCh = classifyChannel(ct.to_account);
      kasEntries.push({
        rawDate: toLocalYmd(ct.date || ct.created_at) || todayStr,
        tgl: formatDate(ct.date || ct.created_at),
        bukti: ct.transfer_no || ct.id || '-',
        channel: fromCh,
        ket: `Setor / Transfer Keluar ke ${ct.to_account || '-'}`,
        masuk: 0,
        keluar: amt
      });
      kasEntries.push({
        rawDate: toLocalYmd(ct.date || ct.created_at) || todayStr,
        tgl: formatDate(ct.date || ct.created_at),
        bukti: ct.transfer_no || ct.id || '-',
        channel: toCh,
        ket: `Terima Setoran dari ${ct.from_account || '-'}`,
        masuk: amt,
        keluar: 0
      });
    });

    if (repKey === 'kas-ringkasan') {
      const totals = {
        TUNAI: { in: 0, out: 0 },
        BCA: { in: 0, out: 0 },
        QRIS: { in: 0, out: 0 }
      };
      kasEntries.forEach(e => {
        if (!totals[e.channel]) return;
        totals[e.channel].in += e.masuk;
        totals[e.channel].out += e.keluar;
      });
      const rows = kasEntries.length === 0 ? [] : [
        { cells: ['1', 'Kas Laci Kasir Utama (Tunai Fisik)', formatRp(totals.TUNAI.in), formatRp(totals.TUNAI.out), formatRp(totals.TUNAI.in - totals.TUNAI.out)] },
        { cells: ['2', 'Rekening Bank BCA (Operasional Toko)', formatRp(totals.BCA.in), formatRp(totals.BCA.out), formatRp(totals.BCA.in - totals.BCA.out)] },
        { cells: ['3', 'QRIS & Dompet Digital Toko', formatRp(totals.QRIS.in), formatRp(totals.QRIS.out), formatRp(totals.QRIS.in - totals.QRIS.out)] }
      ];
      const totalIn = totals.TUNAI.in + totals.BCA.in + totals.QRIS.in;
      const totalOut = totals.TUNAI.out + totals.BCA.out + totals.QRIS.out;
      reportData = {
        title: "LAPORAN ARUS KAS & SALDO BANK",
        periode: filterPeriodeStr || allPeriodeStr,
        dept: "KAS UTAMA",
        columns: [
          { label: "No", align: "center", width: "8%" },
          { label: "Nama Akun Kas / Rekening Bank", align: "left", width: "42%" },
          { label: "Penerimaan Kas (Masuk)", align: "right", width: "18%" },
          { label: "Pengeluaran Kas (Keluar)", align: "right", width: "18%" },
          { label: "Saldo Akhir Tersedia", align: "right", width: "18%" }
        ],
        rows,
        grandTotalRow: [
          { value: "TOTAL KESELURUHAN DANA TOKO :", align: "right", span: 2 },
          { value: formatRp(totalIn), align: "right" },
          { value: formatRp(totalOut), align: "right" },
          { value: formatRp(totalIn - totalOut), align: "right" }
        ]
      };
    } else if (repKey === 'kas-transfer') {
      let sumAmt = 0;
      const rows = cashTransfers.map((ct, idx) => {
        const amt = parseInt(ct.amount, 10) || 0;
        sumAmt += amt;
        return {
          cells: [
            idx + 1,
            ct.transfer_no || ct.id || '-',
            formatDate(ct.date || ct.created_at),
            ct.from_account || '-',
            ct.to_account || '-',
            ct.notes || '-',
            formatRp(amt)
          ]
        };
      });
      reportData = {
        title: "LAPORAN MUTASI SETOR ANTAR KAS & BANK",
        periode: filterPeriodeStr || allPeriodeStr,
        dept: "KAS UTAMA",
        columns: [
          { label: "No", align: "center", width: "6%" },
          { label: "No. Bukti", align: "left", width: "16%" },
          { label: "Tanggal", align: "left", width: "12%" },
          { label: "Dari Akun", align: "left", width: "18%" },
          { label: "Ke Akun", align: "left", width: "18%" },
          { label: "Keterangan", align: "left", width: "16%" },
          { label: "Nominal", align: "right", width: "14%" }
        ],
        rows,
        grandTotalRow: [
          { value: "TOTAL MUTASI SETOR ANTAR KAS :", align: "right", span: 6 },
          { value: formatRp(sumAmt), align: "right" }
        ]
      };
    } else {
      const chMap = {
        'kas-tunai': { ch: 'TUNAI', title: 'BUKU KAS TUNAI (LACI KASIR UTAMA)' },
        'kas-bank-bca': { ch: 'BCA', title: 'BUKU MUTASI REKENING BANK BCA' },
        'kas-qris': { ch: 'QRIS', title: 'BUKU MUTASI QRIS & DOMPET DIGITAL' }
      };
      const cfg = chMap[repKey] || chMap['kas-tunai'];
      const filteredKas = kasEntries.filter(e => e.channel === cfg.ch);
      let sumIn = 0, sumOut = 0;
      const rows = filteredKas.map((e, idx) => {
        sumIn += e.masuk;
        sumOut += e.keluar;
        return {
          cells: [
            idx + 1,
            e.tgl,
            e.bukti,
            e.ket,
            e.masuk > 0 ? formatRp(e.masuk) : '0',
            e.keluar > 0 ? formatRp(e.keluar) : '0'
          ]
        };
      });
      reportData = {
        title: cfg.title,
        periode: filterPeriodeStr || allPeriodeStr,
        dept: cfg.ch,
        columns: [
          { label: "No", align: "center", width: "6%" },
          { label: "Tanggal", align: "left", width: "12%" },
          { label: "No. Bukti", align: "left", width: "18%" },
          { label: "Keterangan Transaksi", align: "left", width: "36%" },
          { label: "Masuk (+)", align: "right", width: "14%" },
          { label: "Keluar (-)", align: "right", width: "14%" }
        ],
        rows,
        grandTotalRow: [
          { value: `TOTAL ${cfg.ch} (SALDO BERSIH: Rp ${formatRp(sumIn - sumOut)}) :`, align: "right", span: 4 },
          { value: formatRp(sumIn), align: "right" },
          { value: formatRp(sumOut), align: "right" }
        ]
      };
    }
  }

  // Ringkasan rekonsiliasi Kotor - Retur Aktual = Bersih (mendukung retur sebagian)
  const salesReconcileKeys = ['jual-kasir', 'jual-harian', 'jual-bulanan', 'jual-tahunan', 'jual-pelanggan', 'jual-item'];
  const purchaseReconcileKeys = ['beli-harian', 'beli-bulanan', 'beli-tahunan', 'beli-item'];
  const sumReturnsByInv = (invNo, returnType, maxCap = 0) => {
    const key = String(invNo || '').trim();
    if (!key) return 0;
    const sum = rawReturns
      .filter(r => String(r.invoice_no || '').trim() === key && String(r.type || '').toUpperCase() === returnType)
      .reduce((acc, r) => acc + (parseInt(r.total_amount, 10) || 0), 0);
    return maxCap > 0 ? Math.min(sum, maxCap) : sum;
  };
  if (reportData && !reportData.summaryBox && salesReconcileKeys.includes(repKey)) {
    let grossSales = 0, returnedSales = 0, returnedCount = 0;
    let totalSubtotalBarang = 0, totalPotonganNota = 0, totalBiayaLain = 0;
    txList.forEach(t => {
      const amt = parseInt(t.grand_total ?? t.total_amount, 10) || 0;
      const sub = parseInt(t.subtotal, 10) || amt;
      const disc = parseInt(t.discount_amount, 10) || 0;
      const extraFee = Math.max(0, amt - Math.max(0, sub - disc));
      totalSubtotalBarang += sub;
      totalPotonganNota += disc;
      totalBiayaLain += extraFee;
      grossSales += amt;
      const st = String(t.status || '').toUpperCase();
      const retAmt = (st === 'RETURNED' || st === 'RETUR' || st === 'VOID' || st === 'CANCELLED')
        ? amt
        : sumReturnsByInv(t.invoice_no || t.id, 'RETUR_JUAL', amt);
      if (retAmt > 0) {
        returnedSales += retAmt;
        returnedCount += 1;
      }
    });
    if (txList.length > 0 || returnedCount > 0) {
      const netSales = Math.max(0, grossSales - returnedSales);
      const summaryRows = [];
      if (totalPotonganNota > 0 || totalBiayaLain > 0) {
        summaryRows.push({ label: `Subtotal Barang (${txList.length} Faktur)`, value: `Rp ${formatRp(totalSubtotalBarang)}` });
        if (totalPotonganNota > 0) summaryRows.push({ label: '(-) Total Potongan / Diskon', value: `- Rp ${formatRp(totalPotonganNota)}` });
        if (totalBiayaLain > 0) summaryRows.push({ label: '(+) Total Biaya Lain', value: `+ Rp ${formatRp(totalBiayaLain)}` });
      }
      summaryRows.push(
        { label: `Penjualan Kotor (${txList.length} Faktur)`, value: `Rp ${formatRp(grossSales)}` },
        { label: `(-) Retur Penjualan (${returnedCount} Faktur)`, value: `- Rp ${formatRp(returnedSales)}` },
        { label: '(=) Total Penjualan Bersih', value: `Rp ${formatRp(netSales)}` }
      );
      reportData.summaryBox = summaryRows;
    }
  } else if (reportData && !reportData.summaryBox && purchaseReconcileKeys.includes(repKey)) {
    let grossPur = 0, returnedPur = 0, returnedPurCount = 0;
    purList.forEach(p => {
      const amt = parseInt(p.grand_total ?? p.total_amount, 10) || 0;
      grossPur += amt;
      const st = String(p.status || '').toUpperCase();
      const retAmt = (st === 'RETURNED' || st === 'RETUR' || st === 'VOID' || st === 'CANCELLED')
        ? amt
        : sumReturnsByInv(p.invoice_no || p.id, 'RETUR_BELI', amt);
      if (retAmt > 0) {
        returnedPur += retAmt;
        returnedPurCount += 1;
      }
    });
    if (purList.length > 0 || returnedPurCount > 0) {
      const netPur = Math.max(0, grossPur - returnedPur);
      reportData.summaryBox = [
        { label: `Pembelian Kotor (${purList.length} Faktur)`, value: `Rp ${formatRp(grossPur)}` },
        { label: `(-) Retur Pembelian (${returnedPurCount} Faktur)`, value: `- Rp ${formatRp(returnedPur)}` },
        { label: '(=) Total Pembelian Bersih', value: `Rp ${formatRp(netPur)}` }
      ];
    }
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

  // Jangan menyuntikkan jam saat ini secara paksa; waktu tiap laporan harus berasal dari data transaksi asli.

  // Filter universal Search By (berdasarkan kolom terpilih atau semua kolom) pada seluruh baris laporan
  if (kw && reportData && Array.isArray(reportData.rows)) {
    const stripHtml = (v) => String(v ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const kwDigits = kw.replace(/[^\d]/g, '');
    const matchesKeyword = (rawVal) => {
      const text = stripHtml(rawVal).toLowerCase();
      if (!text) return false;
      if (text.includes(kw)) return true;
      if (kwDigits.length >= 2) {
        const textDigits = text.replace(/[.,]/g, '');
        if (textDigits.includes(kwDigits)) return true;
      }
      return false;
    };

    const colIdx = (searchCol !== 'all' && /^\d+$/.test(searchCol)) ? parseInt(searchCol, 10) : -1;
    const useSpecificCol = colIdx >= 0 && Array.isArray(reportData.columns) && colIdx < reportData.columns.length;
    const rowMatches = (r) => {
      if (!r || !Array.isArray(r.cells)) return false;
      if (useSpecificCol) return matchesKeyword(r.cells[colIdx]);
      return r.cells.some(matchesKeyword);
    };

    const hasGroupHeaders = reportData.rows.some(r => r && r.isGroupHeader);
    if (!hasGroupHeaders) {
      reportData.rows = reportData.rows.filter(r => r && !r.isSubTotal && rowMatches(r));
    } else {
      const filteredRows = [];
      let curHeader = null;
      let curItems = [];
      let curSubTotals = [];
      const flushGroup = () => {
        if (!curHeader && curItems.length === 0) return;
        const headerMatched = !useSpecificCol && curHeader && matchesKeyword(curHeader.content);
        if (headerMatched) {
          if (curHeader) filteredRows.push(curHeader);
          curItems.forEach(it => filteredRows.push(it));
          curSubTotals.forEach(st => filteredRows.push(st));
        } else {
          const matchedItems = curItems.filter(rowMatches);
          if (matchedItems.length > 0) {
            if (curHeader) filteredRows.push(curHeader);
            matchedItems.forEach(it => filteredRows.push(it));
            curSubTotals.forEach(st => filteredRows.push(st));
          }
        }
        curHeader = null;
        curItems = [];
        curSubTotals = [];
      };
      reportData.rows.forEach(r => {
        if (!r) return;
        if (r.isGroupHeader) {
          flushGroup();
          curHeader = r;
        } else if (r.isSubTotal) {
          curSubTotals.push(r);
        } else {
          curItems.push(r);
        }
      });
      flushGroup();
      reportData.rows = filteredRows;
    }
    const colLabel = useSpecificCol ? stripHtml(reportData.columns[colIdx]?.label || '') : 'Semua Kolom';
    reportData.searchSummary = `${colLabel}: "${filterOpts.keyword.trim()}"`;
  }

  // Deduplikasi Tanggal & Jam dilakukan SETELAH filter Search By agar baris pertama yang lolos filter tetap tampil tanggalnya
  if (reportData && Array.isArray(reportData.rows)) {
    let _prevDedupGroup = '';
    reportData.rows.forEach(r => {
      if (r && r._dedupDateGroup && Array.isArray(r.cells) && r.cells.length > 1) {
        if (r._dedupDateGroup === _prevDedupGroup) {
          r.cells[1] = '';
        } else {
          _prevDedupGroup = r._dedupDateGroup;
        }
      }
    });
  }

  // Selalu sematkan HTML hasil render standar iPOS 5
  reportData.html = ReportExporter.buildIposHtmlDocument(reportData);

  return reportData;
}
