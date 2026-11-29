# KWC Forge Mavenizer repair regression test (Windows PowerShell 5.1).
# Uses a disposable fake Gradle cache; never touches the real build cache.
$ErrorActionPreference = 'Stop'
$root = Join-Path ([System.IO.Path]::GetTempPath()) ('kwc-mavenizer-test-' + [guid]::NewGuid().ToString('N'))
$cache = Join-Path $root 'caches\minecraftforge\forgegradle\mavenizer\caches\maven\forge'
$sample = Join-Path $root 'sample'
$valid = Join-Path $cache 'valid.jar'
$invalid = Join-Path $cache 'invalid.jar'
$repair = Join-Path $PSScriptRoot '..\kwc-platform-forge\repair-mavenizer-cache.ps1'
$ps = Join-Path $PSHOME 'powershell.exe'
try {
    [void](New-Item -ItemType Directory -Force -Path $cache)
    [void](New-Item -ItemType Directory -Force -Path $sample)
    [System.IO.File]::WriteAllText((Join-Path $sample 'example.txt'), 'healthy archive')
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [System.IO.Compression.ZipFile]::CreateFromDirectory($sample, $valid)
    [System.IO.File]::WriteAllBytes($invalid, [byte[]](0,1,2,3,4,5,6,7))

    & $ps -NoLogo -NoProfile -ExecutionPolicy Bypass -File $repair -GradleUserHome $root
    $first = $LASTEXITCODE
    if ($first -ne 10) { throw ('First repair exit expected 10, got ' + $first) }
    if (-not (Test-Path -LiteralPath $valid -PathType Leaf)) { throw 'Healthy JAR was removed' }
    if (Test-Path -LiteralPath $invalid -PathType Leaf) { throw 'Corrupt JAR remains' }

    & $ps -NoLogo -NoProfile -ExecutionPolicy Bypass -File $repair -GradleUserHome $root
    $second = $LASTEXITCODE
    if ($second -ne 0) { throw ('Second repair exit expected 0, got ' + $second) }
    if (-not (Test-Path -LiteralPath $valid -PathType Leaf)) { throw 'Healthy JAR disappeared' }
    Write-Host '[KWC Forge] CACHE_REPAIR_WINDOWS_PASS: corrupt removed, healthy preserved, second scan clean.'
} finally {
    if (Test-Path -LiteralPath $root) { Remove-Item -LiteralPath $root -Recurse -Force }
}
