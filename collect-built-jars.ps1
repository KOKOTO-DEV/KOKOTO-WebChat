# KWC 파일 안내 / KWC file guide
# 기존 릴리스 JAR을 재빌드하지 않고 검사하여 모은다.
# Collects and validates prebuilt release JARs without rebuilding.

# KWC 5.4.0 / CP3: collect already-built release JARs without rebuilding.
# Passing these per-file checks does not replace full matrix or live-server tests.
[CmdletBinding()]
param(
    [string]$ProjectRoot = $PSScriptRoot
)
$ErrorActionPreference = 'Stop'
# Default to the script folder. Avoid the Windows CMD edge case where
# a quoted argument ending in \ arrives with a stray literal quote.
if ([string]::IsNullOrWhiteSpace($ProjectRoot)) { $ProjectRoot = $PSScriptRoot }
$ProjectRoot = $ProjectRoot.Trim().Trim('"')
try {
    $ProjectRoot = [System.IO.Path]::GetFullPath($ProjectRoot)
} catch {
    throw ("Invalid -ProjectRoot value. Run collect-built-jars.bat from the project folder. Value='{0}'. Detail: {1}" -f $ProjectRoot,$_.Exception.Message)
}
if (-not (Test-Path -LiteralPath $ProjectRoot -PathType Container)) {
    throw ("Project root directory not found: {0}" -f $ProjectRoot)
}
$Version = '5.4.0'
$OutBase = Join-Path $ProjectRoot ('collected-' + $Version)
if (-not (Test-Path -LiteralPath $OutBase -PathType Container)) {
    [void](New-Item -ItemType Directory -Force -Path $OutBase)
}
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$RunDir = Join-Path $OutBase $stamp
$attempt = 1
while (Test-Path -LiteralPath $RunDir) {
    $RunDir = Join-Path $OutBase ('{0}-{1:D2}' -f $stamp, $attempt)
    $attempt++
}
[void](New-Item -ItemType Directory -Path $RunDir)
$Validated = Join-Path $RunDir 'VALIDATED'
$Failed = Join-Path $RunDir 'CHECK_FAILED'
$Logs = Join-Path $RunDir 'logs'
foreach ($dir in @($Validated, $Failed, $Logs)) {
    [void](New-Item -ItemType Directory -Path $dir)
}

$commonVersions = @('1.18.2','1.19.2','1.19.4','1.20.1','1.20.2','1.20.4','1.20.6','1.21.1','1.21.3','1.21.4','1.21.5','1.21.8','1.21.10','1.21.11','26.1.2','26.2','26.3')
$neoVersions = @('1.20.2','1.20.4','1.20.6','1.21.1','1.21.3','1.21.4','1.21.5','1.21.8','1.21.10','1.21.11','26.1.2','26.2','26.3')
$matrix = [ordered]@{
    Bukkit   = @('1.18-26.3')
    Fabric   = $commonVersions
    NeoForge = $neoVersions
    Forge    = $commonVersions
}
$Results = New-Object 'System.Collections.Generic.List[object]'
$ShaLines = New-Object 'System.Collections.Generic.List[string]'
$ps = Join-Path $PSHOME 'powershell.exe'
if (-not (Test-Path -LiteralPath $ps)) { $ps = 'powershell.exe' }

function Get-SourceJar([string]$platform, [string]$mc, [string]$filename) {
    switch ($platform) {
        'Bukkit' { return Join-Path $ProjectRoot ('kwc-platform-bukkit\target\' + $filename) }
        'Fabric' { return Join-Path $ProjectRoot ('kwc-platform-fabric\targets\' + $mc + '\build\libs\' + $filename) }
        'NeoForge' { return Join-Path $ProjectRoot ('kwc-platform-neoforge\targets\' + $mc + '\build\libs\' + $filename) }
        'Forge' { return Join-Path $ProjectRoot ('kwc-platform-forge\targets\' + $mc + '\build\libs\' + $filename) }
    }
}
function Add-Check([System.Collections.Generic.List[object]]$checks, [string]$name, [string]$script, [string[]]$arguments) {
    $checks.Add([pscustomobject]@{ Name=$name; Path=(Join-Path $ProjectRoot $script); Args=$arguments })
}
function Get-Checks([string]$platform, [string]$mc, [string]$jar) {
    $checks = New-Object 'System.Collections.Generic.List[object]'
    if ($platform -eq 'Bukkit') {
        Add-Check $checks 'adapter-packaging' 'validate-adapter-packaging.ps1' @('-JarPath',$jar,'-Platform','Bukkit')
        Add-Check $checks 'archive-runtime' 'validate-archive-runtime-harness.ps1' @('-ProjectRoot',$ProjectRoot,'-JarPath',$jar)
    } else {
        $common = @('-JarPath',$jar,'-Platform',$platform,'-MinecraftVersion',$mc)
        Add-Check $checks 'release-mod-jar' 'validate-release-mod-jar.ps1' $common
        Add-Check $checks 'runtime-dependencies' 'validate-mod-runtime-dependencies.ps1' $common
        if ($platform -eq 'NeoForge') {
            Add-Check $checks 'neoforge-metadata' 'validate-neoforge-metadata.ps1' @('-JarPath',$jar,'-MinecraftVersion',$mc,'-ProjectRoot',$ProjectRoot)
        }
        Add-Check $checks 'adapter-packaging' 'validate-adapter-packaging.ps1' $common
    }
    # Return individual check descriptors, not a single List object.
    # The former returned a list wrapped in a one-element array, making
    # $check.Path and $check.Args resolve to arrays instead of scalars.
    return $checks.ToArray()
}

function New-ZipNoCompression([string]$directory, [string]$archivePath) {
    $files = @(Get-ChildItem -LiteralPath $directory -Filter '*.jar' -File -Recurse | Sort-Object FullName)
    if ($files.Count -eq 0) { return }
    Add-Type -AssemblyName System.IO.Compression
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $archive = [System.IO.Compression.ZipFile]::Open($archivePath, [System.IO.Compression.ZipArchiveMode]::Create)
    try {
        foreach ($file in $files) {
            $relative = $file.FullName.Substring($directory.Length).TrimStart([char]'\',[char]'/').Replace('\','/')
            [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,$file.FullName,$relative,[System.IO.Compression.CompressionLevel]::NoCompression)
        }
    } finally { $archive.Dispose() }
}

Write-Host '[KWC Collector] Collecting previous build outputs without Gradle/Maven...'
Write-Host ('[KWC Collector] Root: ' + $ProjectRoot)
Write-Host ('[KWC Collector] Output: ' + $RunDir)

foreach ($platform in $matrix.Keys) {
    foreach ($mc in $matrix[$platform]) {
        $filename = 'KOKOTO-WebChat-{0}-{1}-{2}.jar' -f $Version,$platform,$mc
        $source = Get-SourceJar $platform $mc $filename
        $status = 'MISSING'
        $reason = ''
        $sha = ''
        $collected = ''
        $modifiedUtc = ''
        $log = ''
        if (Test-Path -LiteralPath $source -PathType Leaf) {
            $modifiedUtc = (Get-Item -LiteralPath $source).LastWriteTimeUtc.ToString('o')
            $log = Join-Path $Logs ('{0}-{1}.txt' -f $platform,$mc)
            $status = 'VALIDATED'
            foreach ($check in (Get-Checks $platform $mc $source)) {
                Add-Content -LiteralPath $log -Encoding UTF8 -Value ('--- {0} ---' -f $check.Name)
                if (-not (Test-Path -LiteralPath $check.Path -PathType Leaf)) {
                    $status = 'CHECK_FAILED'
                    $reason = 'Validator not found: ' + $check.Path
                    break
                }
                # Run the same validators used by validate-release-windows.bat;
                # preserve errors and keep checking subsequent JARs after a failure.
                try {
                    $oldPreference = $ErrorActionPreference
                    $ErrorActionPreference = 'Continue'
                    $checkArgs = [string[]]$check.Args
                    & $ps -NoLogo -NoProfile -ExecutionPolicy Bypass -File $check.Path @checkArgs *>> $log
                    $rc = $LASTEXITCODE
                } catch {
                    $rc = 1
                    Add-Content -LiteralPath $log -Encoding UTF8 -Value $_.Exception.Message
                } finally {
                    $ErrorActionPreference = $oldPreference
                }
                if ($null -eq $rc -or $rc -ne 0) {
                    $status = 'CHECK_FAILED'
                    $reason = ('{0}: exit {1}; see log' -f $check.Name,$rc)
                    break
                }
            }
            $dstRoot = if ($status -eq 'VALIDATED') { $Validated } else { $Failed }
            $platformDir = Join-Path $dstRoot $platform
            if (-not (Test-Path -LiteralPath $platformDir)) { [void](New-Item -ItemType Directory -Path $platformDir) }
            $dst = Join-Path $platformDir $filename
            Copy-Item -LiteralPath $source -Destination $dst -Force
            $sha = (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash.ToLowerInvariant()
            $dstHash = (Get-FileHash -LiteralPath $dst -Algorithm SHA256).Hash.ToLowerInvariant()
            if ($dstHash -cne $sha) { throw ('Copy hash mismatch: ' + $dst) }
            $collected = $dst
            if ($status -eq 'VALIDATED') {
                $ShaLines.Add(('{0}  {1}/{2}' -f $sha,$platform,$filename))
            }
        } else {
            $parent = Split-Path -Parent $source
            if (Test-Path -LiteralPath $parent) {
                $alternates = @(Get-ChildItem -LiteralPath $parent -Filter '*.jar' -File -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Name)
                if ($alternates.Count -gt 0) { $reason = 'Expected release JAR missing. Other JARs in build/libs: ' + ($alternates -join ', ') }
            }
        }
        $Results.Add([pscustomobject]@{
            Platform=$platform; MinecraftVersion=$mc; Status=$status; FileName=$filename;
            SourcePath=$source; SourceLastWriteTimeUtc=$modifiedUtc; CollectedPath=$collected; Sha256=$sha;
            ValidationLog=$log; Reason=$reason
        })
        $icon = switch ($status) { 'VALIDATED' {'PASS'} 'CHECK_FAILED' {'FAIL'} default {'----'} }
        Write-Host ('[{0}] {1,-8} {2,-9} {3}' -f $icon,$platform,$mc,$status)
    }
}

$csv = Join-Path $RunDir 'STATUS.csv'
$Results | Export-Csv -LiteralPath $csv -NoTypeInformation -Encoding UTF8
[System.IO.File]::WriteAllLines((Join-Path $RunDir 'SHA256SUMS-VALIDATED.txt'),$ShaLines,[System.Text.Encoding]::ASCII)
$pass = @($Results | Where-Object { $_.Status -eq 'VALIDATED' }).Count
$fail = @($Results | Where-Object { $_.Status -eq 'CHECK_FAILED' }).Count
$missing = @($Results | Where-Object { $_.Status -eq 'MISSING' }).Count
$summary = @(
    'KWC 5.4.0 build-artifact collection report',
    'This script DOES NOT build or alter source JARs.',
    'Files may be from an earlier build: inspect SourceLastWriteTimeUtc in STATUS.csv.',
    ('Validated: {0}/48' -f $pass),
    ('Check failed: {0}/48' -f $fail),
    ('Missing: {0}/48' -f $missing),
    '',
    'VALIDATED: passed per-JAR packaging/metadata validators (not a full release test).',
    'CHECK_FAILED: collected only for inspection; DO NOT DEPLOY.',
    'MISSING: expected 5.4.0 release filename not found in its exact build output path.',
    'Review STATUS.csv and logs for individual results.',
    'Live Minecraft server tests and the full release regression suite have not been performed by this collector.',
    'In a partial matrix, do not call the collection a passed release.',
    '',
    ('Output: ' + $RunDir)
)
[System.IO.File]::WriteAllLines((Join-Path $RunDir 'README-STATUS.txt'),$summary,[System.Text.Encoding]::UTF8)
New-ZipNoCompression $Validated (Join-Path $RunDir 'VALIDATED-JARS.zip')
New-ZipNoCompression $Failed (Join-Path $RunDir 'CHECK_FAILED-DO-NOT-DEPLOY.zip')
Write-Host ''
Write-Host ('[KWC Collector] VALIDATED={0}, CHECK_FAILED={1}, MISSING={2}, total=48' -f $pass,$fail,$missing)
Write-Host ('[KWC Collector] Details: ' + $csv)
Write-Host ('[KWC Collector] Folder: ' + $RunDir)
if ($fail -gt 0 -or $missing -gt 0) {
    Write-Warning 'Incomplete matrix. Only individually validated JARs are placed in VALIDATED; review the rest.'
    exit 1
}
exit 0
