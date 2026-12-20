[CmdletBinding()]
param([string]$Runtime = 'ai-engineering/.rinainsight/team-recording')
$ErrorActionPreference = 'Stop'
& (Join-Path $PSScriptRoot 'ai-engineering/scripts/rinainsight-development.ps1') -Action stop -Runtime $Runtime
