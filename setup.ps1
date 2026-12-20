[CmdletBinding()]
param([string]$Runtime = 'ai-engineering/.rinainsight/team-recording')
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion -lt [version]'5.1') { throw 'Gunakan PowerShell 5.1 atau lebih baru.' }
$launcher = Join-Path $PSScriptRoot 'ai-engineering/scripts/rinainsight-development.ps1'
& $launcher -Action setup -Runtime $Runtime
if ($LASTEXITCODE -ne 0) { throw 'Pemasangan dependensi gagal. Periksa log privat setup.' }
$config = Join-Path $PSScriptRoot 'ai-engineering/.env'
if (-not (Test-Path -LiteralPath $config)) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'ai-engineering/.env.example') -Destination $config
    Write-Host 'Template konfigurasi privat dibuat; tidak berisi kredensial.'
}
$manifest = Join-Path $PSScriptRoot 'docs/ae/rinainsight-release/candidate-manifest.json'
if (Test-Path -LiteralPath $manifest) {
    if ((Get-Content -LiteralPath $manifest -Raw | ConvertFrom-Json).ae_profile_status -ne 'GO') {
        Write-Warning 'Dependensi terpasang. Kandidat belum lolos integrasi; inisialisasi aplikasi diblokir. Lihat FINAL_RELEASE_REPORT.md.'
        return
    }
}
$runtimePath = if ([IO.Path]::IsPathRooted($Runtime)) { $Runtime } else { Join-Path $PSScriptRoot $Runtime }
if (-not (Test-Path -LiteralPath (Join-Path $runtimePath 'runtime.json'))) {
    & $launcher -Action unified-prepare -Runtime $Runtime
}
Write-Host ('Runtime privat: ' + $runtimePath)
Write-Host ('Kredensial login: ' + (Join-Path $runtimePath 'application-credentials.json'))
Write-Host 'Selanjutnya: .\doctor.ps1 lalu .\start.ps1 -Mode recording'
