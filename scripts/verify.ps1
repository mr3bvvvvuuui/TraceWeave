# TraceWeave local verification script (Windows PowerShell).
# Runs only real checks and exits non-zero if any executed check fails or toolchain is missing.
param(
    [switch]$SkipFrontendInstall,
    [switch]$TauriBuild
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$failures = @()

function Invoke-Step {
    param([string]$Name, [scriptblock]$Action)
    Write-Host "==> $Name" -ForegroundColor Cyan
    try {
        & $Action
        if ($LASTEXITCODE -ne $null -and $LASTEXITCODE -ne 0) {
            throw "Exit code $LASTEXITCODE"
        }
        Write-Host "    PASS: $Name" -ForegroundColor Green
    } catch {
        Write-Host "    FAIL: $Name -- $($_.Exception.Message)" -ForegroundColor Red
        $script:failures += "$Name : $($_.Exception.Message)"
    }
}

Invoke-Step "cargo fmt --all -- --check" { cargo fmt --all -- --check }
# --locked (SEC-01): builds must use the committed Cargo.lock, never a fresh resolve.
Invoke-Step "cargo check --workspace --locked" { cargo check --workspace --locked }
Invoke-Step "cargo test --workspace --locked" { cargo test --workspace --locked }
Invoke-Step "cargo clippy --workspace --all-targets --locked -- -D warnings" {
    cargo clippy --workspace --all-targets --locked -- -D warnings
}

$desktop = Join-Path $root "apps/desktop"
if (-not $SkipFrontendInstall -and -not (Test-Path (Join-Path $desktop "node_modules"))) {
    Invoke-Step "npm install (desktop)" {
        Push-Location $desktop
        try { cmd /c "npm install --no-audit --no-fund" } finally { Pop-Location }
    }
}

Invoke-Step "npm run typecheck" {
    Push-Location $desktop
    try { cmd /c "npm run typecheck" } finally { Pop-Location }
}
Invoke-Step "npm run build" {
    Push-Location $desktop
    try { cmd /c "npm run build" } finally { Pop-Location }
}
Invoke-Step "npm test" {
    Push-Location $desktop
    try { cmd /c "npm test" } finally { Pop-Location }
}

if ($TauriBuild) {
    Invoke-Step "npm run tauri -- build --bundles nsis" {
        Push-Location $desktop
        try { cmd /c "npm run tauri -- build --bundles nsis" } finally { Pop-Location }
    }
}

Write-Host ""
if ($failures.Count -gt 0) {
    Write-Host "Verification FAILED ($($failures.Count) step(s)):" -ForegroundColor Red
    $failures | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
    exit 1
}

Write-Host "All verification steps PASSED." -ForegroundColor Green
