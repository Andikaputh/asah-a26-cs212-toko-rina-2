# Panduan label intent

Tanggal: 16 November 2026. Status: draf untuk review Boni, Andika, Raddya, dan Ray. Menyiapkan misi T06. Ini definisi usulan, bukan dataset berlabel yang telah disetujui atau hasil model.

## Lima kelas dari rencana

| Label | Maksud utama | Contoh synthetic | Batas penting |
| --- | --- | --- | --- |
| `buat_pesanan` | Meminta menyiapkan pesanan/draf baru | "tolong buatkan pesanan barang simulasi a 2 unit" | Belum berarti transaksi disimpan; harga/jumlah tetap divalidasi |
| `tanya_barang` | Meminta informasi barang dari katalog berizin | "barang simulasi a pakai satuan apa?" | Jangan menyimpulkan stok tersedia jika tidak ada sumber stok yang sah |
| `panduan_penggunaan` | Meminta cara memakai aplikasi | "cara kirim pesanan ke kasir gimana?" | Bukan meminta status satu transaksi tertentu |
| `cek_status_pesanan` | Meminta keadaan pesanan yang sudah ada | "pesanan demo-001 sudah diproses belum?" | ID dan hak akses dicek backend; hasil bukan tebakan AI |
| `di_luar_scope` | Permintaan jelas di luar layanan yang disepakati | "tolong buatkan ramalan cuaca" | Bukan tempat membuang seluruh input pendek atau ambigu |

Seluruh contoh dibuat untuk membahas label. Bukan ucapan pengguna toko, data training yang dikumpulkan, atau label yang telah diperiksa anotator.

## Kasus batas untuk dibahas

| Teks synthetic | Keputusan anotasi yang diusulkan |
| --- | --- |
| "cara buat pesanan?" | `panduan_penggunaan` karena meminta cara, bukan meminta pembuatan sekarang |
| "buatkan pesanan sekarang" | `buat_pesanan`; rincian yang belum ada diminta kemudian |
| "berapa harga barang simulasi a?" | `tanya_barang`; jawaban wajib dari katalog backend yang sah |
| "pesanan saya gimana?" | `cek_status_pesanan`; ID/otorisasi diperlukan sebelum memberi status |
| "barang simulasi a" | Ambigu; jangan paksa menjadi pesanan atau luar scope |
| "tolong cek" | Ambigu; minta konteks, bukan label final otomatis |
| "cek pesanan saya sekalian tambah barang" | Multi-intent; perlu klarifikasi atau pemisahan contoh menurut aturan yang disepakati |
| "batalkan pesanan saya" | Tahan untuk keputusan scope perubahan/pembatalan; jangan menetapkan endpoint atau label final |

## Aturan review awal

Label mengikuti maksud, bukan hanya satu kata kunci. Tandai contoh ambigu dengan status review tertunda dan alasan. Jangan menjadikan "ambigu" kelas keenam atau melatih dengan label sementara yang dipaksakan.

Usulan proses: seorang anotator memberi label, pemeriksa menilai kasus batas, lalu perbedaan diselesaikan sebelum contoh masuk dataset final. Pemilik anotasi dan pemeriksa per batch perlu disepakati.

Definisi ini dipakai bersama DS dan AE, bukan disalin menjadi aturan berbeda di dua folder. Teks identitas dan sumber berizin harus diperiksa sebelum ada data nyata yang ditambahkan.

## Serah terima untuk 17 November

DS dan Boni perlu menyepakati kolom ID contoh, teks, label, sumber, grup sumber/template, status review, dan split. Contoh satu grup tidak boleh bocor lintas train/validation/test. Detail kontrak tersebut belum ditetapkan final oleh panduan ini.

Acuan: [rencana AE](../../ai-engineering/README.md), [ruang data DS](../../data-science/README.md), Project Plan v03 bagian rencana model, serta misi Boni 16 November.
