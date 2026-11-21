# Kontrak data DS/AE v1

## Otoritas dan status

Baseline implementasi internal dibekukan oleh arahan Dika pada **19 November 2026** untuk mulai coding **20 November 2026**, mengikuti `../Keputusan_Teknis_v1.json`. Ini bukan persetujuan kolektif, bukan tanda tangan Raddya/Ray/Boni, dan bukan penutupan misi D03 Boni. Empat sumber Boni tetap draf v0.1 yang dikerjakan 18 November 2026. Sumber 03 dan 04 belum membuktikan pengiriman atau penerimaan DS. **Pekerjaan teknis internal tidak diblokir oleh status handoff tersebut.** Izin data, review label aktual, dan handoff tetap harus dicatat dengan bukti nyata.

Disusun oleh agen atas delegasi teknis Dika. Tidak mengatribusikan pekerjaan baru ini kepada Boni atau anggota yang tidak hadir. API berada di namespace kontrak lain dan tidak diubah paket ini.

## Berkas normatif

| Berkas | Kegunaan |
| --- | --- |
| `intent-staging.schema.json` | Tepat delapan field, tipe, enum dan aturan review belum selesai |
| `intent-release.schema.json` | Memperketat staging menjadi approved, label/grup final, sumber bukan illustrative dan split rilis |
| `source-registry.schema.json` | Asal, versi, izin internal/training/evaluasi, parent lineage, grup dan bukti review di luar fitur |
| `split-manifest.schema.json` | Versi snapshot, checksum byte JSONL, assignment lengkap, konstanta desain dan bukti grouping |
| `catalog.schema.json` | product_id/name/unit/unit_price/source_version/provenance saja |
| `process-measurement.schema.json` | Satu trial pending/observed, metrik aktual dan provenance |
| `pedoman-label-v1.md` | Referensi operasional lima kelas dan adjudikasi |
| `sumber-desain-v1.json` | Jejak empat sumber Boni, bukan registry izin korpus |

Skema memakai JSON Schema Draft 2020-12. Skema per baris bukan pengganti pemeriksaan lintas record. Validator referensi berada di `../../../data-science/validation-v1/`. Relatif dari root proyek: `data-science/validation-v1/`.

## Kamus intent

Format pertukaran: JSONL UTF-8 ketat, satu object per baris, tanpa BOM, baris kosong, NaN, Infinity atau kunci JSON berulang. Nilai null bukan string `"null"`.

| Field wajib | Arti |
| --- | --- |
| sample_id | ID opaque stabil, unik dalam snapshot, bukan identitas pelanggan/order |
| text | Satu pesan mandiri aman dan nonkosong, konteks tersembunyi tidak diasumsikan |
| label | Salah satu lima kelas atau null sesuai status |
| source_type | real/synthetic/illustrative, tidak menebak asal yang belum diketahui |
| source_ref | ID registry aman, bukan path pribadi atau data sensitif |
| group_id | Grup ketergantungan atau null saat review belum selesai |
| review_status | pending_review/in_review/needs_adjudication/approved/rejected |
| split | unassigned/train/validation/test |

Pending, in_review, needs_adjudication dan rejected wajib label null serta split unassigned. Approved wajib satu label dan group_id; boleh unassigned selama staging. Illustrative selalu unassigned dan tidak pernah eligible rilis. Properti tambahan ditolak. Teks berubah berarti revisi identitas yang dapat ditelusuri dan review ulang, bukan menimpa diam-diam. Panduan label v1 sengaja tidak menetapkan batas panjang korpus baru; batas endpoint AI tetap keputusan kontrak API tersendiri.

## Sumber, grup, dan rilis

Rilis normal memerlukan registry purpose dataset_release, sumber berstatus verified, izin internal_processing serta training untuk train atau evaluation untuk validation/test bernilai true, referensi bukti izin nonkosong dan metode pembuatan synthetic. Registry review menyimpan hash SHA-256 teks asli UTF-8, keputusan label/grup/source_ref, versi panduan, reviewer_ref dan evidence_ref. Label approved pada JSONL saja tidak cukup. Validator memeriksa konsistensi referensi, **tidak dapat membuktikan keaslian bukti atau consent manusia**. Kurator tetap memverifikasi bukti dan menilai PII secara manual sebelum rilis. Izin internal/training bukan izin provider atau publikasi.

Parent_refs mengikat keluarga sumber secara transitif ke satu group_id. Satu sumber/file dapat mempunyai beberapa grup bila memang independen dan tidak ditautkan parent. Parafrasa, template, percakapan dan duplikat yang terkait harus dicatat jujur. Keterkaitan yang tidak dicatat tidak dapat ditemukan otomatis. Kebijakan konservatif satu keluarga parent satu grup menghindari pemisahan turunan. Duplikat ternormalisasi lintas split ditolak, label konflik perlu adjudikasi, duplikat identik dalam split yang sama harus satu grup. Duplikat sama label/grup yang dipertahankan bukan jumlah data unik dan harus dijustifikasi kurator.

Fingerprint pembanding: Unicode NFC, trim, rapikan whitespace lalu casefold. Negasi, angka dan tanda baca dipertahankan. Ini bukan perubahan teks fitur. Tidak mengklaim mendeteksi semua near-duplicate. Review grup/near-duplicate aktual wajib ditautkan sebelum freeze rilis.

## Desain split dan evaluasi yang tetap

Target **60/20/20** dengan **grup utuh** dan **seed 42** adalah konstanta desain, bukan seed run yang sudah terjadi. Paket ini tidak menjalankan assignment data aktual. Jangan membelah grup atau memilih split yang memberi skor terbaik. Manifest rilis harus cocok tepat pada semua dan hanya sample dalam snapshot, checksum byte korpus, dataset_version, versi panduan, actual_counts, tanggal freeze dan bukti grouping. Rasio/coverage yang tidak layak dijelaskan pada deviations. Tambahkan grup independen berizin atau revisi protokol berversi, jangan menyamarkan coverage yang kurang.

Bandingkan TF-IDF + Logistic Regression dan TF-IDF + LinearSVC pada snapshot train/validation/test yang sama. Fit vocabulary, IDF dan seluruh transformasi belajar **hanya train**. Validation untuk pemilihan, test beku untuk evaluasi akhir. Metadata source, ID, group, review dan split bukan fitur. Input model hanya text dan target hanya label. Tidak memakai test untuk tuning, augmentasi atau prompt. Refit train+validation memerlukan revisi eksplisit sebelum test. Macro-F1 utama, precision/recall/F1/support per kelas, confusion matrix, accuracy dan latency pelengkap. Target 250 contoh dan macro-F1 0,8 adalah target, bukan hasil. Tidak ada training, evaluasi model atau ukuran dataset aktual pada paket ini.

## Katalog

unit_price adalah integer IDR nonnegatif, bukan cost_price. Harga jual sah dan izin sumber saat ini belum diverifikasi. product_id + unit harus eksplisit dan unik pada snapshot. Tidak ada konversi satuan implisit. provenance menyimpan source_ref, status verifikasi harga jual/izin dan evidence_ref. source_version harus cocok registry. Rilis normal katalog memerlukan harga jual/izin verified dan bukti aktual. Nilai harga 0 di fixture hanyalah uji tipe, bukan harga jual usaha. Tidak ada field stok, stok tersedia atau harga modal, dan tidak boleh diturunkan dari histori transaksi. Backend memilih harga sah dan melakukan snapshot sesuai kontrak order.
