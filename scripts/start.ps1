param(
    [switch]$Build,
    [switch]$SkipSync,
    [switch]$ForceSync
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

. (Join-Path $PSScriptRoot "sync-common.ps1")

Read-DotEnv | Out-Null
Assert-DockerAvailable

Write-Host "[start] Levantando servicios de datos (postgres y minio)..."
Invoke-Compose -Arguments @("up", "-d", "postgres", "minio", "minio-init")
Wait-ServiceHealthy -ServiceName "postgres" -TimeoutSeconds 90
Wait-ServiceHealthy -ServiceName "minio" -TimeoutSeconds 90

if (-not $SkipSync) {
    $pullScript = Join-Path $PSScriptRoot "sync-pull.ps1"
    if ($ForceSync) {
        & $pullScript -Force
    }
    else {
        & $pullScript
    }
    if ($LASTEXITCODE -ne 0 -and $LASTEXITCODE -ne 2) {
        throw "Fallo durante sync-pull (codigo $LASTEXITCODE)."
    }
}

Write-Host "[start] Levantando backend y frontend..."
if ($Build) {
    Invoke-Compose -Arguments @("up", "-d", "--build")
}
else {
    Invoke-Compose -Arguments @("up", "-d")
}

Wait-ServiceHealthy -ServiceName "backend" -TimeoutSeconds 90
Wait-ServiceHealthy -ServiceName "frontend" -TimeoutSeconds 90

Write-Host "[start] Crimson Archive esta listo:"
Write-Host "  - CV:        http://localhost:3000"
Write-Host "  - Portfolio: http://localhost:3000/portfolio"
Write-Host "  - API Docs:  http://localhost:8000/docs"
Write-Host "  - MinIO:     http://localhost:9001"
