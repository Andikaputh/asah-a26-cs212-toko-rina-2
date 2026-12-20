[CmdletBinding()]
param([string]$Runtime = 'ai-engineering/.rinainsight/team-recording',
      [ValidateSet('controlled-demo','scheduled-research','scheduled-live')][string]$Profile = 'controlled-demo')
$ErrorActionPreference = 'Stop'
$manifest = Join-Path $PSScriptRoot 'docs/ae/rinainsight-release/candidate-manifest.json'
if (Test-Path -LiteralPath $manifest) {
    Write-Warning ('Status integrasi kandidat: ' + (Get-Content -LiteralPath $manifest -Raw | ConvertFrom-Json).status)
}
& (Join-Path $PSScriptRoot 'ai-engineering/scripts/rinainsight-development.ps1') -Action doctor -Runtime $Runtime -Profile $Profile
if ((Test-Path -LiteralPath $manifest) -and (Get-Content -LiteralPath $manifest -Raw | ConvertFrom-Json).ae_profile_status -ne 'GO') {
    throw 'Dependensi dapat siap, tetapi integrasi kandidat masih NO-GO. Baca FINAL_RELEASE_REPORT.md.'
}
