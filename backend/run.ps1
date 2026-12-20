param([ValidateRange(1, 65535)][int]$Port = 8000)

$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    $env:PYTHONUTF8 = '1'
    $pythonExe = Join-Path $PSScriptRoot '.venv\Scripts\python.exe'
    if (-not (Test-Path -LiteralPath $pythonExe)) {
        throw 'Run .\setup.ps1 first to install the backend.'
    }
    & $pythonExe -c 'import fastapi, uvicorn, sqlalchemy, pydantic_settings'
    if ($LASTEXITCODE -ne 0) { throw 'Dependencies are missing. Run .\setup.ps1 first.' }

    Write-Host "Swagger: http://localhost:$Port/docs"
    & $pythonExe -m uvicorn main:app --reload --host 127.0.0.1 --port $Port
    if ($LASTEXITCODE -ne 0) { throw 'Backend server exited with an error.' }
} finally {
    Pop-Location
}
