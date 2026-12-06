param(
    [switch]$NoLaunch,
    [switch]$InstallFFmpeg
)

$ErrorActionPreference = "Stop"
$Root = $PSScriptRoot
Set-Location $Root

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " Fern Story Factory & Viral Reels Studio — Friend Setup" -ForegroundColor Cyan
Write-Host " Workspace: $Root" -ForegroundColor DarkGray
Write-Host "============================================================" -ForegroundColor Cyan

# 1. Locate Python 3.10+
$PyCmd = $null
if (Get-Command py -ErrorAction SilentlyContinue) {
    try { & py -3 --version *> $null; if ($LASTEXITCODE -eq 0) { $PyCmd = @("py", "-3") } } catch {}
}
if (-not $PyCmd -and (Get-Command python -ErrorAction SilentlyContinue)) {
    try { & python --version *> $null; if ($LASTEXITCODE -eq 0) { $PyCmd = @("python") } } catch {}
}
if (-not $PyCmd) {
    Write-Host "[ERROR] Python 3.10+ not found. Install via: winget install Python.Python.3.12" -ForegroundColor Red
    exit 1
}
$pyVer = if ($PyCmd.Count -gt 1) { & $PyCmd[0] $PyCmd[1] --version } else { & $PyCmd[0] --version }
Write-Host "[OK] $pyVer" -ForegroundColor Green

# 2. Locate Node.js & npm
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] Node.js 20+ not found. Install via: winget install OpenJS.NodeJS.LTS" -ForegroundColor Red
    exit 1
}
Write-Host "[OK] Node $(node -v)" -ForegroundColor Green

# 3. Check FFmpeg / FFprobe
$HasFFmpeg = [bool](Get-Command ffmpeg -ErrorAction SilentlyContinue)
$HasFFprobe = [bool](Get-Command ffprobe -ErrorAction SilentlyContinue)
if (-not ($HasFFmpeg -and $HasFFprobe)) {
    if ($InstallFFmpeg -and (Get-Command winget -ErrorAction SilentlyContinue)) {
        Write-Host "[Setup] Installing FFmpeg via winget (Gyan.FFmpeg)..." -ForegroundColor Yellow
        winget install -e --id Gyan.FFmpeg --accept-package-agreements --accept-source-agreements
        $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
    } else {
        Write-Host "[WARN] ffmpeg / ffprobe not on PATH. Audio mixing & QA checks require FFmpeg." -ForegroundColor Yellow
        Write-Host "       Install via: winget install -e --id Gyan.FFmpeg  (then restart terminal)" -ForegroundColor Yellow
    }
} else {
    Write-Host "[OK] FFmpeg & FFprobe found" -ForegroundColor Green
}

# 4. Python Virtual Environment (.venv) + pip requirements
$VenvPy = Join-Path $Root ".venv\Scripts\python.exe"
if (-not (Test-Path $VenvPy)) {
    Write-Host "[Setup] Creating Python virtual environment (.venv)..." -ForegroundColor Yellow
    if ($PyCmd.Count -gt 1) { & $PyCmd[0] $PyCmd[1] -m venv ".venv" } else { & $PyCmd[0] -m venv ".venv" }
}
Write-Host "[Setup] Installing Python packages from requirements.txt..." -ForegroundColor Yellow
& $VenvPy -m pip install --upgrade pip --quiet
& $VenvPy -m pip install -r (Join-Path $Root "requirements.txt")
if ($LASTEXITCODE -ne 0) { throw "pip install failed" }
Write-Host "[OK] Python dependencies ready" -ForegroundColor Green

# 5. Studio (Remotion + React Dashboard) Node packages & build
$StudioDir = Join-Path $Root "studio"
Push-Location $StudioDir
try {
    if (-not (Test-Path (Join-Path $StudioDir "node_modules"))) {
        Write-Host "[Setup] Installing studio/ npm packages..." -ForegroundColor Yellow
        if (Test-Path (Join-Path $StudioDir "package-lock.json")) {
            cmd /c npm.cmd ci
            if ($LASTEXITCODE -ne 0) { cmd /c npm.cmd install }
        } else {
            cmd /c npm.cmd install
        }
    }
    Write-Host "[Setup] Building dashboard production UI (studio/dist-dashboard)..." -ForegroundColor Yellow
    cmd /c npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw "studio build failed" }
} finally {
    Pop-Location
}
Write-Host "[OK] Studio built cleanly" -ForegroundColor Green

# 6. Viral Studio (Legacy 2D Illustrated Engine) Node packages
$ViralDir = Join-Path $Root "viral_studio"
if (Test-Path (Join-Path $ViralDir "package.json")) {
    if (-not (Test-Path (Join-Path $ViralDir "node_modules"))) {
        Write-Host "[Setup] Installing viral_studio/ npm packages..." -ForegroundColor Yellow
        Push-Location $ViralDir
        try {
            if (Test-Path (Join-Path $ViralDir "package-lock.json")) {
                cmd /c npm.cmd ci
                if ($LASTEXITCODE -ne 0) { cmd /c npm.cmd install }
            } else {
                cmd /c npm.cmd install
            }
        } finally {
            Pop-Location
        }
    }
    Write-Host "[OK] viral_studio/ packages ready" -ForegroundColor Green
}

# 7. Ensure .env exists (never overwrite user's existing .env)
$EnvFile = Join-Path $Root ".env"
$EnvEx = Join-Path $Root ".env.example"
if (-not (Test-Path $EnvFile) -and (Test-Path $EnvEx)) {
    Copy-Item $EnvEx $EnvFile
    Write-Host "[OK] Created starter .env from .env.example" -ForegroundColor Green
}

# 8. Relocate any sample paths in vault.json to this machine's folder + ensure SFX bank
$VaultJson = Join-Path $Root "fern_studio\data\vault.json"
if (Test-Path $VaultJson) {
    $env:FERN_TARGET_ROOT = $Root
    & $VenvPy -c "import os, pathlib, re; root = os.environ['FERN_TARGET_ROOT']; vj = pathlib.Path(root) / 'fern_studio' / 'data' / 'vault.json'; txt = vj.read_text(encoding='utf-8'); repl = root.replace('\\', '\\\\'); updated = re.sub(r'[A-Za-z]:\\\\Reels', lambda _: repl, txt, flags=re.IGNORECASE); vj.write_text(updated, encoding='utf-8')"
}

$SfxDir = Join-Path $Root "fern_studio\sfx_bank"
if (-not (Test-Path $SfxDir) -or ((Get-ChildItem $SfxDir -Filter "*.wav" -ErrorAction SilentlyContinue).Count -lt 5)) {
    Write-Host "[Setup] Generating Foley SFX bank WAVs..." -ForegroundColor Yellow
    & $VenvPy (Join-Path $Root "fern_studio\build_sfx_bank.py")
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
Write-Host " Setup Complete! Open http://127.0.0.1:8765" -ForegroundColor Green
Write-Host " Click 'API Keys' in the left sidebar to paste your Gemini / Groq keys." -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green

if (-not $NoLaunch) {
    Start-Process "http://127.0.0.1:8765"
    & $VenvPy -m uvicorn fern_studio.server:app --host 127.0.0.1 --port 8765
}
