[CmdletBinding()]
param([ValidateSet('recording','live')][string]$Mode = 'recording',
      [string]$Runtime = 'ai-engineering/.rinainsight/team-recording',
      [ValidateRange(0,86400)][int]$DurationSeconds = 0,
      [switch]$EnableDelivery,[switch]$ConfirmRecipientConsent,[string]$ConsentReference)
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion -lt [version]'5.1') { throw 'Gunakan PowerShell 5.1 atau lebih baru.' }
$manifest = Join-Path $PSScriptRoot 'docs/ae/rinainsight-release/candidate-manifest.json'
if (Test-Path -LiteralPath $manifest) {
    if ((Get-Content -LiteralPath $manifest -Raw | ConvertFrom-Json).ae_profile_status -ne 'GO') {
        throw 'NO-GO: kandidat belum terintegrasi. Jangan menjalankan server kandidat secara langsung. Baca FINAL_RELEASE_REPORT.md.'
    }
}
$launcher = Join-Path $PSScriptRoot 'ai-engineering/scripts/rinainsight-development.ps1'
if ($Mode -eq 'recording') {
    if ($EnableDelivery -or $ConfirmRecipientConsent) { throw 'Recording tidak mengizinkan pengiriman nyata.' }
    & $launcher -Action record -Runtime $Runtime -DurationSeconds $DurationSeconds
} elseif ($EnableDelivery) {
    if (-not $ConfirmRecipientConsent -or -not $ConsentReference) { throw 'Pengiriman memerlukan persetujuan penerima eksplisit dan referensi izin. Jadwal produksi tetap memerlukan persetujuan FS/DS/owner.' }
    & $launcher -Action start -Profile scheduled-live -Runtime $Runtime -DurationSeconds $DurationSeconds
} else {
    & $launcher -Action start -Profile scheduled-research -Runtime $Runtime -DurationSeconds $DurationSeconds
}
