# KWC 파일 안내 / KWC file guide
# KWC Windows 개발/검증 흐름을 자동화하는 PowerShell 스크립트다.
# PowerShell script automating part of the KWC Windows development/validation workflow.
# 실패 시 부분 산출물을 최종 릴리스로 오인하지 않도록 exit code와 검증 marker를 유지한다.
# Preserve exit codes and validation markers so partial output cannot be mistaken for a final release.

param(
    [Parameter(Mandatory = $true)][string]$Version,
    [Parameter(Mandatory = $true)][string]$CacheRoot,
    [Parameter(Mandatory = $true)][string]$DistributionUrl
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$CacheRoot = [System.IO.Path]::GetFullPath($CacheRoot)
$distName = "gradle-$Version"
$distDir = Join-Path $CacheRoot $distName
$gradleBat = Join-Path $distDir 'bin\gradle.bat'
$zipPath = Join-Path $CacheRoot ("$distName-bin.zip")
$partialZip = $zipPath + '.partial'
$lockPath = Join-Path $CacheRoot '.bootstrap.lock'
$extractor = Join-Path $PSScriptRoot 'extract-zip-progress-windows.ps1'
$label = "[KWC Gradle $Version]"

if (Test-Path -LiteralPath $gradleBat) {
    Write-Host "$label Ready"
    exit 0
}

[void](New-Item -ItemType Directory -Force -Path $CacheRoot)
$lock = $null
$waitingShown = $false
$lockClock = [Diagnostics.Stopwatch]::StartNew()
$lockTimeout = 300
if ($env:KWC_BOOTSTRAP_LOCK_TIMEOUT_SECONDS) {
    $lockTimeout = [int]$env:KWC_BOOTSTRAP_LOCK_TIMEOUT_SECONDS
    if ($lockTimeout -le 0) { throw "KWC_BOOTSTRAP_LOCK_TIMEOUT_SECONDS must be positive." }
}
try {
    while ($null -eq $lock) {
        try {
            $lock = New-Object System.IO.FileStream($lockPath, [System.IO.FileMode]::OpenOrCreate, [System.IO.FileAccess]::ReadWrite, [System.IO.FileShare]::None)
        } catch [System.IO.IOException] {
            if ($lockClock.Elapsed.TotalSeconds -ge $lockTimeout) {
                throw "Gradle bootstrap lock timed out after ${lockTimeout}s: $lockPath. Check the other bootstrap process; no cache was deleted."
            }
            if (-not $waitingShown) {
                Write-Host "$label Waiting for another bootstrap process..."
                $waitingShown = $true
            }
            Start-Sleep -Milliseconds 500
        }
    }

    # Another worker may have completed the same Gradle version while this process waited.
    if (Test-Path -LiteralPath $gradleBat) {
        Write-Host "$label Ready"
        exit 0
    }

    if (-not (Test-Path -LiteralPath $zipPath)) {
        if (Test-Path -LiteralPath $partialZip) { Remove-Item -LiteralPath $partialZip -Force -ErrorAction SilentlyContinue }
        Write-Host "$label Downloading $DistributionUrl"

        # Invoke-WebRequest with ProgressPreference=SilentlyContinue can make a large Gradle
        # distribution download look completely frozen. Stream the response ourselves so the
        # build console gets bounded progress updates and a stalled socket eventually fails.
        $request = $null
        $response = $null
        $input = $null
        $output = $null
        try {
            $request = [System.Net.HttpWebRequest]::Create($DistributionUrl)
            $request.AllowAutoRedirect = $true
            $request.Timeout = 30000
            $request.ReadWriteTimeout = 60000
            $request.UserAgent = 'KOKOTO-WebChat-Gradle-Bootstrap'
            $response = $request.GetResponse()
            $totalBytes = [int64]$response.ContentLength
            $input = $response.GetResponseStream()
            $output = New-Object System.IO.FileStream($partialZip, [System.IO.FileMode]::Create, [System.IO.FileAccess]::Write, [System.IO.FileShare]::None)
            $buffer = New-Object byte[] (1024 * 1024)
            $received = [int64]0
            $lastPercent = -5
            $lastReport = [DateTime]::UtcNow
            $downloadClock = [Diagnostics.Stopwatch]::StartNew()
            while (($read = $input.Read($buffer, 0, $buffer.Length)) -gt 0) {
                if ($downloadClock.Elapsed.TotalSeconds -ge 600) {
                    throw 'Gradle distribution download exceeded 600 seconds; retry with a working network connection.'
                }
                $output.Write($buffer, 0, $read)
                $received += $read
                $now = [DateTime]::UtcNow
                if ($totalBytes -gt 0) {
                    $percent = [int][Math]::Floor(($received * 100.0) / $totalBytes)
                    if (($percent -ge ($lastPercent + 5)) -or (($now - $lastReport).TotalSeconds -ge 10)) {
                        Write-Host ("$label Download {0}% ({1:N1}/{2:N1} MiB)" -f $percent, ($received / 1MB), ($totalBytes / 1MB))
                        $lastPercent = $percent
                        $lastReport = $now
                    }
                } elseif (($now - $lastReport).TotalSeconds -ge 10) {
                    Write-Host ("$label Downloaded {0:N1} MiB" -f ($received / 1MB))
                    $lastReport = $now
                }
            }
            if ($totalBytes -gt 0 -and $received -ne $totalBytes) {
                throw "Incomplete Gradle archive: expected $totalBytes bytes, received $received."
            }
            $output.Flush()
            Write-Host ("$label Download complete ({0:N1} MiB)" -f ($received / 1MB))
        }
        finally {
            if ($null -ne $output) { $output.Dispose() }
            if ($null -ne $input) { $input.Dispose() }
            if ($null -ne $response) { $response.Dispose() }
        }
        Move-Item -LiteralPath $partialZip -Destination $zipPath -Force
    } else {
        Write-Host "$label Downloading skipped; cached archive is ready."
    }

    $extractRoot = Join-Path $CacheRoot (".extract-$PID-" + [Guid]::NewGuid().ToString('N'))
    try {
        [void](New-Item -ItemType Directory -Force -Path $extractRoot)
        & $extractor -ZipPath $zipPath -DestinationPath $extractRoot -Label $label
        $candidate = Join-Path $extractRoot $distName
        $candidateGradle = Join-Path $candidate 'bin\gradle.bat'
        if (-not (Test-Path -LiteralPath $candidateGradle)) {
            throw "Gradle extraction completed but gradle.bat is missing: $candidateGradle"
        }
        if (Test-Path -LiteralPath $distDir) { Remove-Item -LiteralPath $distDir -Recurse -Force }
        Move-Item -LiteralPath $candidate -Destination $distDir
    }
    finally {
        if (Test-Path -LiteralPath $extractRoot) { Remove-Item -LiteralPath $extractRoot -Recurse -Force -ErrorAction SilentlyContinue }
    }

    if (-not (Test-Path -LiteralPath $gradleBat)) {
        throw "Gradle $Version bootstrap completed but gradle.bat is missing."
    }
    Write-Host "$label Ready"
}
finally {
    if ($null -ne $lock) { $lock.Dispose() }
    if (Test-Path -LiteralPath $partialZip) { Remove-Item -LiteralPath $partialZip -Force -ErrorAction SilentlyContinue }
}
