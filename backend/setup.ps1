param([switch]$RunTests)

$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    $env:PYTHONUTF8 = '1'
    $pythonExe = Join-Path $PSScriptRoot '.venv\Scripts\python.exe'
    if (-not (Test-Path -LiteralPath $pythonExe)) {
        python -m venv .venv
        if ($LASTEXITCODE -ne 0) { throw 'Could not create Python virtual environment.' }
    }

    # Keep existing configuration. Generate a private JWT key for a fresh local setup.
    if (-not (Test-Path -LiteralPath '.env')) {
        @'
from pathlib import Path
import secrets

content = Path('.env.example').read_text(encoding='utf-8')
content = content.replace('super-secret-key-change-this-in-production-use-openssl-rand-hex-32', secrets.token_hex(32))
content = content.replace('remote,precomputed,yolo,mock', 'mock')
content = content.replace('http://localhost:3000,http://127.0.0.1:3000,http://103.75.182.246', 'http://localhost:3000,http://127.0.0.1:3000')
Path('.env').write_text(content, encoding='utf-8')
'@ | & $pythonExe -
        if ($LASTEXITCODE -ne 0) { throw 'Could not create backend/.env.' }
    }

    # Starlette's TestClient used by FastAPI 0.110 passes app= to httpx.Client.
    # HTTPX 0.28 removed that argument; constrain it for this local environment.
    & $pythonExe -m pip install -r requirements.txt -c constraints-local.txt imageio-ffmpeg
    if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed. Check network access to PyPI, then rerun setup.ps1.' }

    & $pythonExe -m pip check
    if ($LASTEXITCODE -ne 0) { throw 'Dependency compatibility check failed.' }

    @'
from pathlib import Path
import re
import imageio_ffmpeg

path = Path('.env')
content = path.read_text(encoding='utf-8-sig')
if not re.search(r'^FFMPEG_BINARY=', content, re.M):
    binary = Path(imageio_ffmpeg.get_ffmpeg_exe()).as_posix()
    path.write_text(content.rstrip() + '\nFFMPEG_BINARY="' + binary + '"\n', encoding='utf-8')
'@ | & $pythonExe -
    if ($LASTEXITCODE -ne 0) { throw 'FFmpeg configuration failed.' }

    & $pythonExe seed_data.py
    if ($LASTEXITCODE -ne 0) { throw 'Database seeding failed.' }

    if ($RunTests) {
        & $pythonExe -m pytest tests -q
        if ($LASTEXITCODE -ne 0) { throw 'Backend tests failed.' }
    }

    Write-Host 'Backend setup complete. Start with: .\run.ps1'
    Write-Host 'Demo users: admin / coach_hoang / student_nam; password: Password123'
} finally {
    Pop-Location
}
