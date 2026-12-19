/**
 * reportExporter.js
 * Modul Ekspor & Pencetakan Laporan Resmi Berstandar F.OS 26.
 * Mendukung Cetak / Simpan PDF (A4 via Print Preview), Ekspor Excel (.xls), dan Ekspor CSV (.csv).
 * Format Header, Tabel Border Ganda, Rekapitulasi, dan Footer identik dengan output F.OS 26.
 */

export const ReportExporter = {
  /**
   * Ambil profil toko aktif dari appState / localStorage agar header laporan selalu sinkron
   */
  getStoreHeaderInfo() {
    let prof = (typeof window !== 'undefined' && window.appState && window.appState.storeProfile)
      ? window.appState.storeProfile
      : null;
    if (!prof) {
      try {
        const raw = localStorage.getItem('pos_profil_toko');
        if (raw) prof = JSON.parse(raw);
      } catch (_) {}
    }
    const rawAlamat = (prof && prof.alamat) ? String(prof.alamat).trim() : '';
    const cleanAlamat = (rawAlamat && rawAlamat !== 'Alamat Toko Belum Diatur') ? rawAlamat : '';
    return {
      nama: (prof && prof.nama) ? String(prof.nama).trim() : 'TOKO RINA 2',
      alamat: cleanAlamat,
      kota: (prof && prof.kota && prof.kota !== '-') ? String(prof.kota).trim() : '',
      telp: (prof && prof.telp && prof.telp !== '-') ? String(prof.telp).trim() : '',
      logoDataUrl: (prof && prof.logoDataUrl) ? String(prof.logoDataUrl) : '',
      showLogoLaporan: prof ? (prof.showLogoLaporan !== false) : true,
    };
  },

  /**
   * Format mata uang ke gaya iPOS (titik ribuan, tanpa desimal jika bulat)
   */
  formatRupiah(num) {
    const val = parseInt(num) || 0;
    return val.toLocaleString('id-ID');
  },

  /**
   * Tanggal & Waktu sekarang format DD/MM/YYYY HH:mm
   */
  getNowDateTimeStr() {
    const now = new Date();
    const d = String(now.getDate()).padStart(2, '0');
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const y = now.getFullYear();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return `${d}/${m}/${y} ${hh}:${mm}`;
  },

  /**
   * Menghasilkan struktur HTML dokumen formal F.OS 26
   */
  buildIposHtmlDocument({ title, subtitle, periode, dept = 'UTM', columns, rows, summaryBox, grandTotalRow, operator = 'KASIR' }) {
    const printTime = this.getNowDateTimeStr();
    const store = this.getStoreHeaderInfo();
    const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    // Baris Header Kolom
    let thHtml = '';
    columns.forEach(col => {
      const align = col.align === 'right' ? 'text-right' : (col.align === 'center' ? 'text-center' : 'text-left');
      const width = col.width ? `style="width: ${col.width}"` : '';
      thHtml += `<th class="py-1 px-1.5 font-bold text-black border-b border-black text-[11px] ${align}" ${width}>${col.label}</th>`;
    });

    // Baris-baris Data
    let trHtml = '';
    if (!rows || rows.length === 0) {
      trHtml = `
        <tr>
          <td colspan="${columns.length}" class="py-8 text-center text-gray-500 italic text-[11px]">
            -- Tidak ada data transaksi yang tercatat untuk periode ini (Database Kosong) --
          </td>
        </tr>
      `;
    } else {
      rows.forEach((r, idx) => {
        // Cek jika baris adalah grup header atau subtotal
        if (r.isGroupHeader) {
          trHtml += `
            <tr class="font-bold text-black bg-gray-50">
              <td colspan="${columns.length}" class="pt-2 pb-0.5 px-1.5 text-[11px]">
                ${r.content}
              </td>
            </tr>
          `;
          return;
        }
        if (r.isSubTotal) {
          const valCells = Array.isArray(r.values)
            ? r.values.map(v => `<td class="py-1 px-1.5 text-right text-[11px] font-mono">${v}</td>`).join('')
            : `<td class="py-1 px-1.5 text-right text-[11px]">${r.value}</td>`;
          trHtml += `
            <tr class="font-bold text-black border-t border-gray-400">
              <td colspan="${r.span || columns.length - 1}" class="py-1 px-1.5 text-right text-[11px]">${r.label || 'Sub Total :'}</td>
              ${valCells}
            </tr>
          `;
          return;
        }

        trHtml += `<tr class="border-b border-gray-200">`;
        r.cells.forEach((cell, cIdx) => {
          const colDef = columns[cIdx] || {};
          const align = colDef.align === 'right' ? 'text-right' : (colDef.align === 'center' ? 'text-center' : 'text-left');
          trHtml += `<td class="py-1 px-1.5 text-[10.5px] text-black ${align}">${cell}</td>`;
        });
        trHtml += `</tr>`;
      });
    }

    // Baris Total / Grand Total Bawah (Double Border ala F.OS 26)
    let totalHtml = '';
    if (grandTotalRow) {
      totalHtml = `
        <tr class="font-black text-black border-t-2 border-b-2 border-black">
          ${grandTotalRow.map(c => `
            <td class="py-1.5 px-1.5 text-[11px] ${c.align === 'right' ? 'text-right' : (c.align === 'center' ? 'text-center' : 'text-left')}" colspan="${c.span || 1}">
              ${c.value}
            </td>
          `).join('')}
        </tr>
      `;
    }

    // Kotak Rekapitulasi Summary Box jika ada (seperti PEMBELIAN REKAP)
    let summaryBoxHtml = '';
    if (summaryBox && summaryBox.length > 0) {
      summaryBoxHtml = `
        <div class="mt-3 flex justify-end">
          <div class="w-72 border-t-2 border-b-2 border-black py-2 px-1 text-[11px] space-y-1">
            <div class="font-bold mb-1">TOTAL KESELURUHAN :</div>
            ${summaryBox.map(s => `
              <div class="flex justify-between items-center text-[10.5px]">
                <span class="text-gray-700">${s.label} :</span>
                <span class="font-bold text-black font-mono">${s.value}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    return `
      <div id="ipos-report-print-sheet" class="bg-white text-black font-sans p-6 max-w-5xl mx-auto shadow-md border border-gray-200 print:border-none print:shadow-none print:p-0 print:m-0 text-xs">
        
        <!-- HEADER FORMAL F.OS 26 -->
        <div class="border-b border-gray-300 pb-2 mb-2">
          <div class="flex justify-between items-start">
            <div class="space-y-0.5">
              ${(store.logoDataUrl && store.showLogoLaporan)
                ? `<div style="margin-bottom:4px;"><img src="${store.logoDataUrl}" alt="Logo Toko" style="max-height:56px;max-width:180px;object-fit:contain;filter:grayscale(100%);" /></div>`
                : ''}
              <h2 class="text-sm font-black tracking-wide uppercase text-black pt-1">${title}</h2>
              <h1 class="text-xs font-black uppercase text-black">${esc(store.nama)}</h1>
              ${(store.alamat || store.kota) ? `<p class="text-[10px] text-gray-700">${[esc(store.alamat), esc(store.kota)].filter(Boolean).join(', ')}</p>` : ''}
              ${store.telp ? `<p class="text-[10px] text-gray-700">${esc(store.telp)}</p>` : ''}
              <p class="text-[10px] text-gray-400">-</p>
            </div>
            <div class="text-right space-y-1 pt-1">
              <div class="text-[11px] font-bold text-black uppercase">${periode ? `PERIODE : ${periode}` : ''}</div>
              <div class="text-[10px] text-gray-400">-</div>
              <div class="text-[11px] font-bold text-black">${dept}</div>
            </div>
          </div>
        </div>

        <!-- TABEL DATA LAPORAN (BORDER ATAS GANDA / DOUBLE LINE) -->
        <table class="w-full border-collapse text-left border-t-2 border-black mt-2">
          <thead>
            <tr class="border-b border-black">
              ${thHtml}
            </tr>
          </thead>
          <tbody>
            ${trHtml}
            ${totalHtml}
          </tbody>
        </table>

        <!-- SUMMARY BOX JIKA ADA -->
        ${summaryBoxHtml}

        <!-- FOOTER F.OS 26 RESMI -->
        <div class="flex justify-between items-center text-[10px] text-gray-600 mt-6 pt-2 border-t border-gray-300">
          <div>${printTime}</div>
          <div class="font-bold tracking-wider">${operator}</div>
          <div>1/1</div>
        </div>

      </div>
    `;
  },

  /**
   * Simpan file ekspor (Android APK simpan ke folder Download via PosLocalServer, Browser pakai Blob download)
   */
  async saveOrDownloadFile(content, outName, mimeType) {
    if (typeof window !== 'undefined' && window.AndroidPrint && typeof window.AndroidPrint.saveFileWithPicker === 'function') {
      try {
        const b64 = btoa(unescape(encodeURIComponent(String(content || ''))));
        window.AndroidPrint.saveFileWithPicker(outName, mimeType || 'application/octet-stream', b64);
        return;
      } catch (e) {
        console.warn('[ReportExporter] Native picker fallback:', e);
      }
    }

    const isNative = !!(typeof window !== 'undefined' && window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
    if (isNative) {
      try {
        const base = (typeof window.getApiBase === 'function')
          ? window.getApiBase()
          : (localStorage.getItem('pos_paired_ip') ? `http://${localStorage.getItem('pos_paired_ip')}:${localStorage.getItem('pos_paired_port') || '5002'}` : 'http://127.0.0.1:5002');
        const res = await fetch(`${base}/api/reports/export-save`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: outName, content })
        });
        const data = await res.json();
        if (data && data.success) {
          alert(`✅ File laporan berhasil disimpan!\n\nNama: ${data.filename}\nLokasi: ${data.path}`);
          return;
        }
      } catch (e) {
        console.warn('[ReportExporter] Native save fallback:', e);
      }
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = outName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  /**
   * Format laporan menjadi teks ESC/POS ringkas untuk printer thermal USB/Bluetooth
   */
  buildThermalReportText(reportData, lineWidth = 48) {
    const w = Math.max(32, lineWidth || 48);
    const sep = '-'.repeat(w);
    const dSep = '='.repeat(w);
    const store = this.getStoreHeaderInfo();
    const lines = [];
    const center = (s) => {
      const txt = String(s || '').trim().slice(0, w);
      const pad = Math.max(0, Math.floor((w - txt.length) / 2));
      return ' '.repeat(pad) + txt;
    };
    const lr = (left, right) => {
      const l = String(left || '').trim();
      const r = String(right || '').trim();
      if (l.length + r.length + 1 <= w) {
        return l + ' '.repeat(w - l.length - r.length) + r;
      }
      return `${l}\n${' '.repeat(Math.max(0, w - r.length))}${r}`;
    };

    lines.push(center((store.nama || 'TOKO').toUpperCase()));
    if (store.alamat) lines.push(center(store.alamat));
    lines.push(dSep);
    lines.push(center((reportData.title || 'LAPORAN').toUpperCase()));
    if (reportData.periode) lines.push(center(`Periode: ${reportData.periode}`));
    lines.push(sep);

    const wrapLine = (text, prefix = '') => {
      const s = String(text || '').trim();
      if (!s) return [];
      const maxLen = Math.max(8, w - prefix.length);
      const out = [];
      let rem = s;
      while (rem.length > maxLen) {
        let cut = rem.lastIndexOf(' ', maxLen);
        if (cut <= 0) cut = maxLen;
        out.push(prefix + rem.slice(0, cut).trim());
        rem = rem.slice(cut).trim();
      }
      if (rem) out.push(prefix + rem);
      return out;
    };
    const stripHtml = (v) => String(v ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const cols = reportData.columns || [];
    const rows = reportData.rows || [];
    if (rows.length === 0) {
      lines.push(center('(Tidak ada data)'));
    } else {
      rows.forEach((row) => {
        if (row.isGroupHeader) {
          wrapLine(stripHtml(row.content)).forEach(l => lines.push(l));
          return;
        }
        if (row.isSubTotal) {
          const subLbl = stripHtml(row.label || 'Sub Total :');
          const subVal = Array.isArray(row.values)
            ? row.values.map(v => stripHtml(v)).filter(Boolean).join(' | ')
            : stripHtml(row.value || '');
          lines.push(lr(subLbl, subVal));
          return;
        }
        const cells = (row.cells || []).map(stripHtml);
        if (cells.length <= 2) {
          lines.push(lr(cells[0] || '', cells[1] || ''));
        } else {
          // Baris judul item/transaksi (kolom 1-2 atau 1-3 yang non-nominal)
          const headEnd = Math.min(3, cells.length - 1);
          const headParts = cells.slice(0, headEnd).filter(Boolean).join(' | ');
          if (headParts) wrapLine(headParts).forEach(l => lines.push(l));
          // Tampilkan SEMUA kolom sisanya dengan label masing-masing agar tidak ada yang hilang
          for (let ci = headEnd; ci < cells.length; ci++) {
            const val = cells[ci];
            if (!val || val === '-' || val === '0' || val === 'Rp 0') continue;
            const lbl = stripHtml(cols[ci]?.label || `Kolom ${ci + 1}`);
            lines.push(lr(`  ${lbl}:`, val));
          }
        }
      });
    }

    if (Array.isArray(reportData.grandTotalRow) && reportData.grandTotalRow.length > 0) {
      lines.push(sep);
      const gtHeading = stripHtml(reportData.grandTotalRow[0]?.value || 'TOTAL KESELURUHAN');
      lines.push(gtHeading.toUpperCase());
      let colCursor = 0;
      reportData.grandTotalRow.forEach((cell, idx) => {
        const span = Math.max(1, parseInt(cell.span, 10) || 1);
        const val = stripHtml(cell.value || '');
        if (idx > 0 && val && val !== '-') {
          const lbl = stripHtml(cols[colCursor]?.label || `Total ${idx}`);
          lines.push(lr(`  ${lbl}:`, val));
        }
        colCursor += span;
      });
    }
    if (Array.isArray(reportData.summaryBox) && reportData.summaryBox.length > 0) {
      lines.push(sep);
      reportData.summaryBox.forEach(s => lines.push(lr(`${stripHtml(s.label)}:`, stripHtml(s.value))));
    }
    lines.push(dSep);
    lines.push(center(new Date().toLocaleString('id-ID')));
    return lines.join('\n') + '\n';
  },

  /**
   * Buka Print Dialog / Pratinjau Cetak Resmi (forceA4 = true untuk PDF A4, false mengikuti Profil Toko)
   */
  printReport(reportData, forceA4 = false) {
    let paperCode = 'A4';
    let storeProf = {};
    try {
      storeProf = (typeof window !== 'undefined' && window.appState && window.appState.storeProfile)
        ? window.appState.storeProfile
        : JSON.parse(localStorage.getItem('pos_profil_toko') || '{}');
      if (!forceA4 && storeProf && storeProf.printerWidth) {
        paperCode = String(storeProf.printerWidth).trim();
      }
    } catch (_) {}

    const colCount = Array.isArray(reportData?.columns) ? reportData.columns.length : 0;
    const isWideReport = colCount >= 8;
    const orient = isWideReport ? 'landscape' : 'portrait';
    const dynFontPx = colCount >= 10 ? '8.5px' : (colCount >= 8 ? '9px' : '10px');
    const dynPadCss = colCount >= 10 ? '3px 3px' : (colCount >= 8 ? '3px 4px' : '4px 5px');
    const dynMarginCss = isWideReport ? '6mm' : '8mm';

    const PAPER_PRESETS = {
      '58': { pageCss: `A4 ${orient}`, marginCss: dynMarginCss, maxW: '100%', fontPx: dynFontPx, padCss: dynPadCss, label: `A4 ${isWideReport ? 'Landscape' : 'Portrait'} / Thermal 58mm`, thermal: true, charWidth: 32 },
      '76': { pageCss: `A4 ${orient}`, marginCss: dynMarginCss, maxW: '100%', fontPx: dynFontPx, padCss: dynPadCss, label: `A4 ${isWideReport ? 'Landscape' : 'Portrait'} / Thermal 76mm`, thermal: true, charWidth: 42 },
      '80': { pageCss: `A4 ${orient}`, marginCss: dynMarginCss, maxW: '100%', fontPx: dynFontPx, padCss: dynPadCss, label: `A4 ${isWideReport ? 'Landscape' : 'Portrait'} / Thermal 80mm`, thermal: true, charWidth: 48 },
      '110': { pageCss: `A4 ${orient}`, marginCss: dynMarginCss, maxW: '100%', fontPx: dynFontPx, padCss: dynPadCss, label: `A4 ${isWideReport ? 'Landscape' : 'Portrait'} / Thermal 110mm`, thermal: true, charWidth: 64 },
      'A5': { pageCss: `A5 ${orient}`, marginCss: '5mm', maxW: '100%', fontPx: colCount >= 8 ? '7.5px' : '9px', padCss: '2.5px 3px', label: `A5 ${isWideReport ? 'Landscape' : 'Portrait'}`, thermal: false },
      'A4': { pageCss: `A4 ${orient}`, marginCss: dynMarginCss, maxW: '100%', fontPx: dynFontPx, padCss: dynPadCss, label: `A4 ${isWideReport ? 'Landscape' : 'Portrait'} (PDF)`, thermal: false },
      'F4': { pageCss: isWideReport ? '330mm 215mm' : '215mm 330mm', marginCss: dynMarginCss, maxW: '100%', fontPx: dynFontPx, padCss: dynPadCss, label: `F4 ${isWideReport ? 'Landscape' : 'Portrait'}`, thermal: false },
      'Letter': { pageCss: `letter ${orient}`, marginCss: dynMarginCss, maxW: '100%', fontPx: dynFontPx, padCss: dynPadCss, label: `Letter ${isWideReport ? 'Landscape' : 'Portrait'}`, thermal: false },
      'Legal': { pageCss: `legal ${orient}`, marginCss: dynMarginCss, maxW: '100%', fontPx: dynFontPx, padCss: dynPadCss, label: `Legal ${isWideReport ? 'Landscape' : 'Portrait'}`, thermal: false }
    };
    const preset = PAPER_PRESETS[paperCode] || PAPER_PRESETS['A4'];

    // Selalu render HTML dokumen formal yang 100% identik dengan Preview Laporan di layar
    const thermalText = preset.thermal ? this.buildThermalReportText(reportData, preset.charWidth) : '';
    const htmlContent = this.buildIposHtmlDocument(reportData);

    // CSS lengkap & ter-scope (untuk cetak standalone maupun preview modal tanpa merusak <body> utama!)
    const sharedReportCss = (scope) => `
      ${scope} { background: #fff; color: #000; font-family: Arial, Helvetica, sans-serif; font-size: 11px; line-height: 1.35; }
      ${scope} * { box-sizing: border-box; }
      ${scope} #ipos-report-print-sheet { background: #fff !important; color: #000 !important; width: 100% !important; max-width: ${preset.maxW} !important; padding: 8px !important; margin: 0 auto !important; box-shadow: none !important; border: none !important; }
      ${scope} h1, ${scope} h2, ${scope} p { margin: 0; }
      ${scope} table { border-collapse: collapse; width: 100% !important; max-width: 100% !important; table-layout: auto; }
      ${scope} thead { display: table-header-group; }
      ${scope} tr { page-break-inside: avoid; break-inside: avoid; }
      ${scope} th, ${scope} td { color: #000; padding: ${preset.padCss} !important; font-size: ${preset.fontPx} !important; overflow-wrap: anywhere; word-break: break-word; vertical-align: top; }
      ${scope} th { white-space: normal; }
      ${scope} .text-right { text-align: right; }
      ${scope} .text-center { text-align: center; }
      ${scope} .text-left { text-align: left; }
      ${scope} .font-bold { font-weight: 700; }
      ${scope} .font-black { font-weight: 900; }
      ${scope} .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
      ${scope} .italic { font-style: italic; }
      ${scope} .uppercase { text-transform: uppercase; }
      ${scope} .tracking-wide { letter-spacing: 0.025em; }
      ${scope} .tracking-wider { letter-spacing: 0.05em; }
      ${scope} .text-sm { font-size: 14px; }
      ${scope} .text-xs { font-size: 12px; }
      ${scope} .text-black { color: #000 !important; }
      ${scope} .text-gray-700 { color: #374151; }
      ${scope} .text-gray-600 { color: #4b5563; }
      ${scope} .text-gray-500 { color: #6b7280; }
      ${scope} .text-gray-400 { color: #9ca3af; }
      ${scope} .text-red-600, ${scope} .text-rose-600 { color: #dc2626 !important; }
      ${scope} .text-emerald-700, ${scope} .text-emerald-600 { color: #047857 !important; }
      ${scope} .text-amber-700, ${scope} .text-amber-600 { color: #b45309 !important; }
      ${scope} .bg-gray-50 { background-color: #f9fafb; }
      ${scope} .bg-white { background-color: #ffffff; }
      ${scope} .border-b { border-bottom: 1px solid #d1d5db; }
      ${scope} .border-t { border-top: 1px solid #d1d5db; }
      ${scope} .border-gray-200 { border-color: #e5e7eb; }
      ${scope} .border-gray-300 { border-color: #d1d5db; }
      ${scope} .border-gray-400 { border-color: #9ca3af; }
      ${scope} .border-black { border-color: #000 !important; }
      ${scope} .border-t-2 { border-top: 2px solid #000 !important; }
      ${scope} .border-b-2 { border-bottom: 2px solid #000 !important; }
      ${scope} .flex { display: flex; }
      ${scope} .justify-between { justify-content: space-between; }
      ${scope} .justify-end { justify-content: flex-end; }
      ${scope} .items-start { align-items: flex-start; }
      ${scope} .items-center { align-items: center; }
      ${scope} .w-full { width: 100%; }
      ${scope} .w-72 { width: 288px; }
      ${scope} .mt-2 { margin-top: 8px; }
      ${scope} .mt-3 { margin-top: 12px; }
      ${scope} .mt-6 { margin-top: 24px; }
      ${scope} .mb-1 { margin-bottom: 4px; }
      ${scope} .mb-2 { margin-bottom: 8px; }
      ${scope} .pt-1 { padding-top: 4px; }
      ${scope} .pt-2 { padding-top: 8px; }
      ${scope} .pb-2 { padding-bottom: 8px; }
      ${scope} .py-1 { padding-top: 4px; padding-bottom: 4px; }
      ${scope} .py-1\\.5 { padding-top: 6px; padding-bottom: 6px; }
      ${scope} .py-2 { padding-top: 8px; padding-bottom: 8px; }
      ${scope} .py-8 { padding-top: 32px; padding-bottom: 32px; }
      ${scope} .px-1 { padding-left: 4px; padding-right: 4px; }
      ${scope} .px-1\\.5 { padding-left: 6px; padding-right: 6px; }
      ${scope} .space-y-0\\.5 > * + * { margin-top: 2px; }
      ${scope} .space-y-1 > * + * { margin-top: 4px; }
    `;
    const previewCss = `
      ${sharedReportCss('#ipos-print-sheet-area')}
      #ipos-print-sheet-area mark.ipos-find-mark { background: #fef08a !important; color: #000 !important; padding: 0 1px; border-radius: 2px; }
      #ipos-print-sheet-area mark.ipos-find-mark.is-current { background: #fb923c !important; color: #000 !important; outline: 2px solid #ea580c; font-weight: 700; }
    `;
    const standalonePrintCss = `
      html, body { margin: 0; padding: 8px; background: #fff !important; color: #000 !important; }
      ${sharedReportCss('body')}
      @page { size: ${preset.pageCss}; margin: ${preset.marginCss}; }
    `;

    // Tampilkan modal pratinjau cetak (100% identik dengan Preview Laporan di layar)
    let modal = document.getElementById('ipos-print-preview-modal');
    if (modal) {
      if (typeof modal._findCleanup === 'function') modal._findCleanup();
      modal.remove();
    }
    modal = document.createElement('div');
    modal.id = 'ipos-print-preview-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.88);display:flex;flex-direction:column;padding:12px;';
    const actionBtnLabel = forceA4 ? '📄 Simpan PDF / Cetak A4' : '🖨️ Cetak / Simpan PDF';
    const thermalBtnHtml = (!forceA4 && preset.thermal && window.AndroidPrint && typeof window.AndroidPrint.printEscPosReceiptWithMode === 'function')
      ? `<button type="button" id="btn-ipos-do-thermal" style="background:#059669;color:#fff;border:none;padding:6px 12px;border-radius:8px;font-weight:bold;font-size:12px;cursor:pointer;">🧾 Cetak Thermal (${paperCode}mm)</button>`
      : '';
    modal.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:#0f172a;border:1px solid #334155;border-radius:10px 10px 0 0;color:#fff;flex-wrap:wrap;gap:8px;">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:13px;">🖨️ Pratinjau ${forceA4 ? 'PDF' : 'Cetak'}: ${reportData.title || 'Laporan'}</strong>
          <span style="background:#1e293b;border:1px solid #38bdf8;color:#38bdf8;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:bold;">Ukuran: ${preset.label}</span>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          ${this.buildFindToolbarHtml()}
          ${thermalBtnHtml}
          <button type="button" id="btn-ipos-do-print" style="background:#0284c7;color:#fff;border:none;padding:6px 14px;border-radius:8px;font-weight:bold;font-size:12px;cursor:pointer;">${actionBtnLabel}</button>
          <button type="button" id="btn-ipos-close-print" style="background:#334155;color:#fff;border:none;padding:6px 12px;border-radius:8px;font-weight:bold;font-size:12px;cursor:pointer;">✕ Tutup</button>
        </div>
      </div>
      <div id="ipos-print-sheet-area" style="flex:1;overflow:auto;background:#fff;color:#000;padding:16px;border-radius:0 0 10px 10px;">
        <style>${previewCss}</style>
        ${htmlContent}
      </div>
    `;
    document.body.appendChild(modal);

    const findCtrl = this.attachDocumentFindToolbar(modal, document.getElementById('ipos-print-sheet-area'));
    const closeModal = () => {
      if (findCtrl && typeof findCtrl.cleanup === 'function') findCtrl.cleanup();
      modal.remove();
    };
    modal._findCleanup = findCtrl ? findCtrl.cleanup : null;

    document.getElementById('btn-ipos-close-print').onclick = closeModal;
    const thermalBtn = document.getElementById('btn-ipos-do-thermal');
    if (thermalBtn) {
      thermalBtn.onclick = () => {
        const fullHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${standalonePrintCss}</style></head><body>${htmlContent}</body></html>`;
        const connMode = storeProf?.printerConn || 'auto';
        const btAddr = storeProf?.printerBtAddress || storeProf?.btPrinterAddr || '';
        const autoCut = storeProf?.autoCutter !== false;
        window.AndroidPrint.printEscPosReceiptWithMode(thermalText, autoCut, fullHtml, reportData.title || 'Laporan_F.OS 26', connMode, btAddr);
      };
    }
    document.getElementById('btn-ipos-do-print').onclick = () => {
      const fullHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${reportData.title || 'Laporan'}</title><style>${standalonePrintCss}</style></head><body>${htmlContent}</body></html>`;
      if (window.AndroidPrint && typeof window.AndroidPrint.printHtml === 'function') {
        window.AndroidPrint.printHtml(fullHtml, reportData.title || 'Laporan_F.OS 26');
        return;
      }
      const isNative = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
      if (isNative) {
        window.print();
        return;
      }
      let printIframe = document.getElementById('ipos-print-frame');
      if (!printIframe) {
        printIframe = document.createElement('iframe');
        printIframe.id = 'ipos-print-frame';
        printIframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
        document.body.appendChild(printIframe);
      }
      const doc = printIframe.contentWindow.document;
      doc.open();
      doc.write(fullHtml);
      doc.close();
      setTimeout(() => {
        printIframe.contentWindow.focus();
        printIframe.contentWindow.print();
      }, 120);
    };
  },

  /**
   * Markup bar pencarian kata di dokumen (Ctrl+F / Find-in-Document)
   */
  buildFindToolbarHtml() {
    return `
      <div id="ipos-find-bar" style="display:flex;align-items:center;gap:4px;background:#1e293b;border:1px solid #475569;border-radius:8px;padding:3px 6px;">
        <svg width="14" height="14" fill="none" stroke="#94a3b8" stroke-width="2" viewBox="0 0 24 24" style="flex-shrink:0;"><path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
        <input type="text" id="ipos-find-input" placeholder="Cari kata di dokumen (Ctrl+F)..." autocomplete="off" style="background:transparent;border:none;outline:none;color:#f8fafc;font-size:12px;width:185px;padding:2px 4px;" />
        <span id="ipos-find-count" style="font-family:ui-monospace,monospace;font-size:11px;color:#94a3b8;min-width:42px;text-align:center;">0/0</span>
        <button type="button" id="btn-ipos-find-prev" title="Hasil Sebelumnya (Shift+Enter)" style="background:#334155;color:#e2e8f0;border:none;border-radius:5px;padding:2px 6px;font-size:11px;cursor:pointer;">▲</button>
        <button type="button" id="btn-ipos-find-next" title="Hasil Berikutnya (Enter)" style="background:#334155;color:#e2e8f0;border:none;border-radius:5px;padding:2px 6px;font-size:11px;cursor:pointer;">▼</button>
        <button type="button" id="btn-ipos-find-clear" title="Bersihkan Pencarian" style="background:transparent;color:#94a3b8;border:none;border-radius:5px;padding:2px 5px;font-size:12px;cursor:pointer;">✕</button>
      </div>
    `;
  },

  /**
   * Pasang logika Find-in-Document (Ctrl+F) pada area dokumen modal pratinjau
   */
  attachDocumentFindToolbar(modal, sheetArea) {
    const searchInput = modal.querySelector('#ipos-find-input');
    const countEl = modal.querySelector('#ipos-find-count');
    const prevBtn = modal.querySelector('#btn-ipos-find-prev');
    const nextBtn = modal.querySelector('#btn-ipos-find-next');
    const clearBtn = modal.querySelector('#btn-ipos-find-clear');
    if (!sheetArea || !searchInput || !countEl) return null;

    let marks = [];
    let currentIdx = -1;

    const clearHighlights = () => {
      const existing = sheetArea.querySelectorAll('mark.ipos-find-mark');
      existing.forEach((mark) => {
        const parent = mark.parentNode;
        if (!parent) return;
        parent.replaceChild(document.createTextNode(mark.textContent || ''), mark);
      });
      sheetArea.normalize();
      marks = [];
      currentIdx = -1;
    };

    const jumpTo = (idx) => {
      if (marks.length === 0) {
        currentIdx = -1;
        countEl.textContent = '0/0';
        countEl.style.color = (searchInput.value || '').trim() ? '#f87171' : '#94a3b8';
        return;
      }
      marks.forEach(m => m.classList.remove('is-current'));
      currentIdx = ((idx % marks.length) + marks.length) % marks.length;
      const active = marks[currentIdx];
      active.classList.add('is-current');
      countEl.textContent = `${currentIdx + 1}/${marks.length}`;
      countEl.style.color = '#38bdf8';
      try {
        active.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      } catch (_) {
        active.scrollIntoView();
      }
    };

    const runSearch = (rawQuery) => {
      clearHighlights();
      const query = String(rawQuery || '').trim();
      if (!query) {
        countEl.textContent = '0/0';
        countEl.style.color = '#94a3b8';
        return;
      }
      const lowerQ = query.toLowerCase();
      const qLen = query.length;
      const walker = document.createTreeWalker(sheetArea, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const p = node.parentElement;
          if (!p) return NodeFilter.FILTER_REJECT;
          const tag = p.tagName;
          if (tag === 'STYLE' || tag === 'SCRIPT' || tag === 'NOSCRIPT') return NodeFilter.FILTER_REJECT;
          if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });

      const textNodes = [];
      let n;
      while ((n = walker.nextNode())) textNodes.push(n);

      textNodes.forEach((node) => {
        const text = node.nodeValue;
        const lower = text.toLowerCase();
        if (!lower.includes(lowerQ)) return;
        const frag = document.createDocumentFragment();
        let pos = 0;
        let hit;
        while ((hit = lower.indexOf(lowerQ, pos)) !== -1) {
          if (hit > pos) frag.appendChild(document.createTextNode(text.slice(pos, hit)));
          const mark = document.createElement('mark');
          mark.className = 'ipos-find-mark';
          mark.textContent = text.slice(hit, hit + qLen);
          frag.appendChild(mark);
          marks.push(mark);
          pos = hit + qLen;
        }
        if (pos < text.length) frag.appendChild(document.createTextNode(text.slice(pos)));
        if (node.parentNode) node.parentNode.replaceChild(frag, node);
      });

      jumpTo(0);
    };

    searchInput.oninput = () => runSearch(searchInput.value);
    if (prevBtn) prevBtn.onclick = () => jumpTo(currentIdx - 1);
    if (nextBtn) nextBtn.onclick = () => jumpTo(currentIdx + 1);
    if (clearBtn) {
      clearBtn.onclick = () => {
        searchInput.value = '';
        runSearch('');
        searchInput.focus();
      };
    }

    const onKeyDown = (e) => {
      if (!document.body.contains(modal)) return;
      if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 'f') {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
        return;
      }
      if (e.target === searchInput && e.key === 'Enter') {
        e.preventDefault();
        jumpTo(e.shiftKey ? currentIdx - 1 : currentIdx + 1);
        return;
      }
      if (e.key === 'Escape') {
        if ((searchInput.value || '').trim() !== '') {
          e.preventDefault();
          searchInput.value = '';
          runSearch('');
        } else {
          const closeBtn = modal.querySelector('#btn-ipos-close-print');
          if (closeBtn) closeBtn.click();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return {
      rerun: () => runSearch(searchInput.value),
      cleanup: () => window.removeEventListener('keydown', onKeyDown)
    };
  },

  /**
   * Modal pratinjau terpadu untuk Ekspor Excel / CSV dengan fitur Cari Kata (Ctrl+F)
   */
  openExportPreviewModal({ title, badgeLabel, actionLabel, actionBg, bodyHtml, extraToolbarHtml = '', onDownload, onAfterMount }) {
    let modal = document.getElementById('ipos-print-preview-modal');
    if (modal) {
      if (typeof modal._findCleanup === 'function') modal._findCleanup();
      modal.remove();
    }
    modal = document.createElement('div');
    modal.id = 'ipos-print-preview-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.88);display:flex;flex-direction:column;padding:12px;';

    const previewCss = `
      #ipos-print-sheet-area { font-family: Arial, Helvetica, sans-serif; font-size: 11px; color: #000; }
      #ipos-print-sheet-area table { border-collapse: collapse; width: 100%; }
      #ipos-print-sheet-area th { background: #f3f4f6; color: #111827; font-weight: 700; border-top: 2px solid #000; border-bottom: 1px solid #000; padding: 6px 8px; font-size: 11px; }
      #ipos-print-sheet-area td { border-bottom: 1px solid #e5e7eb; padding: 5px 8px; font-size: 11px; color: #111827; }
      #ipos-print-sheet-area mark.ipos-find-mark { background: #fef08a !important; color: #000 !important; padding: 0 1px; border-radius: 2px; }
      #ipos-print-sheet-area mark.ipos-find-mark.is-current { background: #fb923c !important; color: #000 !important; outline: 2px solid #ea580c; font-weight: 700; }
    `;

    modal.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:#0f172a;border:1px solid #334155;border-radius:10px 10px 0 0;color:#fff;flex-wrap:wrap;gap:8px;">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:13px;">${title}</strong>
          <span style="background:#1e293b;border:1px solid #38bdf8;color:#38bdf8;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:bold;">${badgeLabel}</span>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          ${this.buildFindToolbarHtml()}
          ${extraToolbarHtml}
          <button type="button" id="btn-ipos-do-export" style="background:${actionBg};color:#fff;border:none;padding:6px 14px;border-radius:8px;font-weight:bold;font-size:12px;cursor:pointer;">${actionLabel}</button>
          <button type="button" id="btn-ipos-close-print" style="background:#334155;color:#fff;border:none;padding:6px 12px;border-radius:8px;font-weight:bold;font-size:12px;cursor:pointer;">✕ Tutup</button>
        </div>
      </div>
      <div id="ipos-print-sheet-area" style="flex:1;overflow:auto;background:#fff;color:#000;padding:16px;border-radius:0 0 10px 10px;">
        <style>${previewCss}</style>
        <div id="ipos-export-preview-body">${bodyHtml}</div>
      </div>
    `;
    document.body.appendChild(modal);

    const sheetArea = document.getElementById('ipos-print-sheet-area');
    const findCtrl = this.attachDocumentFindToolbar(modal, sheetArea);
    const closeModal = () => {
      if (findCtrl && typeof findCtrl.cleanup === 'function') findCtrl.cleanup();
      modal.remove();
    };
    modal._findCleanup = findCtrl ? findCtrl.cleanup : null;

    document.getElementById('btn-ipos-close-print').onclick = closeModal;
    document.getElementById('btn-ipos-do-export').onclick = () => {
      if (typeof onDownload === 'function') onDownload();
    };
    if (typeof onAfterMount === 'function') {
      onAfterMount(modal, document.getElementById('ipos-export-preview-body'), findCtrl);
    }
  },

  /**
   * Ekspor data laporan ke Microsoft Excel (.xls / XML Spreadsheet)
   */
  exportToExcel(reportData, filename, skipPreview = false) {
    const safeTitle = (reportData.title || 'Laporan').replace(/[^a-zA-Z0-9_\-]/g, '_');
    const outName = filename || `${safeTitle}_${new Date().toISOString().slice(0, 10)}.xls`;

    // Bangun tabel HTML murni untuk Excel
    let excelHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <!--[if gte mso 9]>
        <xml>
          <x:ExcelWorkbook>
            <x:ExcelWorksheets>
              <x:ExcelWorksheet>
                <x:Name>${safeTitle.slice(0, 31)}</x:Name>
                <x:WorksheetOptions>
                  <x:DisplayGridlines/>
                </x:WorksheetOptions>
              </x:ExcelWorksheet>
            </x:ExcelWorksheets>
          </x:ExcelWorkbook>
        </xml>
        <![endif]-->
        <meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
        <style>
          .num { mso-number-format:"\\#\\,\\#\\#0"; }
          .str { mso-number-format:"\\@"; }
          th { background-color: #f2f2f2; font-weight: bold; border-top: 2px solid black; border-bottom: 1px solid black; }
          .total { font-weight: bold; border-top: 1px solid black; border-bottom: 2px solid black; }
        </style>
      </head>
      <body>
        <table>
          <tr><td colspan="${reportData.columns.length}" style="font-size:16pt;font-weight:bold;">${reportData.title}</td></tr>
          <tr><td colspan="${reportData.columns.length}" style="font-size:11pt;font-weight:bold;">${this.getStoreHeaderInfo().nama}</td></tr>
          <tr><td colspan="${reportData.columns.length}" style="font-size:9pt;">${this.getStoreHeaderInfo().alamat} | Telp: ${this.getStoreHeaderInfo().telp}</td></tr>
          <tr><td colspan="${reportData.columns.length}" style="font-size:9pt;font-weight:bold;">${reportData.periode ? 'PERIODE: ' + reportData.periode : ''}</td></tr>
          <tr><td colspan="${reportData.columns.length}"></td></tr>
          <tr>
            ${reportData.columns.map(c => `<th align="${c.align || 'left'}">${c.label}</th>`).join('')}
          </tr>
    `;

    // Data rows
    if (reportData.rows && reportData.rows.length > 0) {
      reportData.rows.forEach(r => {
        if (r.isGroupHeader) {
          excelHtml += `<tr><td colspan="${reportData.columns.length}" style="font-weight:bold;background:#e9ecef;">${r.content}</td></tr>`;
          return;
        }
        if (r.isSubTotal) {
          const subCells = Array.isArray(r.values)
            ? r.values.map(v => `<td align="right" class="num" style="font-weight:bold;">${String(v).replace(/<[^>]*>/g, '')}</td>`).join('')
            : `<td align="right" class="num" style="font-weight:bold;">${r.value}</td>`;
          excelHtml += `<tr><td colspan="${r.span || reportData.columns.length - 1}" align="right" style="font-weight:bold;">${r.label}</td>${subCells}</tr>`;
          return;
        }
        excelHtml += `<tr>`;
        r.cells.forEach((val, i) => {
          const colDef = reportData.columns[i] || {};
          const isNum = colDef.align === 'right';
          const cleanVal = typeof val === 'string' ? val.replace(/<[^>]*>/g, '') : val;
          excelHtml += `<td align="${colDef.align || 'left'}" class="${isNum ? 'num' : 'str'}">${cleanVal}</td>`;
        });
        excelHtml += `</tr>`;
      });
    } else {
      excelHtml += `<tr><td colspan="${reportData.columns.length}" align="center">-- Tidak ada data (Database Kosong) --</td></tr>`;
    }

    // Grand total
    if (reportData.grandTotalRow) {
      excelHtml += `<tr>`;
      reportData.grandTotalRow.forEach(c => {
        excelHtml += `<td colspan="${c.span || 1}" align="${c.align || 'left'}" class="total num">${c.value}</td>`;
      });
      excelHtml += `</tr>`;
    }

    excelHtml += `
        </table>
      </body>
      </html>
    `;

    if (skipPreview) {
      this.saveOrDownloadFile(excelHtml, outName, 'application/vnd.ms-excel;charset=utf-8;');
      return;
    }

    const bodyMatch = excelHtml.match(/<body>([\s\S]*?)<\/body>/i);
    const previewBody = bodyMatch ? bodyMatch[1] : this.buildIposHtmlDocument(reportData);
    this.openExportPreviewModal({
      title: `📊 Pratinjau Excel: ${reportData.title || 'Laporan'}`,
      badgeLabel: outName,
      actionLabel: '📊 Simpan / Unduh Excel (.xls)',
      actionBg: '#059669',
      bodyHtml: previewBody,
      onDownload: () => this.saveOrDownloadFile(excelHtml, outName, 'application/vnd.ms-excel;charset=utf-8;')
    });
  },

  /**
   * Ekspor data laporan ke format CSV standar dengan UTF-8 BOM
   */
  exportToCsv(reportData, filename, skipPreview = false) {
    const safeTitle = (reportData.title || 'Laporan').replace(/[^a-zA-Z0-9_\-]/g, '_');
    const outName = filename || `${safeTitle}_${new Date().toISOString().slice(0, 10)}.csv`;

    let csvContent = '\uFEFF'; // UTF-8 BOM untuk Excel Indonesia
    // Header
    const store = this.getStoreHeaderInfo();
    csvContent += `"${reportData.title}"\n`;
    csvContent += `"${store.nama} - ${store.alamat}"\n`;
    if (reportData.periode) csvContent += `"PERIODE: ${reportData.periode}"\n`;
    csvContent += `\n`;

    // Kolom
    csvContent += reportData.columns.map(c => `"${c.label.replace(/"/g, '""')}"`).join(';') + '\n';

    // Rows
    if (reportData.rows && reportData.rows.length > 0) {
      reportData.rows.forEach(r => {
        if (r.isGroupHeader) {
          csvContent += `"[ ${r.content.replace(/<[^>]*>/g, '').replace(/"/g, '""')} ]"\n`;
          return;
        }
        if (r.isSubTotal) {
          const subCsv = Array.isArray(r.values)
            ? r.values.map(v => `"${String(v).replace(/<[^>]*>/g, '').replace(/"/g, '""')}"`).join(';')
            : `"${String(r.value || '').replace(/<[^>]*>/g, '').replace(/"/g, '""')}"`;
          csvContent += `"${r.label}";${subCsv}\n`;
          return;
        }
        const rowStr = r.cells.map(val => {
          const clean = typeof val === 'string' ? val.replace(/<[^>]*>/g, '').trim() : String(val);
          return `"${clean.replace(/"/g, '""')}"`;
        }).join(';');
        csvContent += rowStr + '\n';
      });
    }

    // Total
    if (reportData.grandTotalRow) {
      const totStr = reportData.grandTotalRow.map(c => `"${String(c.value).replace(/"/g, '""')}"`).join(';');
      csvContent += totStr + '\n';
    }

    if (skipPreview) {
      this.saveOrDownloadFile(csvContent, outName, 'text/csv;charset=utf-8;');
      return;
    }

    const escHtml = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const tableHtml = this.buildIposHtmlDocument(reportData);
    const rawCsvHtml = `<pre style="white-space:pre-wrap;word-break:break-word;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11px;line-height:1.45;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:12px;color:#0f172a;">${escHtml(csvContent.replace(/^\uFEFF/, ''))}</pre>`;
    let showRaw = false;

    this.openExportPreviewModal({
      title: `📑 Pratinjau CSV: ${reportData.title || 'Laporan'}`,
      badgeLabel: outName,
      actionLabel: '📑 Simpan / Unduh CSV (.csv)',
      actionBg: '#0284c7',
      bodyHtml: tableHtml,
      extraToolbarHtml: `<button type="button" id="btn-ipos-csv-toggle" style="background:#1e293b;color:#e2e8f0;border:1px solid #475569;padding:6px 10px;border-radius:8px;font-weight:bold;font-size:11px;cursor:pointer;">Tampilan: Tabel</button>`,
      onDownload: () => this.saveOrDownloadFile(csvContent, outName, 'text/csv;charset=utf-8;'),
      onAfterMount: (modalEl, bodyEl, findCtrl) => {
        const toggleBtn = modalEl.querySelector('#btn-ipos-csv-toggle');
        if (!toggleBtn || !bodyEl) return;
        toggleBtn.onclick = () => {
          showRaw = !showRaw;
          bodyEl.innerHTML = showRaw ? rawCsvHtml : tableHtml;
          toggleBtn.textContent = showRaw ? 'Tampilan: Teks CSV' : 'Tampilan: Tabel';
          if (findCtrl && typeof findCtrl.rerun === 'function') findCtrl.rerun();
        };
      }
    });
  }
};
