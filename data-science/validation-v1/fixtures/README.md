# Fixture dokumentasi, bukan dataset

Semua berkas di folder ini adalah **DOCUMENTATION TEST FIXTURES**. Bukan data training, gold label, korpus 250, atau sumber usaha. Nilai `approved` dan label pada fixture rilis hanya kondisi masukan hipotetis untuk menguji validator. Tidak ada manusia yang diklaim menyetujuinya. Registry memakai `purpose=documentation_test_fixture`, status `fixture_only`, izin null, dan daftar review kosong. Hanya `--fixture` yang boleh memvalidasinya. Sukses fixture tidak mengizinkan rilis.

`release-positive.jsonl` menguji bentuk rilis, bukan pembagian data aktual. `negative-group-overlap.jsonl` dan `negative-duplicate-cross-split.jsonl` harus ditolak. Uji otomatis menyesuaikan checksum/assignment fixture negatif agar kegagalan benar-benar karena integritas, bukan hanya checksum lama. Contoh staging berstatus pending dan label null. Fixture tidak boleh dipromosikan dengan mengganti marker.
