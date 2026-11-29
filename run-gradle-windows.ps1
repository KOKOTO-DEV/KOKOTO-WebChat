param(
    [Parameter(Mandatory=$true)][string]$GradleBat,
    [Parameter(Mandatory=$true)][string]$WorkingDirectory
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'build-process-windows.ps1')
$logRoot = Join-Path $PSScriptRoot '.build-cache\build-logs'
if ($env:KWC_BUILD_LOG_DIR) { $logRoot = $env:KWC_BUILD_LOG_DIR }
[void](New-Item -ItemType Directory -Force -Path $logRoot)
$logPath = Join-Path $logRoot ('gradle-{0}-{1}.log' -f (Get-Date -Format 'yyyyMMdd-HHmmss-fff'),$PID)
$writer = New-Object IO.StreamWriter($logPath,$false,(New-Object Text.UTF8Encoding($false)))
$writer.AutoFlush = $true
try {
    $idle = Get-KwcBuildLimit 'KWC_BUILD_IDLE_TIMEOUT_SECONDS' 1200
    $total = Get-KwcBuildLimit 'KWC_BUILD_TIMEOUT_SECONDS' 7200
    $message = "[KWC build] Log: $logPath; idle limit=${idle}s; total limit=${total}s"
    Write-Host $message; $writer.WriteLine($message)
    $writer.WriteLine("JAVA_HOME=$env:JAVA_HOME; GRADLE_USER_HOME=$env:GRADLE_USER_HOME")
    $psi = New-Object Diagnostics.ProcessStartInfo
    $psi.FileName = $env:ComSpec
    $psi.WorkingDirectory = $WorkingDirectory
    # Arguments originate from the existing batch wrapper; preserve quoting and paths.
    $psi.Arguments = '/d /s /c ""{0}" --console=plain --stacktrace {1}"' -f $GradleBat,$env:KWC_BUILD_ARGUMENTS
    $rc = Invoke-KwcBuildProcess -StartInfo $psi -Writer $writer -IdleTimeoutSeconds $idle -TotalTimeoutSeconds $total
} catch {
    $writer.WriteLine("[KWC build] Monitor error: $($_.Exception.Message)")
    Write-Host "[KWC build] ERROR: $($_.Exception.Message)"
    $rc = 1
} finally { $writer.Dispose() }
exit $rc
