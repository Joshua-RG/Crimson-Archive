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
    throw "Los contenedores 'postgres' y 'minio' deben estar en ejecucion para exportar el respaldo."
}

$remoteBase = Get-RemoteBasePath -Config $config
$tmpRoot = Join-Path (Get-SyncStateDir) "tmp"
$pushStage = Join-Path $tmpRoot "push-local-export"

try {
    Write-Host "[sync-push] Generando snapshot local (PostgreSQL + MinIO)..."
    $localSnapshot = Export-LocalSnapshot -Config $config -TargetDir $pushStage
    $baseManifest = Read-LocalManifest

    Write-Host "[sync-push] Verificando estado actual en Google Drive ($remoteBase)..."
    $remoteManifest = Get-RemoteManifest -Config $config

    if ($null -ne $remoteManifest -and $localSnapshot.combined_sha256 -eq $remoteManifest.combined_sha256) {
        Write-LocalManifest -Manifest $remoteManifest
        Write-Host "[sync-push] Sin cambios locales respecto a Google Drive. No es necesario subir nada."
        exit 0
    }

    if ($null -ne $remoteManifest) {
        $remoteChangedSinceLastSync = ($null -eq $baseManifest) -or ($remoteManifest.combined_sha256 -ne $baseManifest.combined_sha256)
        if ($remoteChangedSinceLastSync) {
            Write-Host "[sync-push] CONFLICTO DETECTADO:"
            Write-Host "  - Google Drive tiene una version que no fue descargada en esta PC."
            Write-Host "  - Version en Drive: $($remoteManifest.updated_at_utc) (equipo: $($remoteManifest.source_host), archivos media: $($remoteManifest.media_file_count))."
            Write-Host "  - Si continuas, la version actual de Drive se respaldara en 'previous/' y 'latest/' se reemplazara con tu copia local."
            if (-not (Confirm-Overwrite -PromptMessage "Deseas sobrescribir Google Drive con tu copia local?" -Force:$Force)) {
                Write-Host "[sync-push] Subida cancelada por el usuario. No se modifico Google Drive."
                exit 2
            }
        }
    }

    & rclone mkdir $remoteBase
    if ($LASTEXITCODE -ne 0) {
        throw "No se pudo asegurar la carpeta remota $remoteBase en Google Drive."
    }

    if ($null -ne $remoteManifest) {
        Write-Host "[sync-push] Guardando copia de la version anterior en previous/..."
        & rclone sync "${remoteBase}/latest" "${remoteBase}/previous"
        if ($LASTEXITCODE -ne 0) {
            throw "Fallo al rotar latest/ hacia previous/ en Google Drive."
        }
    }

    Write-Host "[sync-push] Subiendo PostgreSQL y archivos MinIO hacia latest/..."
    & rclone copyto (Join-Path $pushStage "db.sql") "${remoteBase}/latest/db.sql"
    if ($LASTEXITCODE -ne 0) {
        throw "Fallo al subir db.sql a Google Drive."
    }

    & rclone sync (Join-Path $pushStage "media") "${remoteBase}/latest/media"
    if ($LASTEXITCODE -ne 0) {
        throw "Fallo al sincronizar media/ con Google Drive."
    }

    $newManifest = [PSCustomObject]@{
        schema_version   = 1
        updated_at_utc   = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
        source_host      = $env:COMPUTERNAME
        db_sha256        = $localSnapshot.db_sha256
        media_sha256     = $localSnapshot.media_sha256
        combined_sha256  = $localSnapshot.combined_sha256
        media_file_count = $localSnapshot.media_file_count
    }

    $manifestStagePath = Join-Path $pushStage "manifest.json"
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($manifestStagePath, ($newManifest | ConvertTo-Json -Depth 5), $utf8NoBom)

    # Upload manifest last so it acts as the commit marker for the new snapshot.
    & rclone copyto $manifestStagePath "${remoteBase}/latest/manifest.json"
    if ($LASTEXITCODE -ne 0) {
        throw "Fallo al subir manifest.json a Google Drive."
    }

    Write-LocalManifest -Manifest $newManifest
    Write-Host "[sync-push] Respaldo subido correctamente ($($newManifest.updated_at_utc), archivos media: $($newManifest.media_file_count))."
    exit 0
}
finally {
    Remove-TempDir -Path $pushStage
}
