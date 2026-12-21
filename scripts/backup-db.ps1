<#
.SYNOPSIS
  Back up Securiq's primary Supabase PostgreSQL database locally and optionally sync to Neon.

.USAGE
  $env:PRIMARY_DATABASE_URL = "postgresql://..."
  $env:SECONDARY_DATABASE_URL = "postgresql://..."   # optional
  .\scripts\backup-db.ps1
#>

$ErrorActionPreference = "Stop"

if (-not $env:PRIMARY_DATABASE_URL) {
  throw "Set `$env:PRIMARY_DATABASE_URL first (Supabase Session/Direct Postgres URI)."
}

if (-not (Get-Command pg_dump -ErrorAction SilentlyContinue)) {
  throw "pg_dump not found. Install PostgreSQL client tools first (winget install PostgreSQL.PostgreSQL)."
}

$backupDir = Join-Path $PSScriptRoot "..\backups"
New-Item -ItemType Directory -Force -Path $backupDir | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$dumpFile = Join-Path $backupDir "securiq-public-$timestamp.dump"

Write-Host "Dumping public schema from PRIMARY_DATABASE_URL..."
pg_dump $env:PRIMARY_DATABASE_URL `
  --schema=public `
  --format=custom `
  --no-owner `
  --no-acl `
  --clean `
  --if-exists `
  --file=$dumpFile

if ($LASTEXITCODE -ne 0) {
  throw "pg_dump failed with exit code $LASTEXITCODE"
}

Write-Host "Backup saved to: $dumpFile"

if ($env:SECONDARY_DATABASE_URL) {
  if (-not (Get-Command pg_restore -ErrorAction SilentlyContinue)) {
    throw "pg_restore not found. Install PostgreSQL client tools first."
  }
  Write-Host "Restoring snapshot to SECONDARY_DATABASE_URL (Neon)..."
  pg_restore `
    --dbname=$env:SECONDARY_DATABASE_URL `
    --no-owner `
    --no-acl `
    --clean `
    --if-exists `
    $dumpFile
  Write-Host "Secondary DB (Neon) sync completed."
} else {
  Write-Host "SECONDARY_DATABASE_URL not set; skipped Neon sync."
}
