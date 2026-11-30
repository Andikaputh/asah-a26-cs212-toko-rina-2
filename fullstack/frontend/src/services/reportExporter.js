/**
 * reportExporter.js
 * Modul Ekspor & Pencetakan Laporan Resmi Berstandar F-POS26.
 * Mendukung Cetak / Simpan PDF (A4 via Print Preview), Ekspor Excel (.xls), dan Ekspor CSV (.csv).
 * Format Header, Tabel Border Ganda, Rekapitulasi, dan Footer identik dengan output F-POS26.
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
   * Menghasilkan struktur HTML dokumen formal F-POS26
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

    // Baris Total / Grand Total Bawah (Double Border ala F-POS26)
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
        
        <!-- HEADER FORMAL F-POS26 -->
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

        <!-- FOOTER F-POS26 RESMI -->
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
          : (localStorage.getItem('pos_paired_ip') ? `http://${localStorage.getItem('pos_paired_ip')}:${localStorage.getItem('pos_paired_port') || '5001'}` : 'http://127.0.0.1:5001');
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

    const cols = reportData.columns || [];
    const rows = reportData.rows || [];
    if (rows.length === 0) {
      lines.push(center('(Tidak ada data)'));
    } else {
      rows.forEach((row) => {
        if (row.isGroupHeader) {
          lines.push(String(row.content || '').slice(0, w));
          return;
        }
        const cells = row.cells || [];
        if (cells.length <= 2) {
          lines.push(lr(cells[0] || '', cells[1] || ''));
        } else {
          const headParts = cells.slice(0, Math.min(3, cells.length - 1)).map(c => String(c ?? '')).filter(Boolean).join(' | ');
          const tailVal = String(cells[cells.length - 1] ?? '');
          lines.push(headParts.slice(0, w));
          const midParts = cells.slice(3, cells.length - 1).map((c, idx) => {
            const lbl = cols[idx + 3]?.label || '';
            return lbl ? `${lbl}: ${c}` : String(c);
          }).join(' | ');
          if (midParts) lines.push(`  ${midParts}`.slice(0, w));
          lines.push(lr('  Total/Nilai:', tailVal));
        }
      });
    }

    if (Array.isArray(reportData.grandTotalRow) && reportData.grandTotalRow.length > 0) {
      lines.push(sep);
      const gtLast = reportData.grandTotalRow[reportData.grandTotalRow.length - 1];
      const gtLabel = reportData.grandTotalRow[0]?.value || 'TOTAL :';
      lines.push(lr(gtLabel, gtLast?.value || ''));
    }
    if (Array.isArray(reportData.summaryBox) && reportData.summaryBox.length > 0) {
      lines.push(sep);
      reportData.summaryBox.forEach(s => lines.push(lr(`${s.label}:`, s.value)));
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

    const PAPER_PRESETS = {
      '58': { pageCss: '58mm auto', marginCss: '2mm', maxW: '54mm', fontPx: '10px', padCss: '2px', label: 'Thermal 58mm', thermal: true, charWidth: 32 },
      '76': { pageCss: '76mm auto', marginCss: '3mm', maxW: '70mm', fontPx: '10.5px', padCss: '2px 3px', label: 'Thermal/DotMatrix 76mm', thermal: true, charWidth: 42 },
      '80': { pageCss: '80mm auto', marginCss: '3mm', maxW: '74mm', fontPx: '11px', padCss: '3px 4px', label: 'Thermal 80mm', thermal: true, charWidth: 48 },
      '110': { pageCss: '110mm auto', marginCss: '4mm', maxW: '102mm', fontPx: '11px', padCss: '3px 5px', label: 'Thermal 110mm', thermal: true, charWidth: 64 },
      'A5': { pageCss: 'A5 portrait', marginCss: '6mm', maxW: '136mm', fontPx: '9.5px', padCss: '3px 4px', label: 'A5', thermal: false },
      'A4': { pageCss: 'A4 portrait', marginCss: '10mm', maxW: '100%', fontPx: '11px', padCss: '4px 6px', label: 'A4 (PDF)', thermal: false },
      'F4': { pageCss: '215mm 330mm', marginCss: '10mm', maxW: '100%', fontPx: '11px', padCss: '4px 6px', label: 'F4 / Folio', thermal: false },
      'Letter': { pageCss: 'letter portrait', marginCss: '10mm', maxW: '100%', fontPx: '11px', padCss: '4px 6px', label: 'Letter', thermal: false },
      'Legal': { pageCss: 'legal portrait', marginCss: '10mm', maxW: '100%', fontPx: '11px', padCss: '4px 6px', label: 'Legal', thermal: false }
    };
    const preset = PAPER_PRESETS[paperCode] || PAPER_PRESETS['A4'];

    const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const thermalText = preset.thermal ? this.buildThermalReportText(reportData, preset.charWidth) : '';
    const htmlContent = preset.thermal
      ? `<div style="width:${preset.maxW};margin:0 auto;background:#fff;color:#000;padding:4px 2px;"><pre style="margin:0;font-family:'Courier New',monospace;font-size:${preset.fontPx};line-height:1.35;white-space:pre-wrap;word-break:break-word;color:#000;">${esc(thermalText)}</pre></div>`
      : this.buildIposHtmlDocument(reportData);

    const inlineCss = `
      body { background: #fff !important; color: #000 !important; font-family: Arial, Helvetica, sans-serif; margin: 0 auto; padding: 8px; max-width: ${preset.maxW}; }
      #ipos-report-print-sheet { max-width: ${preset.maxW} !important; padding: 4px !important; margin: 0 auto !important; box-shadow: none !important; border: none !important; }
      table { border-collapse: collapse; width: 100%; table-layout: auto; }
      th, td { color: #000 !important; padding: ${preset.padCss}; font-size: ${preset.fontPx}; word-break: break-word; }
      .text-right { text-align: right; } .text-center { text-align: center; } .text-left { text-align: left; }
      .font-bold, .font-black { font-weight: bold; }
      .border-b { border-bottom: 1px solid #d1d5db; } .border-black { border-color: #000 !important; }
      .border-t-2 { border-top: 2px solid #000 !important; } .border-b-2 { border-bottom: 2px solid #000 !important; }
      .flex { display: flex; } .justify-between { justify-content: space-between; } .items-center { align-items: center; }
      @page { size: ${preset.pageCss}; margin: ${preset.marginCss}; }
    `;

    // Tampilkan modal pratinjau cetak agar tetap bisa dilihat/cetak di Android WebView
    let modal = document.getElementById('ipos-print-preview-modal');
    if (modal) modal.remove();
    modal = document.createElement('div');
    modal.id = 'ipos-print-preview-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.88);display:flex;flex-direction:column;padding:12px;';
    const actionBtnLabel = forceA4 ? '📄 Cetak / Simpan PDF' : '🖨️ Cetak';
    modal.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:#0f172a;border:1px solid #334155;border-radius:10px 10px 0 0;color:#fff;flex-wrap:wrap;gap:8px;">
        <div style="display:flex;align-items:center;gap:8px;">
          <strong style="font-size:13px;">🖨️ Pratinjau ${forceA4 ? 'PDF' : 'Cetak'}: ${reportData.title || 'Laporan'}</strong>
          <span style="background:#1e293b;border:1px solid #38bdf8;color:#38bdf8;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:bold;">Ukuran: ${preset.label}</span>
        </div>
        <div style="display:flex;gap:8px;">
          <button type="button" id="btn-ipos-do-print" style="background:#0284c7;color:#fff;border:none;padding:6px 14px;border-radius:8px;font-weight:bold;font-size:12px;cursor:pointer;">${actionBtnLabel}</button>
          <button type="button" id="btn-ipos-close-print" style="background:#334155;color:#fff;border:none;padding:6px 12px;border-radius:8px;font-weight:bold;font-size:12px;cursor:pointer;">✕ Tutup</button>
        </div>
      </div>
      <div id="ipos-print-sheet-area" style="flex:1;overflow:auto;background:#fff;color:#000;padding:16px;border-radius:0 0 10px 10px;">
        <style>${inlineCss}</style>
        ${htmlContent}
      </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('btn-ipos-close-print').onclick = () => modal.remove();
    document.getElementById('btn-ipos-do-print').onclick = () => {
      const fullHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${inlineCss}</style></head><body>${htmlContent}</body></html>`;
      if (!forceA4 && preset.thermal && window.AndroidPrint && typeof window.AndroidPrint.printEscPosReceiptWithMode === 'function') {
        const connMode = storeProf?.printerConn || 'auto';
        const btAddr = storeProf?.btPrinterAddr || '';
        const autoCut = storeProf?.autoCut !== false;
        window.AndroidPrint.printEscPosReceiptWithMode(thermalText, autoCut, fullHtml, reportData.title || 'Laporan_F-POS26', connMode, btAddr);
        return;
      }
      if (window.AndroidPrint && typeof window.AndroidPrint.printHtml === 'function') {
        window.AndroidPrint.printHtml(fullHtml, reportData.title || 'Laporan_F-POS26');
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
      doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${reportData.title}</title><style>${inlineCss}</style></head><body>${htmlContent}</body></html>`);
      doc.close();
      setTimeout(() => {
        printIframe.contentWindow.focus();
        printIframe.contentWindow.print();
      }, 200);
    };
  },

  /**
   * Ekspor data laporan ke Microsoft Excel (.xls / XML Spreadsheet)
   */
  exportToExcel(reportData, filename) {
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

    this.saveOrDownloadFile(excelHtml, outName, 'application/vnd.ms-excel;charset=utf-8;');
  },

  /**
   * Ekspor data laporan ke format CSV standar dengan UTF-8 BOM
   */
  exportToCsv(reportData, filename) {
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

    this.saveOrDownloadFile(csvContent, outName, 'text/csv;charset=utf-8;');
  }
};
