$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
. (Join-Path $project 'build-process-windows.ps1')
$scratch = Join-Path $project ('.build-cache\monitor-test-' + [guid]::NewGuid().ToString('N'))
[void](New-Item -ItemType Directory -Path $scratch)
$script:checks = 0
function Require($Condition, [string]$Message) {
    $script:checks++
    if (-not $Condition) { throw $Message }
}
function Run-Sample([string]$Code, [int]$Idle, [int]$Total, [string]$Name) {
    $file = Join-Path $scratch ($Name + '.ps1')
    [IO.File]::WriteAllText($file,$Code)
    $log = Join-Path $scratch ($Name + '.log')
    $writer = New-Object IO.StreamWriter($log)
    $writer.AutoFlush = $true
    try {
        $psi = New-Object Diagnostics.ProcessStartInfo
        $psi.FileName = Join-Path $PSHOME 'powershell.exe'
        $psi.Arguments = '-NoProfile -ExecutionPolicy Bypass -File "{0}"' -f $file
        $rc = Invoke-KwcBuildProcess -StartInfo $psi -Writer $writer -IdleTimeoutSeconds $Idle -TotalTimeoutSeconds $Total -HeartbeatSeconds 1
    } finally { $writer.Dispose() }
    return @{ Code=$rc; Log=[IO.File]::ReadAllText($log) }
}
$normal = Run-Sample '[Console]::Out.WriteLine("stdout-line"); [Console]::Error.WriteLine("stderr-line"); exit 7' 5 10 'exit'
Require ($normal.Code -eq 7) 'Native failure exit code was lost.'
Require ($normal.Log.Contains('stdout-line') -and $normal.Log.Contains('stderr-line')) 'Both streams must be captured.'
$timer = [Diagnostics.Stopwatch]::StartNew()
$silent = Run-Sample 'Start-Sleep -Seconds 60' 2 10 'silent'
Require ($silent.Code -eq 124) 'Silent process did not time out.'
Require ($timer.Elapsed.TotalSeconds -lt 15) 'Silent process monitor blocked on ReadLine.'
Require ($silent.Log.Contains('Still running') -and $silent.Log.Contains('no-output time limit')) 'Heartbeat or idle diagnosis missing.'
$busy = Run-Sample 'while ($true) { [Console]::Out.WriteLine("working"); Start-Sleep -Milliseconds 100 }' 10 2 'busy'
Require ($busy.Code -eq 124 -and $busy.Log.Contains('total time limit')) 'Active output must not disable the total limit.'
$burst = Run-Sample 'for ($i=0; $i -lt 3000; $i++) { [Console]::Out.WriteLine("OUT-$i"); [Console]::Error.WriteLine("ERR-$i") }; exit 0' 10 20 'burst'
Require ($burst.Code -eq 0 -and $burst.Log.Contains('OUT-2999') -and $burst.Log.Contains('ERR-2999')) 'Concurrent stream burst was lost or deadlocked.'
$pidFile = Join-Path $scratch 'child.pid'
$childCode = '$p=Start-Process -FilePath (Join-Path $PSHOME "powershell.exe") -ArgumentList "-NoProfile -Command Start-Sleep -Seconds 60" -WindowStyle Hidden -PassThru; [IO.File]::WriteAllText(''' + $pidFile + ''',[string]$p.Id); Start-Sleep -Seconds 60'
$tree = Run-Sample $childCode 3 12 'tree'
$childId = [int][IO.File]::ReadAllText($pidFile)
Require ($tree.Code -eq 124 -and $null -eq (Get-Process -Id $childId -ErrorAction SilentlyContinue)) 'Owned child process survived timeout.'
Write-Host "KWC_BUILD_PROCESS_PASS checks=$script:checks logs=$scratch"
