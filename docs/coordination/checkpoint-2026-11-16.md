# Checkpoint persiapan 16 November 2026

Status: bahan review, bukan laporan semua anggota sudah menyelesaikan tugas. Belum ada persetujuan desain baru dari anggota/PIC/mentor yang dicatat di paket ini.

## Bukti yang sudah tersedia

Struktur awal repository sudah terbit pada `main`, commit `fca2b9b`. Frontend/backend dipisah melalui API dengan area kerja AE dan DS yang terpisah. Persetujuan struktur berasal dari keterangan Andika tentang kesepakatannya dengan Boni.

Bahan di bawah disiapkan untuk membantu pemilik tugas mereview misi 16 November. Bahan bukan klaim hasil kerja anggota, implementasi aplikasi, training model, atau pengukuran usaha.

| Pemilik awal | Misi | Bahan yang disiapkan | Tindak lanjut |
| --- | --- | --- | --- |
| Andika | T07: kebutuhan bantuan AI dan batas data | [Spesifikasi AI](../../ai-engineering/docs/batas-bantuan-ai-v01.md) | Baca dan bahas batas dengan Boni/Fajral; izin provider/scope belum dianggap ada |
| Boni | T06: definisi lima intent | [Panduan label](../../contracts/data/panduan-label-intent-v01.md) | Review kasus ambigu bersama DS sebelum anotasi final |
| Fajral | T03/T04: entitas dan peran | [ERD dan akses](../../fullstack/backend/docs/erd-dan-peran-v01.md) | Review dengan Azriel; konfirmasi aturan usaha dan izin melalui PIC |
| Azriel | T02: perjalanan petugas dan kasir | [Alur pengguna](../../fullstack/frontend/docs/alur-petugas-kasir-v01.md) | Cocokkan konfirmasi, validasi, gagal kirim, dan batas peran dengan Fajral |
| Raddya | T04: inventaris sumber/izin | [Permintaan data](../../data-science/docs/daftar-permintaan-data-v01.md), [inventaris](../../data-science/docs/inventaris-sumber-v01.csv), [contoh synthetic](../../contracts/examples/catalog.synthetic.v01.csv) | Konfirmasi sumber serta batas penggunaan dengan Ray/Fajral |
| Ray | T05: proses dan titik ukur | [Peta dan metrik](../../data-science/docs/definisi-metrik-proses-v01.md) | Validasi proses melalui Fajral/PIC; belum mencatat baseline |

## Keputusan yang masih diperlukan

| Pokok | Status bukti pada penyusunan paket | Tindak lanjut yang diusulkan |
| --- | --- | --- |
| Pengumpulan Project Plan pada tenggat awal 15 November | Belum terverifikasi dari bahan yang diperiksa | Andika mencari konfirmasi portal/pengumpul; bila belum terkumpul, konfirmasi tindakan yang masih diizinkan kepada panitia |
| Pembagian rinci dan kapasitas tiap anggota | Belum ada balasan anggota yang diberikan kepada asisten | Andika meminta tanggapan, bukan menganggap diam sebagai setuju |
| Tambahan demo publik dan AI | Belum ada bukti persetujuan perubahan yang diperiksa | Andika/Fajral menanyakan sesuai kewenangan PIC serta mentor |
| Sumber data dan izin internal/publik | Belum terverifikasi | Raddya/Fajral memakai daftar permintaan; gunakan synthetic untuk desain sementara |
| Aturan edit, batal, nota, dan akses lintas petugas | Belum dibakukan | Fajral/Azriel meminta konfirmasi sebelum membuat schema/hak akses final |
| Identitas/peran PIC dan narasumber antar dokumen | Ada catatan koreksi yang perlu diselaraskan | Konfirmasi melalui Andika/Fajral; jangan menyalin identitas lama tanpa pemeriksaan |

## Pengertian selesai

Bahan persiapan dapat selesai tanpa akses provider atau data pribadi. Misi anggota baru dapat dilaporkan selesai ketika pemilik memeriksa hasil sesuai kriterianya dan memberi bukti. Review yang belum dilakukan tidak dicentang selesai.

Tracker Excel tersimpan menunjukkan status 16 November belum dicatat pada enam tab anggota ketika diperiksa. Itu tidak membuktikan anggota belum bekerja. Paket ini tidak menimpa tracker, kalender, atau status anggota.

## Arah setelah checkpoint

Pada 17 November, FS membahas kontrak dan mockup, DS membahas kamus data serta tugas pembanding, AE membahas kesiapan provider serta format dataset/split. Belum ada key yang diminta atau biaya disetujui. Coding aplikasi mengikuti jadwal awal mulai 20 November.

Acuan: Project Plan v03; misi harian 16 dan 17 November; konteks program; serta use case Toko Rina 2. Nama lokasi bukti pada misi awal adalah usulan. Link tabel di atas menunjukkan lokasi aktual yang mengikuti pemisahan divisi pada repository ini.
