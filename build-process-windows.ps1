# Shared Windows PowerShell 5.1 process monitor. Does not start anything when dot-sourced.
# Drain stdout/stderr concurrently; a silent native process must not block the watchdog.
function Get-KwcBuildLimit([string]$Name, [int]$Default) {
    $raw = [Environment]::GetEnvironmentVariable($Name)
    if ([string]::IsNullOrWhiteSpace($raw)) { return $Default }
    $value = 0
    if (-not [int]::TryParse($raw, [ref]$value) -or $value -lt 0) {
        throw "$Name must be a non-negative number of seconds (0 disables the limit)."
    }
    return $value
}

function Invoke-KwcBuildProcess {
    param(
        [Parameter(Mandatory=$true)][System.Diagnostics.ProcessStartInfo]$StartInfo,
        [Parameter(Mandatory=$true)][System.IO.StreamWriter]$Writer,
        [int]$IdleTimeoutSeconds = 1200,
        [int]$TotalTimeoutSeconds = 7200,
        [int]$HeartbeatSeconds = 30
    )
    $StartInfo.UseShellExecute = $false
    $StartInfo.CreateNoWindow = $true
    $StartInfo.RedirectStandardOutput = $true
    $StartInfo.RedirectStandardError = $true
    $process = New-Object System.Diagnostics.Process
    $process.StartInfo = $StartInfo
    if (-not $process.Start()) { throw 'Failed to start build process.' }
    $clock = [Diagnostics.Stopwatch]::StartNew()
    $lastOutput = 0.0
    $lastHeartbeat = 0.0
    $timedOut = $false
    try {
        $stdout = $process.StandardOutput.ReadLineAsync()
        $stderr = $process.StandardError.ReadLineAsync()
        while ($null -ne $stdout -or $null -ne $stderr -or -not $process.HasExited) {
            foreach ($name in @('stdout','stderr')) {
                $pending = Get-Variable -Name $name -ValueOnly
                $drained = 0
                while ($null -ne $pending -and $pending.IsCompleted -and $drained -lt 128) {
                    $drained++
                    $line = $pending.GetAwaiter().GetResult()
                    if ($null -eq $line) { Set-Variable -Name $name -Value $null }
                    else {
                        Write-Host $line
                        $Writer.WriteLine($line)
                        $lastOutput = $clock.Elapsed.TotalSeconds
                        if ($name -eq 'stdout') { $stdout = $process.StandardOutput.ReadLineAsync() }
                        else { $stderr = $process.StandardError.ReadLineAsync() }
                    }
                    $pending = Get-Variable -Name $name -ValueOnly
                }
            }
            $elapsed = $clock.Elapsed.TotalSeconds
            $silent = $elapsed - $lastOutput
            if (($IdleTimeoutSeconds -gt 0 -and $silent -ge $IdleTimeoutSeconds) -or
                ($TotalTimeoutSeconds -gt 0 -and $elapsed -ge $TotalTimeoutSeconds)) {
                $reason = if ($TotalTimeoutSeconds -gt 0 -and $elapsed -ge $TotalTimeoutSeconds) { 'total time limit' } else { 'no-output time limit' }
                $message = '[KWC build] TIMEOUT: {0}; elapsed={1:N0}s, silent={2:N0}s, PID={3}. Stopping only this build process tree; exit=124.' -f $reason,$elapsed,$silent,$process.Id
                Write-Host $message; $Writer.WriteLine($message); $Writer.Flush()
                # Never kill all java/Gradle processes or delete a cache on timeout.
                & "$env:SystemRoot\System32\taskkill.exe" /PID $process.Id /T /F 2>&1 | ForEach-Object { $Writer.WriteLine([string]$_) }
                if (-not $process.WaitForExit(10000)) { throw 'Timed-out process tree could not be stopped.' }
                $timedOut = $true
                break
            }
            if ($HeartbeatSeconds -gt 0 -and $silent -ge $HeartbeatSeconds -and $elapsed - $lastHeartbeat -ge $HeartbeatSeconds) {
                $message = '[KWC build] Still running: elapsed={0:N0}s, no output={1:N0}s, PID={2}; waiting for Gradle/dependency/tool output.' -f $elapsed,$silent,$process.Id
                Write-Host $message; $Writer.WriteLine($message)
                $lastHeartbeat = $elapsed
                # Heartbeats do not reset lastOutput.
            }
            Start-Sleep -Milliseconds 50
        }
        if ($timedOut) { return 124 }
        $process.WaitForExit()
        return [int]$process.ExitCode
    } finally {
        $clock.Stop()
        # On an unexpected monitor exception, do not leave an owned build orphaned.
        if (-not $process.HasExited) {
            & "$env:SystemRoot\System32\taskkill.exe" /PID $process.Id /T /F 2>&1 | Out-Null
        }
        $process.Dispose()
    }
}
