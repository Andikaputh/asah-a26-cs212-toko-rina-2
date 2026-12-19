/**
 * F.OS 26 — Multi-Language Print, Thermal Bitmap Fallback, Terbilang,
 * Arabic 6-Form Pluralization & Audited Business Terminology Service
 * 100% OFFLINE — Zero external APIs.
 * Covers Bagian B Points 13–19.
 */

// ---------------------------------------------------------------------------
// Point 18 & 19: Audited Business Terminology & Previously Hardcoded UI Strings
// ---------------------------------------------------------------------------
export const BUSINESS_TERMINOLOGY_GLOSSARY = {
  // Audited Accounting & Business Terms (Point 19)
  'Hutang Supplier': {
    en: 'Accounts Payable (Supplier)',
    jv: 'Utang Supplier',
    zh: '应付账款 (供应商)',
    ko: '매입채무 (공급업체)',
    th: 'เจ้าหนี้การค้า',
    ar: 'الذمم الدائنة (الموردون)',
    ja: '買掛金 (仕入先)',
  },
  'Piutang Pelanggan': {
    en: 'Accounts Receivable (Customer)',
    jv: 'Piutang Pelanggan',
    zh: '应收账款 (客户)',
    ko: '매출채권 (고객)',
    th: 'ลูกหนี้การค้า',
    ar: 'الذمم المدينة (العملاء)',
    ja: '売掛金 (顧客)',
  },
  'Bayar Hutang': {
    en: 'Pay Accounts Payable',
    jv: 'Bayar Utang',
    zh: '支付应付账款',
    ko: '외상매입금 지급',
    th: 'ชำระเจ้าหนี้',
    ar: 'سداد الذمم الدائنة',
    ja: '買掛金の支払',
  },
  'Terima Piutang': {
    en: 'Collect Accounts Receivable',
    jv: 'Nampa Piutang',
    zh: '收取应收账款',
    ko: '외상매출금 수금',
    th: 'รับชำระลูกหนี้',
    ar: 'تحصيل الذمم المدينة',
    ja: '売掛金の回収',
  },
  'Retur Penjualan': {
    en: 'Sales Return / Credit Note',
    jv: 'Retur Dodolan',
    zh: '销售退货',
    ko: '매출 반품',
    th: 'รับคืนสินค้า (ขาย)',
    ar: 'مرتجع المبيعات',
    ja: '売上返品',
  },
  'Retur Pembelian': {
    en: 'Purchase Return / Debit Note',
    jv: 'Retur Kulakan',
    zh: '采购退货',
    ko: '매입 반품',
    th: 'ส่งคืนสินค้า (ซื้อ)',
    ar: 'مرتجع المشتريات',
    ja: '仕入返品',
  },
  'Tempo / Kredit': {
    en: 'Credit Terms (Net Due)',
    jv: 'Kredit (Tempo)',
    zh: '赊账 / 账期',
    ko: '외상 거래 (기한부)',
    th: 'เครดิต (เงินเชื่อ)',
    ar: 'آجل (بالائتمان)',
    ja: '掛売 / 掛買',
  },
  'Hutang (Tempo)': {
    en: 'Accounts Payable (Credit)',
    jv: 'Utang Supplier (Tempo)',
    zh: '应付账款 (赊购)',
    ko: '외상매입금',
    th: 'เจ้าหนี้ (เงินเชื่อ)',
    ar: 'ذمم دائنة (آجل)',
    ja: '買掛金 (掛買)',
  },
  'Piutang (Tempo)': {
    en: 'Accounts Receivable (Credit)',
    jv: 'Utang Pelanggan (Tempo)',
    zh: '应收账款 (赊销)',
    ko: '외상매출금',
    th: 'ลูกหนี้ (เงินเชื่อ)',
    ar: 'ذمم مدينة (آجل)',
    ja: '売掛金 (掛売)',
  },
  'Harga Pokok Penjualan (HPP)': {
    en: 'Cost of Goods Sold (COGS)',
    jv: 'Modal Pokok (HPP)',
    zh: '销货成本 (COGS)',
    ko: '매출원가 (COGS)',
    th: 'ต้นทุนขาย (COGS)',
    ar: 'تكلفة البضاعة المباعة',
    ja: '売上原価 (COGS)',
  },
  'Stok Opname': {
    en: 'Physical Stocktaking / Audit',
    jv: 'Stok Opname',
    zh: '库存盘点',
    ko: '재고 실사',
    th: 'ตรวจนับสต็อก',
    ar: 'جرد المخزون',
    ja: '棚卸し',
  },
  'Laba Bersih': {
    en: 'Net Profit',
    jv: 'Bathi Resik',
    zh: '净利润',
    ko: '순이익',
    th: 'กำไรสุทธิ',
    ar: 'صافي الربح',
    ja: '純利益',
  },
  'Rugi Bersih': {
    en: 'Net Loss',
    jv: 'Rugi Resik',
    zh: '净亏损',
    ko: '순손실',
    th: 'ขาดทุนสุทธิ',
    ar: 'صافي الخسارة',
    ja: '純損失',
  },
  'Faktur Pembelian': {
    en: 'Purchase Invoice',
    jv: 'Faktur Kulakan',
    zh: '采购发票',
    ko: '매입 송장',
    th: 'ใบแจ้งหนี้ซื้อ',
    ar: 'فاتورة شراء',
    ja: '仕入請求書',
  },
  'Faktur Penjualan': {
    en: 'Sales Invoice',
    jv: 'Faktur Dodolan',
    zh: '销售发票',
    ko: '매출 송장',
    th: 'ใบแจ้งหนี้ขาย',
    ar: 'فاتورة مبيعات',
    ja: '売上請求書',
  },
  'Jatuh Tempo': {
    en: 'Due Date',
    jv: 'Jatuh Tempo',
    zh: '到期日',
    ko: '만기일',
    th: 'วันครบกำหนด',
    ar: 'تاريخ الاستحقاق',
    ja: '支払期日',
  },
  'Sisa Hutang': {
    en: 'Balance Payable',
    jv: 'Sisa Utang',
    zh: '应付余额',
    ko: '미지급 잔액',
    th: 'ยอดค้างชำระ (เจ้าหนี้)',
    ar: 'الرصيد المستحق للدفع',
    ja: '買掛残高',
  },
  'Sisa Piutang': {
    en: 'Balance Receivable',
    jv: 'Sisa Piutang',
    zh: '应收余额',
    ko: '미수 잔액',
    th: 'ยอดค้างรับ (ลูกหนี้)',
    ar: 'الرصيد المستحق للتحصيل',
    ja: '売掛残高',
  },
  LUNAS: {
    en: 'PAID',
    jv: 'LUNAS',
    zh: '已结清',
    ko: '완납',
    th: 'ชำระแล้ว',
    ar: 'مدفوع بالكامل',
    ja: '支払済',
  },
  Subtotal: {
    en: 'Subtotal',
    jv: 'Subtotal',
    zh: '小计',
    ko: '소계',
    th: 'ยอดรวมย่อย',
    ar: 'المجموع الفرعي',
    ja: '小計',
  },
  Potongan: {
    en: 'Discount',
    jv: 'Potongan',
    zh: '折扣',
    ko: '할인',
    th: 'ส่วนลด',
    ar: 'الخصم',
    ja: '割引',
  },
  'Biaya Lain': {
    en: 'Other Fees',
    jv: 'Biaya Liya',
    zh: '其他费用',
    ko: '기타 비용',
    th: 'ค่าใช้จ่ายอื่น',
    ar: 'رسوم أخرى',
    ja: 'その他費用',
  },
  Total: {
    en: 'Total',
    jv: 'Total',
    zh: '总计',
    ko: '합계',
    th: 'รวมทั้งสิ้น',
    ar: 'الإجمالي',
    ja: '合計',
  },
  Bayar: {
    en: 'Paid',
    jv: 'Bayar',
    zh: '实付',
    ko: '결제액',
    th: 'ชำระ',
    ar: 'المدفوع',
    ja: 'お預り',
  },
  Kembali: {
    en: 'Change',
    jv: 'Susuk',
    zh: '找零',
    ko: '거스름돈',
    th: 'เงินทอน',
    ar: 'الباقي',
    ja: 'お釣り',
  },
  Terbilang: {
    en: 'Amount in Words',
    jv: 'Terbilang',
    zh: '大写金额',
    ko: '금액 표기',
    th: 'จำนวนเงินตัวอักษร',
    ar: 'المبلغ كتابةً',
    ja: '金額 (漢数字)',
  },
  Catatan: {
    en: 'Notes',
    jv: 'Catetan',
    zh: '备注',
    ko: '비고',
    th: 'หมายเหตุ',
    ar: 'ملاحظات',
    ja: '備考',
  },
  Kasir: {
    en: 'Cashier',
    jv: 'Kasir',
    zh: '收银员',
    ko: '계산원',
    th: 'แคชเชียร์',
    ar: 'أمين الصندوق',
    ja: 'レジ担当',
  },
  'FAKTUR PEMBELIAN': {
    en: 'PURCHASE INVOICE',
    jv: 'FAKTUR KULAKAN',
    zh: '采购发票',
    ko: '매입 송장',
    th: 'ใบกำกับสินค้าซื้อ',
    ar: 'فاتورة مشتريات',
    ja: '仕入明細書',
  },
  // Previously Hardcoded UI Strings (Point 18)
  'Negara / Wilayah Toko': {
    en: 'Store Country / Region',
    jv: 'Negara / Wilayah Toko',
    zh: '商店国家/地区',
    ko: '매장 국가 / 지역',
    th: 'ประเทศ / ภูมิภาคของร้าน',
    ar: 'بلد / منطقة المتجر',
    ja: '店舗の国・地域',
  },
  'Format Tanggal': {
    en: 'Date Format',
    jv: 'Format Tanggal',
    zh: '日期格式',
    ko: '날짜 형식',
    th: 'รูปแบบวันที่',
    ar: 'تنسيق التاريخ',
    ja: '日付形式',
  },
  'Hari Pertama Minggu & Akhir Pekan': {
    en: 'First Day of Week & Weekend',
    jv: 'Dina Kapisan Minggu & Akhir Pekan',
    zh: '每周起始日与周末',
    ko: '주 시작일 및 주말',
    th: 'วันแรกของสัปดาห์และวันหยุด',
    ar: 'بداية الأسبوع وعطلة نهاية الأسبوع',
    ja: '週の開始日と週末',
  },
  'Aktifkan Pajak Struk': {
    en: 'Enable Receipt Tax',
    jv: 'Aktifke Pajak Struk',
    zh: '启用小票税费',
    ko: '영수증 세금 활성화',
    th: 'เปิดใช้ภาษีในใบเสร็จ',
    ar: 'تفعيل ضريبة الإيصال',
    ja: 'レシート税を有効にする',
  },
  'Nama Pajak (PPN/SST/GST/VAT)': {
    en: 'Tax Name (VAT/GST/SST)',
    jv: 'Jeneng Pajak (PPN/SST/GST/VAT)',
    zh: '税种名称',
    ko: '세금 명칭',
    th: 'ชื่อภาษี',
    ar: 'اسم الضريبة',
    ja: '税名称',
  },
  'Tarif Pajak (%)': {
    en: 'Tax Rate (%)',
    jv: 'Tarif Pajak (%)',
    zh: '税率 (%)',
    ko: '세율 (%)',
    th: 'อัตราภาษี (%)',
    ar: 'نسبة الضريبة (%)',
    ja: '税率 (%)',
  },
  'Mode Hitung Pajak': {
    en: 'Tax Calculation Mode',
    jv: 'Cara Ngitung Pajak',
    zh: '计税方式',
    ko: '세금 계산 방식',
    th: 'รูปแบบการคำนวณภาษี',
    ar: 'طريقة احتساب الضريبة',
    ja: '税計算方法',
  },
  'Pembulatan Uang Tunai': {
    en: 'Cash Rounding Rule',
    jv: 'Pembulatan Dhuwit Tunai',
    zh: '现金舍入规则',
    ko: '현금 반올림 규칙',
    th: 'การปัดเศษเงินสด',
    ar: 'تقريب الدفع النقدي',
    ja: '現金端数処理',
  },
  'Terapkan Wilayah & Profil Pajak': {
    en: 'Apply Region & Tax Profile',
    jv: 'Simpen Wilayah & Profil Pajak',
    zh: '应用地区与税务配置',
    ko: '지역 및 세금 프로필 적용',
    th: 'ใช้การตั้งค่าภูมิภาคและภาษี',
    ar: 'تطبيق إعدادات المنطقة والضريبة',
    ja: '地域と税設定を適用',
  },
  'Jam Operasional Toko & Zona Waktu (DST-Safe)': {
    en: 'Store Operating Hours & Timezone (DST-Safe)',
    jv: 'Jam Buka Toko & Zona Wektu (DST-Safe)',
    zh: '营业时间与时区 (支持夏令时)',
    ko: '매장 영업시간 및 시간대 (DST 지원)',
    th: 'เวลาทำการร้านและเขตเวลา (รองรับ DST)',
    ar: 'ساعات عمل المتجر والمنطقة الزمنية',
    ja: '営業時間とタイムゾーン (夏時間対応)',
  },
  'Zona Waktu Resmi Toko (IANA)': {
    en: 'Official Store Timezone (IANA)',
    jv: 'Zona Wektu Resmi Toko (IANA)',
    zh: '门店官方时区 (IANA)',
    ko: '매장 공식 시간대 (IANA)',
    th: 'เขตเวลาร้านค้า (IANA)',
    ar: 'المنطقة الزمنية للمتجر (IANA)',
    ja: '店舗タイムゾーン (IANA)',
  },
  'Jam Buka Toko': {
    en: 'Opening Time',
    jv: 'Jam Bukak Toko',
    zh: '营业开始时间',
    ko: '오픈 시간',
    th: 'เวลาเปิดร้าน',
    ar: 'وقت الفتح',
    ja: '開店時刻',
  },
  'Jam Tutup Toko': {
    en: 'Closing Time',
    jv: 'Jam Tutup Toko',
    zh: '营业结束时间',
    ko: '마감 시간',
    th: 'เวลาปิดร้าน',
    ar: 'وقت الإغلاق',
    ja: '閉店時刻',
  },
  'Hari Buka Rutin Toko:': {
    en: 'Regular Open Days:',
    jv: 'Dina Bukak Rutin Toko:',
    zh: '常规营业日:',
    ko: '정기 영업일:',
    th: 'วันเปิดทำการประจำ:',
    ar: 'أيام العمل المعتادة:',
    ja: '通常営業日:',
  },
  'Simpan Jam Operasional & Zona Waktu': {
    en: 'Save Operating Hours & Timezone',
    jv: 'Simpen Jam Buka & Zona Wektu',
    zh: '保存营业时间与时区',
    ko: '영업시간 및 시간대 저장',
    th: 'บันทึกเวลาทำการและเขตเวลา',
    ar: 'حفظ ساعات العمل والمنطقة الزمنية',
    ja: '営業時間とタイムゾーンを保存',
  },
};

// ---------------------------------------------------------------------------
// Point 13: Thermal Printer Non-Latin Script Detection & Bitmap Fallback
// ---------------------------------------------------------------------------
const NON_LATIN_REGEX = /[\u0600-\u06FF\u0E00-\u0E7F\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/;
const NON_LATIN_LANGS = new Set(['ar', 'zh', 'ko', 'th', 'ja']);

export function hasNonLatinCharacters(text) {
  return NON_LATIN_REGEX.test(String(text || ''));
}

export function shouldUseBitmapThermalFallback(text, lang = 'id') {
  return NON_LATIN_LANGS.has(lang) || hasNonLatinCharacters(text);
}

/**
 * Render receipt text onto an offscreen canvas (384px for 58mm, 576px for 80mm)
 * so cheap ASCII-only ESC/POS thermal printers can print Arabic/CJK/Korean/Thai/Japanese cleanly.
 */
export function renderReceiptTextToBitmapDataUrl(text, { paperWidthMm = 58, isRtl = false, fontSize = 20 } = {}) {
  const widthPx = Number(paperWidthMm) >= 80 ? 576 : 384;
  const lines = String(text || '').split(/\r?\n/);

  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return {
      fallbackMode: 'bitmap',
      widthPx,
      linesCount: lines.length,
      isRtl: Boolean(isRtl),
      dataUrl: null,
    };
  }

  const lineHeight = Math.round(fontSize * 1.45);
  const padX = 12;
  const padY = 12;
  const heightPx = Math.max(64, padY * 2 + lines.length * lineHeight);

  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { fallbackMode: 'bitmap', widthPx, linesCount: lines.length, isRtl: Boolean(isRtl), dataUrl: null };

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, widthPx, heightPx);

  ctx.fillStyle = '#000000';
  ctx.font = `bold ${fontSize}px "Noto Sans Arabic", "Noto Sans CJK SC", "Noto Sans Thai", "Malgun Gothic", "Meiryo", sans-serif`;
  ctx.textBaseline = 'top';
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = isRtl ? 'right' : 'left';

  const drawX = isRtl ? widthPx - padX : padX;
  lines.forEach((line, idx) => {
    ctx.fillText(line, drawX, padY + idx * lineHeight, widthPx - padX * 2);
  });

  return {
    fallbackMode: 'bitmap',
    widthPx,
    linesCount: lines.length,
    isRtl: Boolean(isRtl),
    dataUrl: canvas.toDataURL('image/png'),
  };
}

// ---------------------------------------------------------------------------
// Point 14: Localized & RTL-Reflowed Print / PDF HTML
// ---------------------------------------------------------------------------
const PRINT_REPLACE_KEYS = [
  'FAKTUR PEMBELIAN',
  'Sisa Hutang',
  'Sisa Piutang',
  'Biaya Lain',
  'Jatuh Tempo',
  'Subtotal',
  'Potongan',
  'Terbilang',
  'Kembali',
  'Catatan',
  'LUNAS',
  'Total',
  'Bayar',
  'Kasir',
];

export function localizePrintHtml(htmlString, lang = 'id', translateFn = null) {
  let out = String(htmlString || '');
  const isRtl = lang === 'ar';
  const dir = isRtl ? 'rtl' : 'ltr';

  if (/<html\b/i.test(out)) {
    out = out.replace(/<html([^>]*)>/i, (m, attrs) => {
      let cleaned = attrs.replace(/\sdir\s*=\s*["'][^"']*["']/gi, '').replace(/\slang\s*=\s*["'][^"']*["']/gi, '');
      return `<html${cleaned} dir="${dir}" lang="${lang}">`;
    });
  } else {
    out = `<div dir="${dir}" lang="${lang}">${out}</div>`;
  }

  if (isRtl) {
    const rtlCss = `<style>body,table,div,p{direction:rtl;text-align:right;} .row{flex-direction:row-reverse;}</style>`;
    if (/<\/head>/i.test(out)) {
      out = out.replace(/<\/head>/i, `${rtlCss}</head>`);
    } else {
      out = rtlCss + out;
    }
  }

  if (lang !== 'id') {
    PRINT_REPLACE_KEYS.forEach((key) => {
      const target =
        (BUSINESS_TERMINOLOGY_GLOSSARY[key] && BUSINESS_TERMINOLOGY_GLOSSARY[key][lang]) ||
        (typeof translateFn === 'function' ? translateFn(key, lang) : null);
      if (target && target !== key) {
        const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        out = out.replace(new RegExp(`(>\\s*|\\b)${escaped}(\\b|\\s*<|:)`, 'g'), `$1${target}$2`);
      }
    });
  }

  return out;
}

// ---------------------------------------------------------------------------
// Point 15: Multi-Language "Angka Terbilang" (All 8 Languages)
// ---------------------------------------------------------------------------
function toWordsId(n) {
  const units = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];
  if (n < 12) return units[n];
  if (n < 20) return `${units[n - 10]} Belas`;
  if (n < 100) return `${units[Math.floor(n / 10)]} Puluh ${toWordsId(n % 10)}`.trim();
  if (n < 200) return `Seratus ${toWordsId(n - 100)}`.trim();
  if (n < 1000) return `${units[Math.floor(n / 100)]} Ratus ${toWordsId(n % 100)}`.trim();
  if (n < 2000) return `Seribu ${toWordsId(n - 1000)}`.trim();
  if (n < 1000000) return `${toWordsId(Math.floor(n / 1000))} Ribu ${toWordsId(n % 1000)}`.trim();
  if (n < 1000000000) return `${toWordsId(Math.floor(n / 1000000))} Juta ${toWordsId(n % 1000000)}`.trim();
  return `${toWordsId(Math.floor(n / 1000000000))} Miliar ${toWordsId(n % 1000000000)}`.trim();
}

function toWordsJv(n) {
  const units = ['', 'Siji', 'Loro', 'Telu', 'Papat', 'Lima', 'Enem', 'Pitu', 'Wolu', 'Sanga', 'Sepuluh', 'Sewelas'];
  if (n < 12) return units[n];
  if (n < 20) return `${units[n - 10]} Welas`;
  if (n < 100) return `${units[Math.floor(n / 10)]} Puluh ${toWordsJv(n % 10)}`.trim();
  if (n < 200) return `Satus ${toWordsJv(n - 100)}`.trim();
  if (n < 1000) return `${units[Math.floor(n / 100)]} Atus ${toWordsJv(n % 100)}`.trim();
  if (n < 2000) return `Sewu ${toWordsJv(n - 1000)}`.trim();
  if (n < 1000000) return `${toWordsJv(Math.floor(n / 1000))} Ewu ${toWordsJv(n % 1000)}`.trim();
  if (n < 1000000000) return `${toWordsJv(Math.floor(n / 1000000))} Yuta ${toWordsJv(n % 1000000)}`.trim();
  return `${toWordsJv(Math.floor(n / 1000000000))} Miliar ${toWordsJv(n % 1000000000)}`.trim();
}

function toWordsEn(n) {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  if (n < 20) return ones[n];
  if (n < 100) return `${tens[Math.floor(n / 10)]} ${ones[n % 10]}`.trim();
  if (n < 1000) return `${ones[Math.floor(n / 100)]} Hundred ${toWordsEn(n % 100)}`.trim();
  if (n < 1000000) return `${toWordsEn(Math.floor(n / 1000))} Thousand ${toWordsEn(n % 1000)}`.trim();
  if (n < 1000000000) return `${toWordsEn(Math.floor(n / 1000000))} Million ${toWordsEn(n % 1000000)}`.trim();
  return `${toWordsEn(Math.floor(n / 1000000000))} Billion ${toWordsEn(n % 1000000000)}`.trim();
}

function toWordsCjk(n, digits, units, largeUnits) {
  if (n === 0) return digits[0];
  const convertSection = (sec) => {
    let str = '';
    const d = [Math.floor(sec / 1000), Math.floor((sec % 1000) / 100), Math.floor((sec % 100) / 10), sec % 10];
    let zeroFlag = false;
    for (let i = 0; i < 4; i++) {
      if (d[i] === 0) {
        if (str) zeroFlag = true;
      } else {
        if (zeroFlag) { str += digits[0]; zeroFlag = false; }
        if (!(i === 2 && d[i] === 1 && !str && units[i] !== '')) {
          str += digits[d[i]];
        }
        str += units[i];
      }
    }
    return str;
  };
  const yi = Math.floor(n / 100000000);
  const wan = Math.floor((n % 100000000) / 10000);
  const rest = n % 10000;
  let res = '';
  if (yi) res += convertSection(yi) + largeUnits[1];
  if (wan) res += convertSection(wan) + largeUnits[0];
  if (rest) {
    if ((yi || wan) && rest < 1000 && digits[0] === '零') res += digits[0];
    res += convertSection(rest);
  }
  return res;
}

function toWordsKo(n) {
  const digits = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
  const smallUnits = ['천', '백', '십', ''];
  const bigUnits = ['', '만', '억'];
  if (n === 0) return '영';
  const parts = [];
  let idx = 0;
  let cur = n;
  while (cur > 0) {
    const chunk = cur % 10000;
    if (chunk > 0) {
      let s = '';
      const arr = [Math.floor(chunk / 1000), Math.floor((chunk % 1000) / 100), Math.floor((chunk % 100) / 10), chunk % 10];
      for (let i = 0; i < 4; i++) {
        if (arr[i] > 0) {
          s += (arr[i] === 1 && i < 3 ? '' : digits[arr[i]]) + smallUnits[i];
        }
      }
      parts.unshift(s + bigUnits[idx]);
    }
    cur = Math.floor(cur / 10000);
    idx++;
  }
  return parts.join(' ').trim();
}

function toWordsTh(n) {
  const digits = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
  const pos = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน', 'ล้าน'];
  if (n === 0) return 'ศูนย์';
  if (n >= 1000000) {
    const m = Math.floor(n / 1000000);
    const r = n % 1000000;
    return `${toWordsTh(m)}ล้าน${r > 0 ? toWordsTh(r) : ''}`;
  }
  const s = String(n);
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const d = Number(s[i]);
    const p = s.length - 1 - i;
    if (d === 0) continue;
    if (p === 0 && d === 1 && s.length > 1) out += 'เอ็ด';
    else if (p === 1 && d === 2) out += 'ยี่';
    else if (p === 1 && d === 1) out += '';
    else out += digits[d];
    out += pos[p];
  }
  return out;
}

function toWordsAr(n) {
  const ones = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
  const teens = ['عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
  const tens = ['', 'عشرة', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  const hundreds = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
  if (n === 0) return 'صفر';
  if (n < 10) return ones[n];
  if (n < 20) return teens[n - 10];
  if (n < 100) {
    const u = n % 10;
    const t = Math.floor(n / 10);
    return u ? `${ones[u]} و${tens[t]}` : tens[t];
  }
  if (n < 1000) {
    const h = Math.floor(n / 100);
    const r = n % 100;
    return r ? `${hundreds[h]} و${toWordsAr(r)}` : hundreds[h];
  }
  if (n < 1000000) {
    const k = Math.floor(n / 1000);
    const r = n % 1000;
    const kWord = k === 1 ? 'ألف' : k === 2 ? 'ألفان' : k <= 10 ? `${toWordsAr(k)} آلاف` : `${toWordsAr(k)} ألف`;
    return r ? `${kWord} و${toWordsAr(r)}` : kWord;
  }
  const m = Math.floor(n / 1000000);
  const r = n % 1000000;
  const mWord = m === 1 ? 'مليون' : m === 2 ? 'مليونان' : `${toWordsAr(m)} مليون`;
  return r ? `${mWord} و${toWordsAr(r)}` : mWord;
}

const DEFAULT_CURRENCY_WORD = {
  id: 'Rupiah',
  en: 'Rupiah',
  jv: 'Rupiah',
  zh: '印尼盾',
  ko: '루피아',
  th: 'รูเปียห์',
  ar: 'روبية',
  ja: 'ルピア',
};

export function numberToWordsLocalized(amount, lang = 'id', currencyLabel = null) {
  const n = Math.max(0, Math.floor(Math.abs(Number(amount) || 0)));
  const code = DEFAULT_CURRENCY_WORD[lang] ? lang : 'id';
  const cur = currencyLabel || DEFAULT_CURRENCY_WORD[code];

  if (n === 0) {
    const zeros = { id: 'Nol', en: 'Zero', jv: 'Nol', zh: '零', ko: '영', th: 'ศูนย์', ar: 'صفر', ja: '零' };
    return `${zeros[code]} ${cur}`.trim();
  }

  let words = '';
  if (code === 'id') words = toWordsId(n);
  else if (code === 'jv') words = toWordsJv(n);
  else if (code === 'en') words = toWordsEn(n);
  else if (code === 'zh') words = toWordsCjk(n, ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'], ['千', '百', '十', ''], ['万', '亿']);
  else if (code === 'ja') words = toWordsCjk(n, ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'], ['千', '百', '十', ''], ['万', '億']);
  else if (code === 'ko') words = toWordsKo(n);
  else if (code === 'th') words = toWordsTh(n);
  else if (code === 'ar') words = toWordsAr(n);

  return `${words.replace(/\s+/g, ' ').trim()} ${cur}`.trim();
}

// ---------------------------------------------------------------------------
// Point 16: Arabic 6-Form Pluralization Rules + Multi-Lang Count Formatting
// ---------------------------------------------------------------------------
export function getArabicPluralCategory(n) {
  const num = Math.abs(Math.floor(Number(n) || 0));
  if (num === 0) return 'zero';
  if (num === 1) return 'one';
  if (num === 2) return 'two';
  const mod100 = num % 100;
  if (mod100 >= 3 && mod100 <= 10) return 'few';
  if (mod100 >= 11 && mod100 <= 99) return 'many';
  return 'other';
}

const ARABIC_PLURAL_TEMPLATES = {
  item_sold: {
    zero: 'لم يُبع أي صنف (0)',
    one: 'صنف واحد مُباع',
    two: 'صنفان مُباعان (2)',
    few: (n) => `${n} أصناف مُباعة`,
    many: (n) => `${n} صنفاً مُباعاً`,
    other: (n) => `${n} صنف مُباع`,
  },
  transaction: {
    zero: 'لا توجد معاملات (0)',
    one: 'معاملة واحدة',
    two: 'معاملتان (2)',
    few: (n) => `${n} معاملات`,
    many: (n) => `${n} معاملةً`,
    other: (n) => `${n} معاملة`,
  },
  open_day: {
    zero: '0 يوم عمل',
    one: 'يوم عمل واحد',
    two: 'يومان عمل (2)',
    few: (n) => `${n} أيام عمل`,
    many: (n) => `${n} يوماً عمل`,
    other: (n) => `${n} يوم عمل`,
  },
  item: {
    zero: '0 صنف',
    one: 'صنف واحد',
    two: 'صنفان (2)',
    few: (n) => `${n} أصناف`,
    many: (n) => `${n} صنفاً`,
    other: (n) => `${n} صنف`,
  },
};

const OTHER_LANG_UNITS = {
  item_sold: {
    id: (n) => `${n} item terjual`,
    en: (n) => `${n} ${n === 1 ? 'item' : 'items'} sold`,
    jv: (n) => `${n} barang payu`,
    zh: (n) => `已售 ${n} 件商品`,
    ko: (n) => `${n}개 판매됨`,
    th: (n) => `ขายแล้ว ${n} รายการ`,
    ja: (n) => `${n}点販売済み`,
  },
  transaction: {
    id: (n) => `${n} Transaksi`,
    en: (n) => `${n} ${n === 1 ? 'Transaction' : 'Transactions'}`,
    jv: (n) => `${n} Transaksi`,
    zh: (n) => `${n} 笔交易`,
    ko: (n) => `${n}건 거래`,
    th: (n) => `${n} รายการ`,
    ja: (n) => `${n}件の取引`,
  },
  open_day: {
    id: (n) => `${n} Hari Buka`,
    en: (n) => `${n} ${n === 1 ? 'Open Day' : 'Open Days'}`,
    jv: (n) => `${n} Dina Bukak`,
    zh: (n) => `${n} 个营业日`,
    ko: (n) => `${n} 영업일`,
    th: (n) => `${n} วันเปิดร้าน`,
    ja: (n) => `${n}営業日`,
  },
  item: {
    id: (n) => `${n} Item`,
    en: (n) => `${n} ${n === 1 ? 'Item' : 'Items'}`,
    jv: (n) => `${n} Barang`,
    zh: (n) => `${n} 件商品`,
    ko: (n) => `${n}개 품목`,
    th: (n) => `${n} รายการ`,
    ja: (n) => `${n}点`,
  },
};

export function formatPluralizedCount(count, unitKey = 'item_sold', lang = 'id') {
  const n = Math.floor(Number(count) || 0);
  if (lang === 'ar') {
    const cat = getArabicPluralCategory(n);
    const tpl = ARABIC_PLURAL_TEMPLATES[unitKey] || ARABIC_PLURAL_TEMPLATES.item;
    const form = tpl[cat];
    return typeof form === 'function' ? form(n) : form;
  }
  const unitMap = OTHER_LANG_UNITS[unitKey] || OTHER_LANG_UNITS.item;
  const fn = unitMap[lang] || unitMap.id;
  return fn(n);
}

if (typeof window !== 'undefined') {
  window.I18nPrintLocalization = {
    BUSINESS_TERMINOLOGY_GLOSSARY,
    hasNonLatinCharacters,
    shouldUseBitmapThermalFallback,
    renderReceiptTextToBitmapDataUrl,
    localizePrintHtml,
    numberToWordsLocalized,
    getArabicPluralCategory,
    formatPluralizedCount,
  };
  window.terbilangLocalized = numberToWordsLocalized;
}
