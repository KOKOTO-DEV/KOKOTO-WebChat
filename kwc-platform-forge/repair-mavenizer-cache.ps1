# KWC 파일 안내 / KWC file guide
# ForgeGradle/Mavenizer 공용 캐시에 남은 손상 JAR만 검증·삭제해 중단된 다운로드를 안전하게 복구한다.
# Validates and removes only corrupt JARs from the shared ForgeGradle/Mavenizer cache so interrupted downloads can recover safely.
# 정상 캐시와 전체 Gradle 캐시는 보존하며, 손상 파일을 실제로 제거했을 때만 호출자에게 1회 재시도를 요청한다.
# Healthy cache entries and the wider Gradle cache are preserved; the caller is asked to retry once only when a corrupt file was actually removed.

param(
    [Parameter(Mandatory=$true)][string]$GradleUserHome
)
$ErrorActionPreference = 'Stop'
$cacheRoot = Join-Path $GradleUserHome 'caches\minecraftforge\forgegradle\mavenizer\caches\maven\forge'
if (-not (Test-Path -LiteralPath $cacheRoot)) {
    Write-Host '[KWC Forge] Mavenizer cache repair: cache directory does not exist; nothing to repair.'
    exit 0
}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$bad = @()
Get-ChildItem -LiteralPath $cacheRoot -Recurse -File -Filter '*.jar' -ErrorAction SilentlyContinue | ForEach-Object {
    $archive = $null
    try {
        $archive = [System.IO.Compression.ZipFile]::OpenRead($_.FullName)
        if ($archive.Entries.Count -lt 1) { throw 'archive has no entries' }
    } catch {
        $bad += $_.FullName
    } finally {
        if ($null -ne $archive) { $archive.Dispose() }
    }
}
if ($bad.Count -eq 0) {
    Write-Host '[KWC Forge] Mavenizer cache repair: no corrupt cached JARs found.'
    exit 0
}
foreach ($path in $bad) {
    Write-Host "[KWC Forge] Removing corrupt Mavenizer cache JAR: $path"
    Remove-Item -LiteralPath $path -Force -ErrorAction Stop
}
Write-Host "[KWC Forge] Mavenizer cache repair removed $($bad.Count) corrupt JAR(s)."
# Special exit code tells build-target.bat that a retry is warranted.
exit 10
