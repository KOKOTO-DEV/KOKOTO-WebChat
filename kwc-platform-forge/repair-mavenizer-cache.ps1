# KWC ForgeGradle Mavenizer cache repair.
# Inspect only cached Mavenizer JARs. Remove archives proved structurally invalid.
# Never delete a healthy JAR or treat a locked/unreadable file as corrupt.
# Exit 10 only after a file was removed, which asks the caller for one retry.
param(
    [Parameter(Mandatory=$true)][ValidateNotNullOrEmpty()][string]$GradleUserHome
)
$ErrorActionPreference = 'Stop'
$cacheRoot = Join-Path $GradleUserHome 'caches\minecraftforge\forgegradle\mavenizer\caches\maven\forge'
if (-not (Test-Path -LiteralPath $cacheRoot -PathType Container)) {
    Write-Host '[KWC Forge] Mavenizer cache repair: cache directory does not exist; nothing to repair.'
    exit 0
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
$bad = New-Object 'System.Collections.Generic.List[string]'
$scanIncomplete = $false
$inspected = 0

Get-ChildItem -LiteralPath $cacheRoot -Recurse -File -Filter '*.jar' -ErrorAction SilentlyContinue | ForEach-Object {
    # Capture the FileInfo path BEFORE try/catch: inside catch, $_ is an ErrorRecord.
    $jarPath = $_.FullName
    if ([string]::IsNullOrWhiteSpace($jarPath)) { return }
    $inspected++
    $archive = $null
    try {
        $archive = [System.IO.Compression.ZipFile]::OpenRead($jarPath)
        if ($archive.Entries.Count -eq 0) {
            [void]$bad.Add($jarPath)
            Write-Warning ("Empty ZIP/JAR archive: {0}" -f $jarPath)
        }
    } catch {
        # PowerShell may wrap a .NET InvalidDataException in MethodInvocationException.
        $cause = $_.Exception.GetBaseException()
        if ($cause -is [System.IO.InvalidDataException]) {
            [void]$bad.Add($jarPath)
            Write-Warning ("Invalid ZIP/JAR archive: {0} ({1})" -f $jarPath, $cause.Message)
        } else {
            # IOException can mean another process has the JAR open; do not delete it.
            $scanIncomplete = $true
            Write-Warning ("Cannot verify JAR; keeping it: {0} ({1})" -f $jarPath, $cause.Message)
        }
    } finally {
        if ($null -ne $archive) { $archive.Dispose() }
    }
}

$removed = 0
foreach ($path in $bad) {
    if ([string]::IsNullOrWhiteSpace($path)) { continue }
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { continue }
    Write-Host ("[KWC Forge] Removing corrupt Mavenizer cache JAR: {0}" -f $path)
    try {
        Remove-Item -LiteralPath $path -Force -ErrorAction Stop
        $removed++
    } catch {
        $scanIncomplete = $true
        Write-Warning ("Cannot remove invalid JAR; keeping it: {0} ({1})" -f $path, $_.Exception.Message)
    }
}
Write-Host ("[KWC Forge] Mavenizer cache repair: inspected={0}, invalid={1}, removed={2}." -f $inspected,$bad.Count,$removed)
if ($removed -gt 0) { exit 10 }
if ($scanIncomplete) { exit 2 }
exit 0
