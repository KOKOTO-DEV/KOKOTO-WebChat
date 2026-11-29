$ErrorActionPreference='Stop'
$project=Split-Path -Parent $PSScriptRoot
. (Join-Path $project 'build-process-windows.ps1')
$scratch=Join-Path $project ('.build-cache\entry-test-'+[guid]::NewGuid().ToString('N'))
[void](New-Item -ItemType Directory -Path $scratch)
$env:GRADLE_USER_HOME=Join-Path $scratch 'gradle'
$env:KWC_BUILD_LOG_DIR=Join-Path $scratch 'logs'
$env:KWC_GRADLE_VERSION='fixture'
$env:KWC_BUILD_IDLE_TIMEOUT_SECONDS='10'
$env:KWC_BUILD_TIMEOUT_SECONDS='20'
$fake=Join-Path $env:GRADLE_USER_HOME 'wrapper\dists\kwc-bootstrap-fixture\gradle-fixture\bin'
[void](New-Item -ItemType Directory -Force -Path $fake)
[IO.File]::WriteAllText((Join-Path $fake 'gradle.bat'),"@echo off`r`necho ARGS=%*`r`necho fixture-error 1>&2`r`nexit /b 7`r`n",[Text.Encoding]::ASCII)
$checks=0
foreach($platform in @('forge','fabric','neoforge')) {
    $wrapper=Join-Path $project ("kwc-platform-$platform\gradlew.bat")
    $psi=New-Object Diagnostics.ProcessStartInfo
    $psi.FileName=$env:ComSpec
    $psi.Arguments='/d /s /c ""{0}" -p "C:\project with spaces" build"' -f $wrapper
    $writer=New-Object IO.StreamWriter((Join-Path $scratch ($platform+'.log')))
    try{$code=Invoke-KwcBuildProcess -StartInfo $psi -Writer $writer -IdleTimeoutSeconds 15 -TotalTimeoutSeconds 30}finally{$writer.Dispose()}
    if($code -ne 7){throw "$platform lost native exit code: $code"}
    $checks++
}
$logs=@(Get-ChildItem -LiteralPath $env:KWC_BUILD_LOG_DIR -Filter '*.log')
if($logs.Count -ne 3){throw 'Expected one log per Gradle invocation.'}
foreach($log in $logs){
    $text=[IO.File]::ReadAllText($log.FullName)
    if(!$text.Contains('fixture-error') -or !$text.Contains('-p "C:\project with spaces" build') -or !$text.Contains('--stacktrace')){throw 'Quoted arguments, stderr or diagnostic flags missing.'}
    $checks++
}
$cache=Join-Path $scratch 'locked-bootstrap'
[void](New-Item -ItemType Directory -Path $cache)
$lock=[IO.File]::Open((Join-Path $cache '.bootstrap.lock'),[IO.FileMode]::OpenOrCreate,[IO.FileAccess]::ReadWrite,[IO.FileShare]::None)
try{
    $env:KWC_BOOTSTRAP_LOCK_TIMEOUT_SECONDS='1'
    $timer=[Diagnostics.Stopwatch]::StartNew()
    & (Join-Path $PSHOME 'powershell.exe') -NoProfile -ExecutionPolicy Bypass -File (Join-Path $project 'bootstrap-gradle-windows.ps1') -Version fixture -CacheRoot $cache -DistributionUrl https://example.invalid/unreachable
    if($LASTEXITCODE -eq 0 -or $timer.Elapsed.TotalSeconds -gt 15){throw 'Bootstrap lock deadline failed.'}
    $checks++
}finally{$lock.Dispose()}
Write-Host "KWC_BUILD_ENTRYPOINTS_PASS checks=$checks logs=$scratch"
