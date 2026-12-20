[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [ValidateSet('prepare', 'demo', 'status', 'api', 'bridge', 'frontend', 'worker', 'unified-prepare', 'unified-backend', 'unified-frontend', 'start', 'scheduled-worker', 'scheduled-api', 'scheduled-authorize', 'scheduled-preflight', 'scheduler-status', 'stop', 'setup', 'doctor', 'record')]
    [string]$Action,
    [string]$Runtime,
    [string]$Python,
    [ValidateRange(0, 86400)]
    [int]$DurationSeconds = 60,
    [ValidateSet('controlled-demo', 'scheduled-live', 'scheduled-research')]
    [string]$Profile = 'controlled-demo',
    [switch]$DemonstrateNow,
    [switch]$ConfirmRecipientConsent,
    [string]$ConsentReference,
    [string]$Model
)
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion -lt [version]'5.1') { throw 'Gunakan Windows PowerShell 5.1 atau PowerShell 7 (pwsh). Launcher tidak mengubah execution policy atau memasang software sistem.' }
$rinaRepo = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
if ($Action -eq 'record') {
    if ($Profile -ne 'controlled-demo') { throw 'Recording memakai controlled-demo; pilih start secara eksplisit untuk riset live.' }
    if (-not $PSBoundParameters.ContainsKey('DurationSeconds')) { $DurationSeconds = 0 }
    $DemonstrateNow = $true
    if (-not $Runtime) { $Runtime = 'ai-engineering/.rinainsight/team-recording' }
    $Action = 'start'
}
if (-not $Runtime) { $Runtime = Join-Path $rinaRepo 'ai-engineering/.rinainsight/development-demo' }
if (-not [IO.Path]::IsPathRooted($Runtime)) { $Runtime = Join-Path $rinaRepo $Runtime }
$Runtime = [IO.Path]::GetFullPath($Runtime)
$rinaWebRoot = [IO.Path]::GetFullPath((Join-Path $rinaRepo 'fullstack/frontend'))
if ($Runtime.Equals($rinaWebRoot, [StringComparison]::OrdinalIgnoreCase) -or $Runtime.StartsWith($rinaWebRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
    throw 'Private development runtime must stay outside the frontend serving root.'
}
if (-not $Python) {
    $Python = Join-Path $rinaRepo 'ai-engineering/.venv/Scripts/python.exe'
    if (-not (Test-Path -LiteralPath $Python -PathType Leaf)) { $Python = Join-Path $rinaRepo 'ai-engineering/.venv/bin/python' }
}
if ($Action -in @('setup','doctor')) {
    if (-not (Test-Path -LiteralPath $Python -PathType Leaf)) {
        $rinaBase = Get-Command python -ErrorAction SilentlyContinue
        if (-not $rinaBase) { throw 'Python tidak ditemukan. Pasang Python >=3.11 dari sumber resmi, lalu buka terminal baru.' }
        $Python = $rinaBase.Source
    }
    & $Python (Join-Path $PSScriptRoot 'team_setup.py') $Action --repo-root $rinaRepo --runtime $Runtime --profile $Profile
    if ($LASTEXITCODE -ne 0) { throw 'Setup/diagnostik belum siap. Ikuti alasan dan instruksi Bahasa Indonesia di atas.' }
    return
}
if (-not (Test-Path -LiteralPath $Python -PathType Leaf)) { throw 'Venv Supporting AI belum siap. Jalankan launcher -Action setup atau pilih -Python yang sudah disiapkan.' }
if ($Action -notin @('prepare','unified-prepare','start') -and -not (Test-Path -LiteralPath (Join-Path $Runtime 'runtime.json') -PathType Leaf)) { throw 'Run prepare with a fresh private runtime first.' }
# Foreground processes only: Ctrl+C stops this terminal's service. No background daemon.
# Restore the caller environment even after failure/interrupt; never load or write .env.
$rinaNames = @('PYTHONPATH', 'NODE_PATH', 'SCHEDULER_ENABLED', 'NOTIFICATION_ENABLED', 'NOTIFICATION_CONSENT_CONFIRMED', 'DRY_RUN', 'RINA_UNIFIED_DEVELOPMENT', 'RINA_UNIFIED_RUNTIME', 'RINA_NVIDIA_MODEL', 'RINA_RESEARCH_MODE', 'PORT')
$rinaPrior = @{}
foreach ($rinaName in $rinaNames) { $rinaPrior[$rinaName] = [Environment]::GetEnvironmentVariable($rinaName, 'Process') }
try {
    $env:PYTHONPATH = Join-Path $rinaRepo 'ai-engineering/src'
    $env:NODE_PATH = $null
    if ($Model) { $env:RINA_NVIDIA_MODEL = $Model }
    $env:RINA_RESEARCH_MODE = if ($Profile -eq 'controlled-demo') { 'controlled_development' } else { 'live_development' }
    $env:SCHEDULER_ENABLED = 'false'
    $env:NOTIFICATION_ENABLED = 'false'
    $env:NOTIFICATION_CONSENT_CONFIRMED = 'false'
    $env:DRY_RUN = 'true'
    Push-Location $rinaRepo
    try {
        if ($Action -in @('start','scheduled-worker','scheduled-api','scheduled-authorize','scheduled-preflight','scheduler-status','stop')) {
            $rinaCommands = @{ start='start'; 'scheduled-worker'='worker'; 'scheduled-api'='serve'; 'scheduled-authorize'='authorize'; 'scheduled-preflight'='preflight'; 'scheduler-status'='status'; stop='stop' }
            $rinaArguments = @('-m','tokorina_ai.market_intelligence.scheduled_profiles',$rinaCommands[$Action],'--runtime',$Runtime,'--repo-root',$rinaRepo,'--profile',$Profile,'--duration',[string]$DurationSeconds)
            if ($DemonstrateNow) { $rinaArguments += '--demonstrate-now' }
            if ($ConfirmRecipientConsent) { $rinaArguments += '--confirm-recipient-consent' }
            if ($ConsentReference) { $rinaArguments += @('--consent-reference',$ConsentReference) }
            & $Python @rinaArguments
        } else { switch ($Action) {
            'unified-prepare' { & $Python ai-engineering/scripts/prepare-unified-development.py --development-data --runtime $Runtime }
            'unified-backend' { $env:RINA_UNIFIED_DEVELOPMENT = 'true'; $env:RINA_UNIFIED_RUNTIME = $Runtime; $env:PORT = '5199'; & node fullstack/backend/server.js }
            'unified-frontend' { Push-Location (Join-Path $rinaRepo 'fullstack/frontend'); try { & node node_modules/vite/bin/vite.js --config vite.unified.config.js --host 127.0.0.1 --port 5000 --strictPort } finally { Pop-Location } }
            'prepare' { & $Python -m tokorina_ai.market_intelligence.phase5_development prepare --development-data --repo-root $rinaRepo --runtime $Runtime }
            'demo' { & $Python -m tokorina_ai.market_intelligence.phase5_development demo --development-data --runtime $Runtime }
            'status' { & $Python -m tokorina_ai.market_intelligence.phase5_development status --development-data --runtime $Runtime }
            'api' { & $Python -m tokorina_ai.market_intelligence.phase4_development serve --development-data --runtime $Runtime --port 8104 }
            'bridge' {
                if (-not (Test-Path -LiteralPath (Join-Path $rinaRepo 'fullstack/backend/node_modules/express/package.json'))) { throw 'Run npm ci in fullstack/backend first.' }
                & node fullstack/backend/integrations/rinainsight/developmentHost.cjs --development-data --runtime $Runtime --port 5104 --frontend-origin http://127.0.0.1:5194 --ai-base-url http://127.0.0.1:8104
            }
            'frontend' { & node fullstack/frontend/node_modules/vite/bin/vite.js --config fullstack/frontend/vite.rinainsight.config.js --host 127.0.0.1 --port 5194 --strictPort }
            'worker' { & $Python -m tokorina_ai.market_intelligence.phase5_development worker --development-data --enable-development-scheduler --runtime $Runtime --times '06:00,12:00,18:00' --duration-seconds $DurationSeconds }
        }
        }
        if ($LASTEXITCODE -ne 0) { throw "Development command failed (exit $LASTEXITCODE). Inspect its sanitized output." }
    } finally { Pop-Location }
} finally {
    foreach ($rinaName in $rinaNames) { [Environment]::SetEnvironmentVariable($rinaName, $rinaPrior[$rinaName], 'Process') }
}
