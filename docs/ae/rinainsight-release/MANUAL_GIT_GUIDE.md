# Git Manual — Paket AE

AE development GO dengan prasyarat kode aktivasi perangkat resmi. Full production NO-GO; jangan deploy atau membuka guard FS. Semua perintah berikut untuk owner, tidak dijalankan otomatis.

## Direktori

Buka kandidat berikut, bukan worktree sumber dirty yang memiliki perubahan FS campuran:

```powershell
Set-Location -LiteralPath "E:\Capstone\Toko Rina AE Handoff"
git branch --show-current
git rev-parse HEAD
git status --short
git diff --check
git diff --stat
```

Branch awal kandidat main, basis5945cb6cc92ebd211f7f34e25901f6512092f9ed. Worktree asli feat/ae-rinainsight-agent/8ef43be4 tetap dipertahankan, index tidak diubah, AE stash tidak diterapkan. Periksa remote lagi saat publikasi; status terbaru bisa berbeda setelah snapshot.

## Staging terpilih

ae-stage-files.txt memuat allowlist AE, termasuk source Python, bridge/session/security, migrasi disposable, dev-only hooks main, root launchers, tests AE dan dokumen. Jangan stage seluruh direktori repo. Tidak termasuk .env, .rinainsight, database, private logs/credentials, node_modules, venv, APK, cache atau patch FS yang belum direkonsiliasi. Primary DS model sudah ada di main dan tidak diubah. Periksa setiap path allowlist sebelum memakai.

```powershell
git switch -c feat/ae-rinainsight-handoff
$aeFiles = Get-Content -LiteralPath docs/ae/rinainsight-release/ae-stage-files.txt
$missing = $aeFiles | Where-Object { -not (Test-Path -LiteralPath $_ -PathType Leaf) }
if ($missing) { throw 'Ada berkas handoff yang hilang; hentikan staging.' }
git add -- $aeFiles
git diff --cached --check
git diff --cached --stat
git diff --cached
git commit -m "feat(ai): integrate portable RinaInsight development profiles with main"
git push -u origin feat/ae-rinainsight-handoff
```

Owner wajib meninjau diff staged dan melakukan scan secret sebelum commit. Tidak ada Co-authored-by atau atribusi kontributor otomatis. Paket tidak mencakup sertifikasi seluruh commerce, Android atau produksi.

## Main dan branch protection

Utamakan PR branch handoff ke main; tunggu CI, review FS/DS/owner dan kebijakan repo. Perubahan default tetap mempertahankan main production path; AE profile adalah disposable development, bukan aktivasi produksi. Jangan deploy otomatis setelah merge.

```powershell
git fetch origin
git log --oneline --left-right HEAD...origin/main
git merge-base --is-ancestor origin/main HEAD
```

Jika main maju, jangan force push. Owner/FS menyelesaikan integrasi terbaru melalui branch/PR dengan tetap mempertahankan DS dan fitur main, lalu mengulang check yang terdampak. Hanya bila ancestor exit0, review dan checks lulus, serta kebijakan mengizinkan push langsung, non-force push manual dapat memakai:

```powershell
git push origin HEAD:main
git ls-remote origin refs/heads/main
```

Jangan gunakan perintah push langsung jika gate/review belum dipenuhi. Keberhasilan handoff AE tidak mengubah FULL PRODUCTION RELEASE menjadi GO. Setelah publikasi teammate clone branch/commit yang disepakati, setup, isi key privat bila live, start; UI tetap membutuhkan aktivasi resmi perangkat.
