# TraceWeave — reproducible Windows x64 build script.
#
# Produces:
#   release/windows-x64/TraceWeave-Setup-x64.exe   (NSIS installer)
#   release/windows-x64/TraceWeave.exe             (portable standalone; needs WebView2)
#   release/windows-x64/SHA256SUMS.txt
#
# Prerequisites (elevated, one-time):
#   1. Rust stable via rustup (x86_64-pc-windows-msvc): rustup-init.exe -y --profile default -t x86_64-pc-windows-msvc
#      - rust-toolchain.toml in the repo root selects the channel; MSRV 1.97 is enforced by Cargo.toml.
#   2. Visual Studio 2022 Build Tools with the "Desktop development with C++" workload (MSVC + Windows SDK).
#   3. WebView2 Evergreen Runtime (present by default on current Win10/11).
#   4. Node.js >= 20.19 / 22.12 (Vite 7 requirement) + npm on PATH.
#   NSIS itself is NOT required: the Tauri CLI downloads its own NSIS when bundling.
#
# Usage (from the repository root, PowerShell 5.1+):
#   powershell -NoProfile -ExecutionPolicy Bypass -File release/windows-x64/build-windows.ps1
#   Add -SkipChecks to go straight to packaging after a previously successful check run.

param(
    [switch]$SkipChecks
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Set-Location $repoRoot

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
        throw
    }
}

function Require-Command {
    param([string]$Name, [string]$Hint)
    $found = Get-Command $Name -ErrorAction SilentlyContinue
    if (-not $found) {
        Write-Host "    MISSING: $Name -- $Hint" -ForegroundColor Red
        $script:failures += "missing tool: $Name ($Hint)"
    }
}

Write-Host "TraceWeave Windows x64 build" -ForegroundColor White
Write-Host "Repository: $repoRoot"

# ---- 0. Environment sanity -------------------------------------------------
Require-Command "cargo"   "install Rust via rustup (x86_64-pc-windows-msvc)"
Require-Command "node"    "install Node.js LTS >= 20.19 / 22.12"
Require-Command "npm"     "install Node.js LTS (npm ships with it)"
if ($failures.Count -gt 0) {
    Write-Host "Build prerequisites are missing:" -ForegroundColor Red
    $failures | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
    exit 1
}
cargo -V
node -v

# ---- 1. Verification (identical gates to CI) --------------------------------
if (-not $SkipChecks) {
    Invoke-Step "cargo fmt --all -- --check" { cargo fmt --all -- --check }
    Invoke-Step "cargo check --workspace --locked" { cargo check --workspace --locked }
    Invoke-Step "cargo test --workspace --locked" { cargo test --workspace --locked }
    Invoke-Step "cargo clippy --workspace --all-targets --locked -D warnings" {
        cargo clippy --workspace --all-targets --locked -- -D warnings
    }

    $desktop = Join-Path $repoRoot "apps/desktop"
    if (-not (Test-Path (Join-Path $desktop "node_modules"))) {
        Invoke-Step "npm ci (desktop)" {
            Push-Location $desktop
            try { cmd /c "npm ci --no-audit --no-fund" } finally { Pop-Location }
        }
    }
    Invoke-Step "npm audit (high and above)" {
        Push-Location $desktop
        try { cmd /c "npm audit --audit-level=high" } finally { Pop-Location }
    }
    Invoke-Step "npm run typecheck" {
        Push-Location $desktop
        try { cmd /c "npm run typecheck" } finally { Pop-Location }
    }
    Invoke-Step "npm test (build + 44 tests)" {
        Push-Location $desktop
        try { cmd /c "npm test" } finally { Pop-Location }
    }
}

# ---- 2. Build the NSIS installer --------------------------------------------
Invoke-Step "npm run tauri -- build --bundles nsis" {
    Push-Location (Join-Path $repoRoot "apps/desktop")
    try { cmd /c "npm run tauri -- build --bundles nsis" } finally { Pop-Location }
}

# ---- 3. Stage artifacts -------------------------------------------------------
$stageDir = Join-Path $repoRoot "release/windows-x64"
New-Item -ItemType Directory -Force -Path $stageDir | Out-Null

$nsisDir = Join-Path $repoRoot "apps/desktop/src-tauri/target/release/bundle/nsis"
$installers = @(Get-ChildItem -Path $nsisDir -Filter "*-setup.exe" -ErrorAction Stop)
if ($installers.Count -ne 1) {
    Write-Host "Expected exactly one NSIS installer in $nsisDir, found $($installers.Count)." -ForegroundColor Red
    exit 1
}
Copy-Item $installers[0].FullName (Join-Path $stageDir "TraceWeave-Setup-x64.exe") -Force

$releaseDir = Join-Path $repoRoot "apps/desktop/src-tauri/target/release"
$portables = @(Get-ChildItem -Path $releaseDir -Filter "traceweave*.exe" -File |
    Where-Object { $_.FullName -notlike "*bundle*" })
if ($portables.Count -lt 1) {
    Write-Host "Portable traceweave*.exe not found in $releaseDir." -ForegroundColor Red
    exit 1
}
Copy-Item $portables[0].FullName (Join-Path $stageDir "TraceWeave.exe") -Force

# ---- 4. SHA256 checksums ------------------------------------------------------
$sumsPath = Join-Path $stageDir "SHA256SUMS.txt"
$lines = @()
foreach ($name in @("TraceWeave-Setup-x64.exe", "TraceWeave.exe")) {
    $full = Join-Path $stageDir $name
    $hash = (Get-FileHash -Algorithm SHA256 $full).Hash.ToLower()
    $lines += "$hash  $name"
}
$lines -join "`n" | Out-File -Encoding ascii $sumsPath

# ---- 5. Summary ---------------------------------------------------------------
Write-Host ""
Write-Host "Artifacts staged in $stageDir :" -ForegroundColor Green
Get-ChildItem $stageDir | ForEach-Object {
    Write-Host ("  {0}  ({1:N0} bytes)" -f $_.Name, $_.Length)
}
Write-Host ""
Get-Content $sumsPath
Write-Host ""
Write-Host "Next: run the smoke checklist in TEST_REPORT.md section 7 on this machine" -ForegroundColor Yellow
Write-Host "(install, launch, app_info data, spaces/non-ASCII paths, uninstall)." -ForegroundColor Yellow
