param(
    [switch]$Force
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

. (Join-Path $PSScriptRoot "sync-common.ps1")

$config = Read-DotEnv
Assert-DockerAvailable
Initialize-Rclone -Config $config

if (-not (Test-ServiceRunning -ServiceName "postgres") -or -not (Test-ServiceRunning -ServiceName "minio")) {
    throw "Los contenedores 'postgres' y 'minio' deben estar en ejecucion. Usa .\scripts\start.cmd para levantarlos."
}

$remoteBase = Get-RemoteBasePath -Config $config
Write-Host "[sync-pull] Consultando Google Drive ($remoteBase)..."
$remoteManifest = Get-RemoteManifest -Config $config

if ($null -eq $remoteManifest) {
    Write-Host "[sync-pull] No existe ningun respaldo en Google Drive todavia. Usa .\scripts\sync-push.cmd o .\scripts\stop.cmd para subir el primero."
    exit 0
}

$tmpRoot = Join-Path (Get-SyncStateDir) "tmp"
$localStage = Join-Path $tmpRoot "pull-local-check"
$downloadStage = Join-Path $tmpRoot "pull-remote-download"

try {
    Write-Host "[sync-pull] Verificando estado local (PostgreSQL + MinIO)..."
    $localSnapshot = Export-LocalSnapshot -Config $config -TargetDir $localStage
    $baseManifest = Read-LocalManifest

    if ($localSnapshot.combined_sha256 -eq $remoteManifest.combined_sha256) {
        Write-LocalManifest -Manifest $remoteManifest
        Write-Host "[sync-pull] Sin cambios: tu copia local ya esta al dia con Google Drive ($($remoteManifest.updated_at_utc))."
        exit 0
    }

    $needsConfirmation = $false
    $promptMessage = ""

    if ($null -eq $baseManifest) {
        $needsConfirmation = $true
        Write-Host "[sync-pull] Esta PC no tiene registro de sincronizacion previo."
        Write-Host "[sync-pull] Google Drive tiene un respaldo del $($remoteManifest.updated_at_utc) (equipo: $($remoteManifest.source_host), archivos media: $($remoteManifest.media_file_count))."
        $promptMessage = "Deseas descargar y reemplazar tu PostgreSQL y MinIO locales con el respaldo de Google Drive?"
    }
    elseif ($localSnapshot.combined_sha256 -ne $baseManifest.combined_sha256) {
        $needsConfirmation = $true
        Write-Host "[sync-pull] CONFLICTO DETECTADO:"
        Write-Host "  - Tu copia local tiene cambios sin subir desde la ultima sincronizacion."
        Write-Host "  - Google Drive tiene una version distinta ($($remoteManifest.updated_at_utc), equipo: $($remoteManifest.source_host))."
        Write-Host "  - Se guardara una copia local de emergencia en .sync-state/emergency-backup antes de restaurar."
        $promptMessage = "Deseas sobrescribir tus cambios locales con la version de Google Drive?"
    }

    if ($needsConfirmation) {
        if (-not (Confirm-Overwrite -PromptMessage $promptMessage -Force:$Force)) {
            Write-Host "[sync-pull] Operacion cancelada por el usuario. No se modifico nada localmente."
            exit 2
        }
    }

    if (Test-Path $downloadStage) {
        Remove-Item -Path $downloadStage -Recurse -Force
    }
    New-Item -ItemType Directory -Path (Join-Path $downloadStage "media") -Force | Out-Null

    Write-Host "[sync-pull] Descargando respaldo desde Google Drive..."
    & rclone copyto "${remoteBase}/latest/db.sql" (Join-Path $downloadStage "db.sql")
    if ($LASTEXITCODE -ne 0) {
        throw "Fallo al descargar latest/db.sql desde Google Drive."
    }

    & rclone sync "${remoteBase}/latest/media" (Join-Path $downloadStage "media")
    if ($LASTEXITCODE -ne 0) {
        throw "Fallo al descargar latest/media desde Google Drive."
    }

    $downloadedDbHash = (Get-FileHash -Path (Join-Path $downloadStage "db.sql") -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($downloadedDbHash -ne $remoteManifest.db_sha256) {
        throw "El checksum de db.sql descargado no coincide con manifest.json. Restauracion abortada por seguridad."
    }

    Import-LocalSnapshot -Config $config -SourceDir $downloadStage
    Write-LocalManifest -Manifest $remoteManifest
    Write-Host "[sync-pull] Sincronizacion completada desde Google Drive ($($remoteManifest.updated_at_utc), equipo origen: $($remoteManifest.source_host))."
    exit 0
}
finally {
    Remove-TempDir -Path $localStage
    Remove-TempDir -Path $downloadStage
}
