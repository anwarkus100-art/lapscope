# End-to-end test of checker.ps1 with a fake update server on this computer.
#   powershell -ExecutionPolicy Bypass -File tests\app.ps1          (Windows, runs the full scan too)
#   pwsh -File tests/app.ps1 -NoScan                                (any system: updater + local service)
param([switch]$NoScan)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$work = Join-Path ([IO.Path]::GetTempPath()) ('ls & test (' + [guid]::NewGuid().ToString('N').Substring(0, 6) + ')')
$www = Join-Path $work 'www'; [void](New-Item -ItemType Directory -Path $www -Force)
$shell = (Get-Process -Id $PID).Path
$script:bad = 0
function Ok($c, $m) { if ($c) { Write-Host "PASS $m" } else { Write-Host "FAIL $m"; $script:bad++ } }
function Text($p) { [IO.File]::ReadAllText($p) }
function Sha($p) { (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash }
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem

# fake web site
$port = 48123
$py = 'python'; if (-not (Get-Command python -ErrorAction SilentlyContinue)) { $py = 'python3' }
$web = Start-Process $py -ArgumentList "-m http.server $port --bind 127.0.0.1 --directory `"$www`"" -PassThru -RedirectStandardOutput (Join-Path $work 'web.out') -RedirectStandardError (Join-Path $work 'web.log')

function New-Copy($name, $version) {
    # a copy of LapScope that looks at the fake site (folder $name) every second
    $d = Join-Path $work $name; [void](New-Item -ItemType Directory -Path $d)
    Copy-Item -LiteralPath (Join-Path $repo 'LapScope') -Destination $d -Recurse
    $f = Join-Path $d 'LapScope/app/checker.ps1'
    $t = (Text $f).Replace('https://arsolutionbd.com/downloads/version.json', "http://127.0.0.1:$port/$name/version.json")
    $t = $t.Replace('https://github.com/anwarkus100-art/lapscope/raw/main/download/LapScope-latest.zip', "http://127.0.0.1:$port/$name/l.zip").Replace('waitSec = 15', 'waitSec = 1')
    if ($version) { $t = $t -replace "\`$AppVersion = '[\d.]+'", "`$AppVersion = '$version'" }
    [IO.File]::WriteAllText($f, $t, (New-Object Text.UTF8Encoding($true)))
    return (Join-Path $d 'LapScope')
}
function Publish($name, $version, $sha) {
    $src = New-Copy ($name + '_new') $version
    # the new version must keep using this test's site
    $f = Join-Path $src 'app/checker.ps1'; [IO.File]::WriteAllText($f, (Text $f).Replace("/${name}_new/", "/$name/"), (New-Object Text.UTF8Encoding($true)))
    $b = Join-Path $src '1 - Check Laptop.bat'; [IO.File]::AppendAllText($b, 'REM changed')
    $o = Join-Path $www $name; [void](New-Item -ItemType Directory -Path $o -Force)
    $zip = Join-Path $o 'l.zip'
    $za = [IO.Compression.ZipFile]::Open($zip, 'Create')
    foreach ($x in Get-ChildItem -LiteralPath $src -Recurse -File) { [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($za, $x.FullName, 'LapScope/' + $x.FullName.Substring($src.Length + 1).Replace('\', '/')) }
    [void]$za.CreateEntry('LapScope/../evil.ps1'); [void]$za.CreateEntry('LapScope/Data/license.json')
    $za.Dispose()
    if (-not $sha) { $sha = Sha $zip }
    [IO.File]::WriteAllText((Join-Path $o 'version.json'), "{`"version`":`"$version`",`"sha256`":`"$sha`"}")
}
function Start-App($dir, $mode) {
    $log = Join-Path $work ([guid]::NewGuid().ToString('N') + '.log')
    $a = "-NoProfile -File `"$(Join-Path $dir 'app/checker.ps1')`" -Mode $mode"
    if ($env:OS -eq 'Windows_NT') { $a = '-ExecutionPolicy Bypass ' + $a }
    $p = Start-Process $shell -ArgumentList $a -PassThru -RedirectStandardOutput $log -RedirectStandardError ($log + '.err')
    $url = ''; $n = 0
    while (-not $url -and $n -lt 600 -and -not $p.HasExited) {
        Start-Sleep -Milliseconds 300; $n++
        $fs = [IO.File]::Open($log, 'Open', 'Read', 'ReadWrite'); $t = (New-Object IO.StreamReader($fs)).ReadToEnd(); $fs.Close()
        if ($t -match '(http://127\.0\.0\.1:\d+)(/app/\S+)') { $url = $matches[1]; $path = $matches[2] }
    }
    if (-not $url) { Write-Host (Text $log); Write-Host (Text ($log + '.err')); throw 'LapScope did not start' }
    $html = (Invoke-WebRequest -Uri ($url + $path) -UseBasicParsing -TimeoutSec 20).Content
    $tok = [regex]::Match($html, "const TOKEN = '([0-9a-f]{32})'").Groups[1].Value
    return @{ P = $p; Url = $url; Tok = $tok; Log = $log; Html = $html }
}
function Api($a, $path, $body = '') { return Invoke-RestMethod -Uri ($a.Url + $path) -Method Post -Headers @{ 'X-AR-Token' = $a.Tok } -Body $body -ContentType 'application/json' -TimeoutSec 20 }
function Wait-State($a, $sec = 30) { for ($i = 0; $i -lt $sec * 2; $i++) { $s = Api $a '/api/update/status'; if ($s.state -ne 'wait') { return $s }; Start-Sleep -Milliseconds 500 }; return $s }
function Quit($a) { [void](Api $a '/api/quit'); [void]$a.P.WaitForExit(30000); return $a.P.HasExited }
function Ver($d) { [regex]::Match((Text (Join-Path $d 'app/checker.ps1')), "\`$AppVersion = '([\d.]+)'").Groups[1].Value }

try {
    $cur = Ver (Join-Path $repo 'LapScope')
    $t = $null; $e = $null
    [void][Management.Automation.Language.Parser]::ParseFile((Join-Path $repo 'LapScope/app/checker.ps1'), [ref]$t, [ref]$e)
    Ok (@($e).Count -eq 0) "checker.ps1 has no syntax errors (PowerShell $($PSVersionTable.PSVersion))"

    # 1. newer version: downloaded, installed when LapScope closes
    Publish 'new' '9.9'
    $d = New-Copy 'new'; $bat = Sha (Join-Path $d '1 - Check Laptop.bat')
    $mode = 'check'; if ($NoScan) { $mode = 'compare' }
    $a = Start-App $d $mode
    [IO.File]::WriteAllText((Join-Path $d 'Data/keep.txt'), 'mine')
    $s = Wait-State $a
    Ok ($s.state -eq 'ready' -and $s.version -eq '9.9') "new version downloaded ($($s.state) $($s.version))"
    Ok ((Ver $d) -eq $cur) 'nothing replaced while LapScope is open'
    if (-not $NoScan) {
        $hw = Get-ChildItem (Join-Path $d 'Data/laptops') -Filter '*.hw.json' | Select-Object -First 1
        $j = Text $hw.FullName | ConvertFrom-Json
        Write-Host ('  disks: ' + ($j.disks | ConvertTo-Json -Compress))
        Ok (@($j.disks).Count -gt 0) 'scan saved the drives'
        Ok (@($j.disks | Where-Object { $_.sys }).Count -eq 1) 'exactly one drive holds Windows'
        Ok ($null -eq $j.speed) 'scan wrote no speed-test file'
        $r = Api $a '/api/disktest/start' '{"mb":1024}'
        Ok $r.ok 'SSD speed check starts'
        for ($i = 0; $i -lt 180; $i++) { $q = Api $a '/api/disktest/status'; if ($q.state -ne 'run') { break }; Start-Sleep -Milliseconds 700 }
        Write-Host ('  speed: ' + ($q | ConvertTo-Json -Compress))
        Ok ($q.state -eq 'done' -and $q.bad -eq 0 -and @($q.r).Count -eq 16) 'SSD speed check wrote and verified 1 GB'
        Ok (@(Get-ChildItem $env:TEMP -Filter 'arlc_disk_*.tmp').Count -eq 0) 'test file deleted'
    }
    Ok (Quit $a) 'closes'
    Ok ((Ver $d) -eq '9.9') "installed on close ($(Ver $d))"
    Ok ((Text (Join-Path $d 'Data/keep.txt')) -eq 'mine') 'saved data kept'
    Ok ((Sha (Join-Path $d '1 - Check Laptop.bat')) -eq $bat) '.bat not touched'
    Ok (-not (Test-Path (Join-Path $d 'Data/update')) -and -not (Test-Path (Join-Path $d 'Data/license.json')) -and @(Get-ChildItem $work -Recurse -Filter 'evil.ps1').Count -eq 0) 'nothing else unpacked or left behind'
    $n1 = @(Select-String -LiteralPath (Join-Path $work 'web.log') -Pattern '/new/version.json').Count
    $a = Start-App $d 'compare'; $s = Wait-State $a; [void](Quit $a)
    $n2 = @(Select-String -LiteralPath (Join-Path $work 'web.log') -Pattern '/new/version.json').Count
    Ok ($s.state -eq 'current' -and $n1 -eq $n2) "updated version runs; no second check the same day ($n1 -> $n2)"

    # 2. window closed the hard way: installed at the next start
    Publish 'kill' '9.9'
    $d = New-Copy 'kill'; $a = Start-App $d 'compare'; $s = Wait-State $a; $a.P.Kill(); $a.P.WaitForExit()
    Ok ($s.state -eq 'ready' -and (Ver $d) -eq $cur) 'killed after the download'
    $a = Start-App $d 'compare'
    Ok ((Ver $d) -eq '9.9' -and $a.Tok) 'installed at the next start, page opens'; [void](Quit $a)

    # 3. damaged download on the pendrive: ignored, old version keeps working
    Publish 'dmg' '9.9'
    $d = New-Copy 'dmg'; $a = Start-App $d 'compare'; [void](Wait-State $a); $a.P.Kill(); $a.P.WaitForExit()
    $z = Join-Path $d 'Data/update/LapScope.zip'; $b = [IO.File]::ReadAllBytes($z); $b[500] = $b[500] -bxor 255; [IO.File]::WriteAllBytes($z, $b)
    [IO.File]::Delete((Join-Path $www 'dmg/version.json'))
    $a = Start-App $d 'compare'; Ok ((Ver $d) -eq $cur) 'damaged download not installed'; [void](Quit $a)

    # 4. wrong SHA-256: never installed, download button instead
    Publish 'sha' '9.9' ('0' * 64)
    $d = New-Copy 'sha'; $a = Start-App $d 'compare'; $s = Wait-State $a
    Ok ($s.state -eq 'notify') "wrong SHA-256 -> notice only ($($s.state))"
    [void](Quit $a); Ok ((Ver $d) -eq $cur) 'wrong SHA-256 not installed'

    # 5. older version offered: ignored
    Publish 'old' '1.0'
    $d = New-Copy 'old'; $a = Start-App $d 'compare'; $s = Wait-State $a; [void](Quit $a)
    Ok ($s.state -eq 'current' -and (Ver $d) -eq $cur) 'older version ignored'

    # 6. no internet at first, then it comes back
    $d = New-Copy 'late'; $a = Start-App $d 'compare'; Start-Sleep 3
    $s = Api $a '/api/update/status'; Ok ($s.state -eq 'wait') 'no answer: waits quietly'
    Publish 'late' '9.9'; $s = Wait-State $a
    Ok ($s.state -eq 'ready') 'checks as soon as the site is reachable'; [void](Quit $a)
} finally {
    if (-not $web.HasExited) { $web.Kill() }
    Start-Sleep -Milliseconds 300
    try { Remove-Item -LiteralPath $work -Recurse -Force } catch { }
}
if ($script:bad) { Write-Host "$($script:bad) FAILED"; exit 1 }
Write-Host 'ALL PASS'
