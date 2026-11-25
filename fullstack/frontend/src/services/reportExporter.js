/**
 * reportExporter.js
 * Modul Ekspor & Pencetakan Laporan Resmi Berstandar iPOS 5.
 * Mendukung Cetak / Simpan PDF (A4 via Print Preview), Ekspor Excel (.xls), dan Ekspor CSV (.csv).
 * Format Header, Tabel Border Ganda, Rekapitulasi, dan Footer identik dengan output iPOS 5 Standard.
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
   * Menghasilkan struktur HTML dokumen formal iPOS 5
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
          trHtml += `
            <tr class="font-bold text-black border-t border-gray-400">
              <td colspan="${r.span || columns.length - 1}" class="py-1 px-1.5 text-right text-[11px]">${r.label || 'Sub Total :'}</td>
              <td class="py-1 px-1.5 text-right text-[11px]">${r.value}</td>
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

    // Baris Total / Grand Total Bawah (Double Border ala iPOS 5)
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
        
        <!-- HEADER FORMAL iPOS 5 -->
        <div class="border-b border-gray-300 pb-2 mb-2">
          <div class="flex justify-between items-start">
            <div class="space-y-0.5">
              <div class="font-serif italic font-black text-2xl tracking-tighter text-black leading-none">Logo</div>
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

        <!-- FOOTER iPOS 5 RESMI -->
        <div class="flex justify-between items-center text-[10px] text-gray-600 mt-6 pt-2 border-t border-gray-300">
          <div>${printTime}</div>
          <div class="font-bold tracking-wider">${operator}</div>
          <div>1/1</div>
        </div>

      </div>
    `;
  },

  /**
   * Buka Print Dialog Browser (@media print / Save as PDF)
   */
  printReport(reportData) {
    const htmlContent = this.buildIposHtmlDocument(reportData);

    // Buat iframe tersembunyi untuk mencetak tanpa mengganggu tampilan UI aplikasi
    let printIframe = document.getElementById('ipos-print-frame');
    if (!printIframe) {
      printIframe = document.createElement('iframe');
      printIframe.id = 'ipos-print-frame';
      printIframe.style.position = 'fixed';
      printIframe.style.right = '0';
      printIframe.style.bottom = '0';
      printIframe.style.width = '0';
      printIframe.style.height = '0';
      printIframe.style.border = '0';
      document.body.appendChild(printIframe);
    }

    const doc = printIframe.contentWindow.document;
    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${reportData.title} - ${this.getStoreHeaderInfo().nama} POS (iPOS 5)</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <style>
          @page {
            size: A4 portrait;
            margin: 10mm 10mm 10mm 10mm;
          }
          body {
            background-color: white !important;
            color: black !important;
            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            margin: 0;
            padding: 0;
          }
          table {
            border-collapse: collapse;
            width: 100%;
          }
          th, td {
            color: black !important;
          }
          @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
        </style>
      </head>
      <body>
        ${htmlContent}
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.focus();
              window.print();
            }, 300);
          };
        </script>
      </body>
      </html>
    `);
    doc.close();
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
          excelHtml += `<tr><td colspan="${r.span || reportData.columns.length - 1}" align="right" style="font-weight:bold;">${r.label}</td><td align="right" class="num" style="font-weight:bold;">${r.value}</td></tr>`;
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

    const blob = new Blob([excelHtml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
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
          csvContent += `"${r.label}";"${r.value}"\n`;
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

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = outName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
};
