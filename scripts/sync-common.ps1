Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function Get-RepoRoot {
    return (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
}

function Get-ComposeFile {
    return Join-Path (Get-RepoRoot) "docker\docker-compose.yml"
}

function Get-EnvFile {
    return Join-Path (Get-RepoRoot) ".env"
}

function Get-SyncStateDir {
    $dir = Join-Path (Get-RepoRoot) ".sync-state"
    if (-not (Test-Path $dir)) {
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
    }
    return $dir
}

function Read-DotEnv {
    $envPath = Get-EnvFile
    if (-not (Test-Path $envPath)) {
        throw "No se encontro el archivo .env en la raiz del proyecto. Crea .env a partir de .env.example."
    }

    $values = @{}
    foreach ($rawLine in [System.IO.File]::ReadAllLines($envPath)) {
        $line = $rawLine.Trim()
        if ([string]::IsNullOrWhiteSpace($line) -or $line.StartsWith("#")) {
            continue
        }
        $eqIndex = $line.IndexOf("=")
        if ($eqIndex -lt 1) {
            continue
        }
        $key = $line.Substring(0, $eqIndex).Trim()
        $val = $line.Substring($eqIndex + 1).Trim()
        if ($val.Length -ge 2) {
            if (($val.StartsWith("'") -and $val.EndsWith("'")) -or ($val.StartsWith('"') -and $val.EndsWith('"'))) {
                $val = $val.Substring(1, $val.Length - 2)
            }
        }
        $values[$key] = $val
    }

    foreach ($required in @("POSTGRES_USER", "POSTGRES_DB", "MINIO_ROOT_USER", "MINIO_ROOT_PASSWORD", "MINIO_BUCKET")) {
        if (-not $values.ContainsKey($required) -or [string]::IsNullOrWhiteSpace($values[$required])) {
            throw "Falta la variable obligatoria $required en .env."
        }
    }

    if (-not $values.ContainsKey("GDRIVE_RCLONE_REMOTE") -or [string]::IsNullOrWhiteSpace($values["GDRIVE_RCLONE_REMOTE"])) {
        $values["GDRIVE_RCLONE_REMOTE"] = "gdrive"
    }
    if (-not $values.ContainsKey("GDRIVE_BACKUP_FOLDER") -or [string]::IsNullOrWhiteSpace($values["GDRIVE_BACKUP_FOLDER"])) {
        $values["GDRIVE_BACKUP_FOLDER"] = "CrimsonArchive-Backups"
    }

    return $values
}

function Get-RemoteBasePath {
    param([hashtable]$Config)
    $remote = $Config["GDRIVE_RCLONE_REMOTE"].TrimEnd(":")
    $folder = $Config["GDRIVE_BACKUP_FOLDER"].Trim("/")
    return "${remote}:${folder}"
}

function Assert-DockerAvailable {
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        throw "Docker no esta instalado o no se encuentra en PATH."
    }
    $prevPref = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        & docker info *> $null
        $code = $LASTEXITCODE
    }
    finally {
        $ErrorActionPreference = $prevPref
    }
    if ($code -ne 0) {
        throw "Docker Desktop no esta en ejecucion. Abre Docker Desktop y vuelve a intentarlo."
    }
}

function Initialize-Rclone {
    param([hashtable]$Config)

    if (-not (Get-Command rclone -ErrorAction SilentlyContinue)) {
        # Refresh PATH from Windows registry so newly installed winget binaries are found.
        $userPath = [Environment]::GetEnvironmentVariable("Path", "User")
        $machinePath = [Environment]::GetEnvironmentVariable("Path", "Machine")
        $env:Path = "$userPath;$machinePath"
    }

    if (-not (Get-Command rclone -ErrorAction SilentlyContinue)) {
        throw "rclone no esta instalado. Instalalo con: winget install Rclone.Rclone"
    }

    $remoteName = $Config["GDRIVE_RCLONE_REMOTE"].TrimEnd(":") + ":"
    $remotes = & rclone listremotes 2>&1
    if ($LASTEXITCODE -ne 0) {
        throw "No se pudo consultar la configuracion de rclone: $remotes"
    }
    if ($remotes -notcontains $remoteName) {
        throw "El remoto '$remoteName' no existe en rclone. Configuralo primero con 'rclone config'."
    }
}

function Invoke-Compose {
    param([string[]]$Arguments)
    $composeFile = Get-ComposeFile
    $envFile = Get-EnvFile
    & docker compose --env-file $envFile -f $composeFile @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "Error ejecutando docker compose $($Arguments -join ' ')."
    }
}

function Test-ServiceRunning {
    param([string]$ServiceName)
    $composeFile = Get-ComposeFile
    $envFile = Get-EnvFile
    $prevPref = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        $containerId = (& docker compose --env-file $envFile -f $composeFile ps -q $ServiceName 2>$null | Out-String).Trim()
        if ([string]::IsNullOrWhiteSpace($containerId)) {
            return $false
        }
        $state = (& docker inspect -f "{{.State.Running}}" $containerId 2>$null | Out-String).Trim()
        return ($state -eq "true")
    }
    finally {
        $ErrorActionPreference = $prevPref
        $global:LASTEXITCODE = 0
    }
}

function Wait-ServiceHealthy {
    param(
        [string]$ServiceName,
        [int]$TimeoutSeconds = 90
    )

    $composeFile = Get-ComposeFile
    $envFile = Get-EnvFile
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)

    while ((Get-Date) -lt $deadline) {
        $prevPref = $ErrorActionPreference
        $ErrorActionPreference = "Continue"
        try {
            $containerId = (& docker compose --env-file $envFile -f $composeFile ps -q $ServiceName 2>$null | Out-String).Trim()
            if (-not [string]::IsNullOrWhiteSpace($containerId)) {
                $health = (& docker inspect -f "{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}" $containerId 2>$null | Out-String).Trim()
                if ($health -eq "healthy" -or $health -eq "running") {
                    return
                }
            }
        }
        finally {
            $ErrorActionPreference = $prevPref
            $global:LASTEXITCODE = 0
        }
        Start-Sleep -Seconds 2
    }

    throw "El servicio '$ServiceName' no estuvo listo dentro de $TimeoutSeconds segundos."
}

function Get-Sha256String {
    param([string]$Text)
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($Text)
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try {
        $hashBytes = $sha.ComputeHash($bytes)
        return ([System.BitConverter]::ToString($hashBytes) -replace "-", "").ToLowerInvariant()
    }
    finally {
        $sha.Dispose()
    }
}

function Get-MediaDirectoryHash {
    param([string]$MediaDir)

    if (-not (Test-Path $MediaDir)) {
        return @{ Hash = "empty"; FileCount = 0 }
    }

    $rootFull = (Resolve-Path $MediaDir).Path.TrimEnd("\")
    $files = @(Get-ChildItem -Path $rootFull -File -Recurse | Sort-Object FullName)
    if ($files.Count -eq 0) {
        return @{ Hash = "empty"; FileCount = 0 }
    }

    $lines = New-Object System.Collections.Generic.List[string]
    foreach ($file in $files) {
        $relPath = $file.FullName.Substring($rootFull.Length + 1).Replace("\", "/")
        $fileHash = (Get-FileHash -Path $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
        $lines.Add("${relPath}:${fileHash}")
    }

    return @{
        Hash      = Get-Sha256String ($lines -join "`n")
        FileCount = $files.Count
    }
}

function Export-LocalSnapshot {
    param(
        [hashtable]$Config,
        [string]$TargetDir
    )

    if (Test-Path $TargetDir) {
        Remove-Item -Path $TargetDir -Recurse -Force
    }
    $mediaDir = Join-Path $TargetDir "media"
    New-Item -ItemType Directory -Path $mediaDir -Force | Out-Null

    $composeFile = Get-ComposeFile
    $envFile = Get-EnvFile
    $dbPath = Join-Path $TargetDir "db.sql"
    $pgUser = $Config["POSTGRES_USER"]
    $pgDb = $Config["POSTGRES_DB"]

    # Export inside the container and copy as raw UTF-8 bytes to avoid PowerShell encoding conversion.
    & docker compose --env-file $envFile -f $composeFile exec -T postgres pg_dump -U $pgUser -d $pgDb --clean --if-exists --no-owner --no-privileges --restrict-key=crimsonsync -f /tmp/crimson_sync_dump.sql
    if ($LASTEXITCODE -ne 0) {
        throw "Fallo al exportar PostgreSQL con pg_dump."
    }

    try {
        & docker compose --env-file $envFile -f $composeFile cp postgres:/tmp/crimson_sync_dump.sql $dbPath
        if ($LASTEXITCODE -ne 0) {
            throw "Fallo al copiar el dump de PostgreSQL desde el contenedor."
        }
    }
    finally {
        & docker compose --env-file $envFile -f $composeFile exec -T postgres rm -f /tmp/crimson_sync_dump.sql *> $null
    }

    $mcExportLines = @(
        "set -e",
        'mc alias set local http://minio:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" >/dev/null',
        'mc mb --ignore-existing "local/$MINIO_BUCKET" >/dev/null',
        'mc mirror --overwrite --remove "local/$MINIO_BUCKET" /backup/media >/dev/null'
    )
    $mcScriptPath = Join-Path $TargetDir "mc-export.sh"
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($mcScriptPath, (($mcExportLines -join "`n") + "`n"), $utf8NoBom)

    try {
        & docker compose --env-file $envFile -f $composeFile run --rm -T --no-deps -v "${TargetDir}:/backup" --entrypoint /bin/sh minio-init /backup/mc-export.sh
        if ($LASTEXITCODE -ne 0) {
            throw "Fallo al exportar el bucket de MinIO."
        }
    }
    finally {
        Remove-Item -Path $mcScriptPath -Force -ErrorAction SilentlyContinue
    }

    $dbHash = (Get-FileHash -Path $dbPath -Algorithm SHA256).Hash.ToLowerInvariant()
    $mediaInfo = Get-MediaDirectoryHash -MediaDir $mediaDir
    $combinedHash = Get-Sha256String "${dbHash}|$($mediaInfo.Hash)"

    return [PSCustomObject]@{
        db_sha256        = $dbHash
        media_sha256     = $mediaInfo.Hash
        combined_sha256  = $combinedHash
        media_file_count = $mediaInfo.FileCount
        stage_dir        = $TargetDir
    }
}

function Import-LocalSnapshot {
    param(
        [hashtable]$Config,
        [string]$SourceDir
    )

    $dbPath = Join-Path $SourceDir "db.sql"
    $mediaDir = Join-Path $SourceDir "media"
    if (-not (Test-Path $dbPath)) {
        throw "No se encontro db.sql en el respaldo descargado."
    }
    if (-not (Test-Path $mediaDir)) {
        New-Item -ItemType Directory -Path $mediaDir -Force | Out-Null
    }

    $composeFile = Get-ComposeFile
    $envFile = Get-EnvFile
    $pgUser = $Config["POSTGRES_USER"]
    $pgDb = $Config["POSTGRES_DB"]

    $emergencyDir = Join-Path (Get-SyncStateDir) "emergency-backup"
    Write-Host "[sync] Guardando respaldo local de seguridad en .sync-state/emergency-backup..."
    Export-LocalSnapshot -Config $Config -TargetDir $emergencyDir | Out-Null

    $backendWasRunning = Test-ServiceRunning -ServiceName "backend"
    if ($backendWasRunning) {
        Write-Host "[sync] Pausando backend brevemente para restaurar PostgreSQL sin bloqueos..."
        Invoke-Compose -Arguments @("stop", "backend")
    }

    try {
        & docker compose --env-file $envFile -f $composeFile cp $dbPath postgres:/tmp/crimson_sync_restore.sql
        if ($LASTEXITCODE -ne 0) {
            throw "Fallo al copiar db.sql hacia el contenedor postgres."
        }

        try {
            Write-Host "[sync] Restaurando base de datos PostgreSQL..."
            & docker compose --env-file $envFile -f $composeFile exec -T postgres psql -U $pgUser -d $pgDb -v ON_ERROR_STOP=1 -f /tmp/crimson_sync_restore.sql *> $null
            if ($LASTEXITCODE -ne 0) {
                throw "Fallo al restaurar db.sql en PostgreSQL."
            }
        }
        finally {
            & docker compose --env-file $envFile -f $composeFile exec -T postgres rm -f /tmp/crimson_sync_restore.sql *> $null
        }

        Write-Host "[sync] Restaurando archivos multimedia en MinIO..."
        $mcImportLines = @(
            "set -e",
            'mc alias set local http://minio:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" >/dev/null',
            'mc mb --ignore-existing "local/$MINIO_BUCKET" >/dev/null',
            'mc anonymous set download "local/$MINIO_BUCKET" >/dev/null',
            'mc mirror --overwrite --remove /backup/media "local/$MINIO_BUCKET" >/dev/null'
        )
        $mcScriptPath = Join-Path $SourceDir "mc-import.sh"
        $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
        [System.IO.File]::WriteAllText($mcScriptPath, (($mcImportLines -join "`n") + "`n"), $utf8NoBom)

        try {
            & docker compose --env-file $envFile -f $composeFile run --rm -T --no-deps -v "${SourceDir}:/backup" --entrypoint /bin/sh minio-init /backup/mc-import.sh
            if ($LASTEXITCODE -ne 0) {
                throw "Fallo al restaurar el bucket de MinIO."
            }
        }
        finally {
            Remove-Item -Path $mcScriptPath -Force -ErrorAction SilentlyContinue
        }
    }
    finally {
        if ($backendWasRunning) {
            Write-Host "[sync] Reanudando backend..."
            Invoke-Compose -Arguments @("start", "backend")
            Wait-ServiceHealthy -ServiceName "backend" -TimeoutSeconds 60
        }
    }
}

function Get-LocalManifestPath {
    return Join-Path (Get-SyncStateDir) "manifest.local.json"
}

function Read-LocalManifest {
    $path = Get-LocalManifestPath
    if (-not (Test-Path $path)) {
        return $null
    }
    $content = [System.IO.File]::ReadAllText($path, [System.Text.Encoding]::UTF8)
    if ([string]::IsNullOrWhiteSpace($content)) {
        return $null
    }
    return ($content | ConvertFrom-Json)
}

function Write-LocalManifest {
    param([object]$Manifest)
    $path = Get-LocalManifestPath
    $json = $Manifest | ConvertTo-Json -Depth 5
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($path, $json, $utf8NoBom)
}

function Get-RemoteManifest {
    param([hashtable]$Config)
    $remoteBase = Get-RemoteBasePath -Config $Config
    $manifestRemote = "${remoteBase}/latest/manifest.json"
    $prevPref = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        $raw = (& rclone cat $manifestRemote 2>$null | Out-String).Trim()
        $exitCode = $LASTEXITCODE
    }
    finally {
        $ErrorActionPreference = $prevPref
        $global:LASTEXITCODE = 0
    }
    if ($exitCode -ne 0 -or [string]::IsNullOrWhiteSpace($raw)) {
        return $null
    }
    return ($raw | ConvertFrom-Json)
}

function Confirm-Overwrite {
    param(
        [string]$PromptMessage,
        [switch]$Force
    )
    if ($Force) {
        return $true
    }
    $answer = Read-Host "$PromptMessage [s/N]"
    return ($answer -match "^(s|si|y|yes)$")
}

function Remove-TempDir {
    param([string]$Path)
    if (-not [string]::IsNullOrWhiteSpace($Path) -and (Test-Path $Path)) {
        Remove-Item -Path $Path -Recurse -Force -ErrorAction SilentlyContinue
    }
}
