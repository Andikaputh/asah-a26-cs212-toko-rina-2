# Peta proses dan definisi pengukuran

Tanggal: 16 November 2026. Status: draf untuk review Ray, Raddya, Fajral, dan Azriel. Menyiapkan T05. Belum ada observasi waktu, pengukuran baseline, atau uji pengguna yang dilakukan lewat dokumen ini.

## Cara lama dan rencana baru

Dari use case bagian proses bisnis saat ini: petugas mencatat pada nota fisik, lalu rincian dimasukkan kembali ke POS. Detail pembagian aktor, waktu tunggu, dan pemeriksaan masih perlu walkthrough PIC. Ini keterangan wawancara yang terdokumentasi, bukan observasi langsung tim pada 16 November.

```text
cara lama (keterangan use case)
pesanan -> nota fisik -> input ulang ke POS -> pemeriksaan kasir

cara baru (rancangan prototype)
form petugas -> konfirmasi -> data tersimpan -> kasir membaca ID sama -> nota
```

Prototype terpisah tidak membuktikan seluruh pekerjaan POS operasional sudah tergantikan. Ukur manfaat pada alur yang benar-benar diuji dan jelaskan jika proses usaha tetap membutuhkan pencatatan di sistem lain.

## Definisi sebelum mengumpulkan angka

| Ukuran | Definisi usulan | Satuan/penyebut |
| --- | --- | --- |
| Durasi total tugas | Selang sejak skenario dibuka dan petugas mulai mengisi sampai kasir menghasilkan nota yang benar sesuai skenario | Detik per percobaan valid; pakai awal/akhir setara untuk kedua cara |
| Waktu tunggu | Interval setelah handoff siap sampai kasir mulai memproses | Detik per percobaan; dicatat terpisah dan tidak dijumlahkan lagi bila sudah termasuk durasi total |
| Input ulang | Pengetikan kembali nilai field yang sudah dicatat petugas pada tahap kasir | Jumlah kejadian per percobaan; slot field ditetapkan dahulu |
| Rework | Perubahan akibat isian yang salah setelah pemeriksaan | Jumlah kejadian koreksi per percobaan; bukan disamakan dengan input ulang |
| Klarifikasi | Permintaan penjelasan tambahan tentang skenario/input | Jumlah interaksi per percobaan, sertakan alasan |
| Kecocokan field | Field wajib pada hasil kasir/nota yang cocok dengan expected fields skenario | Jumlah field cocok dan jumlah field yang diperiksa dilaporkan bersama; jangan tampilkan persentase tanpa penyebut |
| Gagal/invalid | Percobaan gagal teknis atau melanggar protokol | Jumlah dan alasan tetap dicatat, tidak dibuang tanpa penjelasan |

Jika tidak ada field yang dapat diperiksa, ukuran kecocokan tidak dapat dinilai. Jangan menggantinya dengan hasil sempurna. Tentukan slot item per baris dan field pengantaran pada skenario sebelum mencoba dua cara.

## Aturan pencatatan awal

Pakai tugas dan rincian yang setara, sumber katalog uji yang sama, serta kondisi jaringan yang dicatat. Pisahkan latihan dari pengukuran. Catat pengaruh urutan belajar, bantuan pengamat, jeda, error, dan percobaan yang diulang.

Tidak ada angka target penghematan atau hasil sebelum data valid tersedia. Hasil simulasi kecil diberi batas generalisasi dan tidak disebut dampak produksi toko.

## Yang perlu ditanyakan kepada PIC melalui Fajral

- Siapa sebenarnya menulis nota, mengetik POS, memeriksa, dan membuat nota akhir?
- Kapan tugas dianggap mulai dan selesai menurut pekerjaan yang hendak dibandingkan?
- Kolom apa yang wajib sama, dan apakah ada langkah tambahan di luar prototype?
- Apakah walkthrough dan uji tugas synthetic diperbolehkan, dengan siapa dan pada perangkat apa?

Rancangan tugas pembanding serta protokol lengkap adalah pekerjaan lanjutan 17 November, bukan kegiatan uji yang sudah dilaksanakan.

Acuan: [area laporan](../reports/README.md), [alur aplikasi](../../docs/data-flow.md), use case bagian F, dan misi Ray 16 November.
