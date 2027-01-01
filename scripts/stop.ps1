param(
    [switch]$SkipSync,
    [switch]$ForceSync
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

. (Join-Path $PSScriptRoot "sync-common.ps1")

Read-DotEnv | Out-Null
Assert-DockerAvailable

$postgresRunning = Test-ServiceRunning -ServiceName "postgres"
$minioRunning = Test-ServiceRunning -ServiceName "minio"

if (-not $SkipSync) {
    if ($postgresRunning -and $minioRunning) {
        $pushScript = Join-Path $PSScriptRoot "sync-push.ps1"
        if ($ForceSync) {
            & $pushScript -Force
        }
        else {
            & $pushScript
        }

        if ($LASTEXITCODE -ne 0) {
            Write-Host "[stop] La subida a Google Drive no se completo."
            if (-not (Confirm-Overwrite -PromptMessage "Deseas detener Docker de todos modos SIN subir cambios?")) {
                Write-Host "[stop] Contenedores mantenidos en ejecucion para que revises el conflicto."
                exit 1
            }
        }
    }
    else {
        Write-Host "[stop] Los contenedores de datos no estaban activos; se omite el respaldo."
    }
}

Write-Host "[stop] Deteniendo contenedores de Crimson Archive..."
Invoke-Compose -Arguments @("stop")
Write-Host "[stop] Entorno detenido correctamente."
