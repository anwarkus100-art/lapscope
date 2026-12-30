<#
==========================================================================
 A&R LapScope A-Z  v4.3   (formerly "A&R Laptop Checker")
 Developed by A&R Solution BD  -  anwar.kus@gmail.com  -  arsolutionbd.com
 Android Apps - Windows Software - Web Solutions

 v4.3 changes: pages only, the scan is the same. CPU stress test: asks first (save work,
           charger, flat surface), reads the temperature once before the load and stops
           by itself when it stays too hot (limits: AR.STRESS_STOP in core.js). Seller
           claim "new or used" is checked with drive hours and battery cycles.
           Windows 10 end-of-support note. Detail tables no longer cut off.
 v4.2 changes: automatic update (see "Automatic update" below): as soon as there is
           internet, at most one successful check a day, a newer version is downloaded,
           checked (SHA-256 from arsolutionbd.com) and installed when LapScope closes or
           at the next start; it cannot be switched off and sends nothing about the laptop.
           SSD generation (PCIe Gen 3 / 4 / 5) from the NVMe controller; the drive that
           holds Windows is marked; corrected drive errors are not treated as damage.
           The scan no longer writes a speed-test file: the SSD speed check is a button
           in the report (POST /api/disktest/start with mb = 1024, free).
 v4.1 changes: wording "Laptop & PC Health Check - A to Z"; if the browser does not
           open within ~10 s (no request arrives) the address is opened again with
           ShellExecute, then url.dll, and it is always copied to the clipboard;
           memory test: POST /api/memdiag starts Windows Memory Diagnostic
           (mdsched.exe, needs a restart) and the scan reads its last result from
           the System log (1101 = no errors, 1102 = errors); SSD stress test:
           POST /api/disktest/start runs a background job that writes and
           re-reads a temporary file (1-2 GB, only with enough free space,
           always deleted), POST /api/disktest/status reports progress.
 v4.0 changes: Pro licence. Everything is free until 2027-09-10; after that the
           Pro features (battery details, year made, 10-min stress test,
           comparison, print/PDF) need a 12-character code bought on
           arsolutionbd.com. POST /api/license/activate sends {code, device}
           ONCE to https://arsolutionbd.com/api/lapscope/activate; the reply is
           a licence signed by A&R (ECDSA P-256) that the pages verify, bound
           to this pendrive's volume serial, saved as Data\license.json.
           A weekly check (/api/lapscope/check) moves a locked licence to
           Data\license.locked. "Today" is never earlier than the last date
           this pendrive saw (Data\.seen) so a clock turned back does not
           extend the free period. No laptop data is ever sent.
 v3.3 changes: temperature - every thermal zone read twice during the scan and
           live every 5 s during the CPU stress test (POST /api/temp); the
           report prefers the CPU zone and marks a stuck sensor (HP firmware
           often returns a fixed value) instead of showing a false red.
 v3.2 changes: report and comparison redesigned (score hero, 5 key cards,
           problems in 3 groups, dark mode, phone layout); battery shows Wh now
           of Wh when new; build year from HP serial / model generation /
           processor (display panel is only a hint); temperature with normal
           range + reason; CPU stress result with normal limit per 1/3/10 min.
           The scanner itself is unchanged except the version number.
 v3.1 changes: runs from folders whose name has & ( ) (elevation no longer goes
           through cmd); errors keep the window open; battery maker + cycle count + age check (display / processor
           year vs cycles and health); lock = BIOS password or Autopilot only; MDM / office domain /
           Azure AD / work account are info (a fresh Windows install removes
           them); real MDM enrollments only (Windows' own "... Authority"
           entries ignored); unofficial-Windows (KMS / activator) detection;
           laptop name + note; local service rejects other websites (Host +
           Sec-Fetch-Site check); /api/getstate so pages never overwrite
           newer results.

 Purpose : Portable (no install) Laptop & PC Health Check - A to Z, from a pendrive
           (new or used laptops and desktop PCs).
           Any brand, any CPU generation. Saves every checked laptop to the
           pendrive (Data\) so 4+ laptops can be compared with graphs.
 Modes   : -Mode check    scan THIS laptop, save it, open its report
           -Mode compare  open the comparison page (no scan, no admin needed)
 Target  : Windows 10 / 11 (Windows PowerShell 5.1 - built in, nothing to install)
 Safety  : The scan reads information only; never touches BIOS, settings or registry.
           Writes only: the report/data files on the pendrive, LapScope's own files
           (automatic update), and a temporary file when the user starts an SSD
           check (deleted automatically).
           A tiny web service listens on 127.0.0.1 only (this computer, not the
           network) while the window is open, so the browser can save test
           results to the pendrive. Every request needs a random token.

 Engineering procedure (SDLC) followed:
  1. Research  - powercfg battery XML; WMI/CIM (Win32_*, root\wmi EDID panel
                 year); Get-StorageReliabilityCounter; BIOS-password WMI
                 (Lenovo_BiosPasswordSettings, HP_BIOSPassword, Dell
                 PasswordObject/DCIM_BIOSPassword); Autopilot registry;
                 Win32_ComputerSystemProduct (Lenovo MTM, UUID); brand
                 warranty sites (Dell Service Tag/Express Service Code, HP
                 check-warranty, Lenovo warranty-lookup); used-laptop
                 checklists (Swappa, WebNots, PositionIsEverything).
  2. Plan      - hidden facts, seller-claim matching, model/serial numbers,
                 warranty link, RAM MHz, save 4+ laptops, score + graphs,
                 delete/reset, English default + Bengali.
  3. Design    - "1 - Check Laptop.bat" -> app\checker.ps1 -Mode check ->
                 Data\laptops\<id>.hw.json + Data\Reports\Report_<id>.html ->
                 loopback server -> app\report.html (POST /api/state) ->
                 Data\laptops.js -> app\compare.html (graphs). Shared logic
                 in app\core.js.
  4. Risks     - false "lock" alarms -> only locks that survive a Windows
                 reinstall are red; no admin -> partial data, shown as unknown; write-protected
                 pendrive -> %TEMP% + warning; port busy -> next port;
                 server cannot start -> offline report copy opens; idle
                 browser sockets -> 2 s read timeout; malicious web page
                 calling the service -> per-run token + loopback only +
                 Host / Sec-Fetch-Site check (no DNS rebinding, no
                 cross-site reads of saved data);
                 broken JSON -> rejected before saving; path traversal ->
                 blocked; same laptop scanned twice -> same ID (serial),
                 results kept; each scan section in try/catch.
  5. Code      - this file, core.js, report.html, compare.html, .bat files
  6. Test      - PS 5.1-compatible syntax; JS tested in headless Chrome
                 against a mock of this service with 4 sample laptops.
  7. Deliver   - ZIP (copy the folder to a pendrive; see README.txt)
==========================================================================
#>
param([string]$Mode = 'check')

$ErrorActionPreference = 'SilentlyContinue'
# v3.1: never let the window vanish on an unexpected error - show it and wait
trap {
    Write-Host ''
    Write-Host ('  ! Unexpected error: ' + $_) -ForegroundColor Red
    Write-Host '  Please send a photo of this window to anwar.kus@gmail.com' -ForegroundColor Yellow
    Read-Host '  Press Enter to close'
    exit 1
}
$app  = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Split-Path -Parent $app
$AppVersion = '4.3'
$LicApi = 'https://arsolutionbd.com/api/lapscope'
$UpdInfoUrl = 'https://arsolutionbd.com/downloads/version.json'
$UpdZipUrl  = 'https://github.com/anwarkus100-art/lapscope/raw/main/download/LapScope-latest.zip'

function Say($t) { Write-Host "  > $t" -ForegroundColor Cyan }
function Str($v) { if ($null -eq $v) { return '' } return ("$v").Trim() }
function D($dt, $fmt) {
    if ($dt -is [datetime]) { return $dt.ToString($fmt) }
    if ($dt -is [string] -and $dt -match '^\d{14}') {
        try { return ([Management.ManagementDateTimeConverter]::ToDateTime($dt)).ToString($fmt) } catch { }
    }
    return ''
}
function DecodeArr($a) {
    if (-not $a) { return '' }
    return (-join ($a | Where-Object { $_ -ne 0 } | ForEach-Object { [char]$_ })).Trim()
}
# CIM query with automatic fallback to legacy WMI; never throws; drops nulls
function Q([string]$Class, [string]$Ns = 'root\cimv2', [string]$Filter = '') {
    $r = $null
    try {
        if ($Filter) { $r = Get-CimInstance -Namespace $Ns -ClassName $Class -Filter $Filter -ErrorAction Stop }
        else { $r = Get-CimInstance -Namespace $Ns -ClassName $Class -ErrorAction Stop }
    } catch {
        try {
            if ($Filter) { $r = Get-WmiObject -Namespace $Ns -Class $Class -Filter $Filter -ErrorAction Stop }
            else { $r = Get-WmiObject -Namespace $Ns -Class $Class -ErrorAction Stop }
        } catch { $r = $null }
    }
    return @($r | Where-Object { $null -ne $_ })
}
function Read-Thermal {
    # v3.3: every ACPI thermal zone with its name. Often a board sensor (CPU, charger,
    # chipset...), not the CPU core; some firmware (often HP) returns a fixed value.
    $out = @()
    try {
        foreach ($z in @(Q 'MSAcpi_ThermalZoneTemperature' 'root\wmi')) {
            $t = [math]::Round(($z.CurrentTemperature / 10) - 273.15, 1)
            if ($t -gt 0 -and $t -lt 120) {
                $n = ((Str $z.InstanceName) -replace '^.*\\', '') -replace '_\d+$', ''
                $out += [ordered]@{ n = $n; t = $t }
            }
        }
    } catch {}
    return $out
}
function Get-NvmeLink([string]$index) {
    # v4.2: PCIe link of the NVMe controller behind a disk. Values = PCIe generation
    # (1-6) and lanes. Only a real NVMe controller (PCI class 0108) counts: behind Intel
    # RST / VMD the parent is another device, and then the generation stays unknown.
    if ($index -notmatch '^\d+$') { return $null }
    try {
        $dd = @(Q 'Win32_DiskDrive' 'root\cimv2' "Index=$index")[0]
        if (-not $dd) { return $null }
        $par = Str (Get-PnpDeviceProperty -InstanceId $dd.PNPDeviceID -KeyName 'DEVPKEY_Device_Parent' -ErrorAction Stop).Data
        if ($par -notmatch '^PCI\\') { return $null }
        $p = @{}
        Get-PnpDeviceProperty -InstanceId $par -KeyName 'DEVPKEY_Device_CompatibleIds', 'DEVPKEY_PciDevice_CurrentLinkSpeed', 'DEVPKEY_PciDevice_CurrentLinkWidth', 'DEVPKEY_PciDevice_MaxLinkSpeed', 'DEVPKEY_PciDevice_MaxLinkWidth' -ErrorAction Stop | ForEach-Object { $p[(Str $_.KeyName)] = $_.Data }
        if ((@($p['DEVPKEY_Device_CompatibleIds']) -join ' ') -notmatch 'CC_0108') { return $null }
        $o = [ordered]@{ gen = [int]$p['DEVPKEY_PciDevice_MaxLinkSpeed']; now = [int]$p['DEVPKEY_PciDevice_CurrentLinkSpeed']; lanes = [int]$p['DEVPKEY_PciDevice_MaxLinkWidth']; lanesNow = [int]$p['DEVPKEY_PciDevice_CurrentLinkWidth'] }
        if ($o.gen -lt 1 -or $o.gen -gt 7) { return $null }
        return $o
    } catch { return $null }
}
function Names($items) { return @($items | ForEach-Object { Str $_.Name } | Where-Object { $_ } | Sort-Object -Unique) }
function Read-Utf8([string]$p) { return [IO.File]::ReadAllText($p, [Text.Encoding]::UTF8) }
function Write-Atomic([string]$path, [string]$text) {
    $tmp = $path + '.tmp'
    [IO.File]::WriteAllText($tmp, $text, (New-Object Text.UTF8Encoding($false)))
    Move-Item -LiteralPath $tmp -Destination $path -Force
}
function Safe-Id([string]$s) {
    $t = ($s -replace '[^A-Za-z0-9_\-]', '')
    if ($t.Length -gt 48) { $t = $t.Substring(0, 48) }
    return $t
}
# ---------------- v4.1: SSD stress test (Pro) in a background runspace ----------------
# Writes a temporary file in 64 MB chunks (write-through, speed timed per chunk), then
# reads it back (unbuffered when Windows allows) and checks every chunk's MD5. The file
# is always deleted. Progress lives in a synchronized hashtable read by /api/disktest/status.
$script:diskJob = $null
$script:diskSync = $null
$diskScript = {
    param($sync, $dir, [int]$mb)
    $path = Join-Path $dir ('arlc_disk_' + [guid]::NewGuid().ToString('N') + '.tmp')
    $chunk = 64MB; $n = [int][math]::Floor($mb / 64); $fs = $null
    $t0 = [Diagnostics.Stopwatch]::StartNew()
    try {
        $md5 = [Security.Cryptography.MD5]::Create()
        $rnd = New-Object Random
        $bufs = @(); $sums = @()
        for ($b = 0; $b -lt 4; $b++) {
            $x = New-Object byte[] $chunk; $rnd.NextBytes($x); $bufs += ,$x
            $sums += [BitConverter]::ToString($md5.ComputeHash($x))
        }
        $sync.phase = 'write'
        $fs = New-Object IO.FileStream($path, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None, 4096, [IO.FileOptions]::WriteThrough)
        for ($i = 0; $i -lt $n; $i++) {
            if ($sync.stop -or $t0.Elapsed.TotalSeconds -gt 150) { break }
            $sw = [Diagnostics.Stopwatch]::StartNew()
            $fs.Write($bufs[$i % 4], 0, $chunk); $fs.Flush($true)
            $sw.Stop()
            $sync.w = @($sync.w) + [int][math]::Round(64 / [math]::Max(0.001, $sw.Elapsed.TotalSeconds))
            $sync.done = $i + 1
        }
        $fs.Dispose(); $fs = $null
        $written = [int]$sync.done
        if (-not $sync.stop -and $written -gt 0) {
            $sync.phase = 'read'
            $rb = New-Object byte[] $chunk
            try { $fs = New-Object IO.FileStream($path, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::None, 4096, [Enum]::ToObject([IO.FileOptions], 0x20000000)); $sync.cached = $false }
            catch { $fs = New-Object IO.FileStream($path, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::None, 4096); $sync.cached = $true }
            for ($i = 0; $i -lt $written; $i++) {
                if ($sync.stop) { break }
                $sw = [Diagnostics.Stopwatch]::StartNew()
                $got = 0
                try { while ($got -lt $chunk) { $k = $fs.Read($rb, $got, $chunk - $got); if ($k -le 0) { break }; $got += $k } }
                catch {
                    if (-not $sync.cached -and $i -eq 0) {
                        # unbuffered read refused (alignment) -> normal read
                        $fs.Dispose(); $fs = New-Object IO.FileStream($path, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::None, 4096); $sync.cached = $true
                        $got = 0; while ($got -lt $chunk) { $k = $fs.Read($rb, $got, $chunk - $got); if ($k -le 0) { break }; $got += $k }
                    } else { throw }
                }
                $sw.Stop()
                $sync.r = @($sync.r) + [int][math]::Round(64 / [math]::Max(0.001, $sw.Elapsed.TotalSeconds))
                if ($got -ne $chunk -or [BitConverter]::ToString($md5.ComputeHash($rb, 0, $chunk)) -ne $sums[$i % 4]) { $sync.bad = [int]$sync.bad + 1 }
                $sync.rdone = $i + 1
            }
        }
        if ($sync.stop) { $sync.state = 'stopped' } else { $sync.state = 'done' }
    } catch {
        $sync.err = ([string]$_.Exception.Message) -replace '[^A-Za-z0-9 .,:()_-]', ''
        $sync.state = 'error'
    } finally {
        if ($fs) { try { $fs.Dispose() } catch { } }
        try { Remove-Item -LiteralPath $path -Force -ErrorAction SilentlyContinue } catch { }
        $sync.sec = [int]$t0.Elapsed.TotalSeconds
    }
}
function Start-DiskTest([int]$mb) {
    if ($script:diskJob -and -not $script:diskJob.Handle.IsCompleted) { return 'busy' }
    $drv = $null
    try { $drv = Get-PSDrive -Name $env:TEMP.Substring(0, 1) -ErrorAction Stop } catch { }
    if (-not $drv) { return 'space' }
    $free = [int64]$drv.Free
    # leave at least 4 GB free after the test file (2 GB for the small speed check)
    if ($mb -le 0) { $mb = 4096 }
    $keep = 4GB; if ($mb -le 1024) { $keep = 2GB }
    $mb = [int][math]::Min($mb, [math]::Floor(($free - $keep) / 1MB / 64) * 64)
    if ($mb -lt 1024) { return 'space' }
    if ($script:diskJob) { try { $script:diskJob.PS.Dispose() } catch { } }
    $sync = [hashtable]::Synchronized(@{ state = 'run'; phase = 'prep'; done = 0; rdone = 0; total = [int]($mb / 64); w = @(); r = @(); bad = 0; cached = $false; err = ''; stop = $false; sec = 0; mb = $mb; drive = $env:TEMP.Substring(0, 2) })
    $script:diskSync = $sync
    $ps = [powershell]::Create()
    [void]$ps.AddScript($diskScript).AddArgument($sync).AddArgument($env:TEMP).AddArgument($mb)
    $script:diskJob = @{ PS = $ps; Handle = $ps.BeginInvoke() }
    return 'ok'
}
function Get-DiskTestJson {
    $x = $script:diskSync
    if (-not $x) { return '{"state":"none"}' }
    $o = [ordered]@{ state = $x.state; phase = $x.phase; done = $x.done; rdone = $x.rdone; total = $x.total; mb = $x.mb; drive = $x.drive;
                     w = @($x.w); r = @($x.r); bad = $x.bad; cached = [bool]$x.cached; err = $x.err; sec = $x.sec }
    return ($o | ConvertTo-Json -Compress)
}
function Stop-DiskTest {
    if ($script:diskSync) { $script:diskSync.stop = $true }
    if ($script:diskJob) {
        $n = 0
        while (-not $script:diskJob.Handle.IsCompleted -and $n -lt 40) { Start-Sleep -Milliseconds 250; $n++ }
    }
}
# leftovers from a test that was cut off (power off, window closed)
try { Get-ChildItem -Path $env:TEMP -Filter 'arlc_disk_*.tmp' -File -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue } catch { }

function Open-InBrowser([string]$target) {
    # explorer.exe hands the URL/file to the default browser as the normal (non-admin) user
    try { Start-Process -FilePath 'explorer.exe' -ArgumentList ('"' + $target + '"') -ErrorAction Stop }
    catch { Start-Process $target }
}

Write-Host ""
Write-Host "  ==========================================================" -ForegroundColor DarkGray
Write-Host "   A&R LapScope A-Z  v4.3  -  Laptop & PC Health Check - A to Z" -ForegroundColor Green
Write-Host "   Developed by A&R Solution BD  |  anwar.kus@gmail.com" -ForegroundColor Gray
Write-Host "  ==========================================================" -ForegroundColor DarkGray
Write-Host ""

# ---------------- Data folder on the pendrive ----------------
$dataDir = Join-Path $root 'Data'
$dataWarn = $false
try {
    New-Item -ItemType Directory -Path $dataDir -Force -ErrorAction Stop | Out-Null
    $probe = Join-Path $dataDir '.w'
    Set-Content -Path $probe -Value 'x' -ErrorAction Stop
    Remove-Item $probe -Force
} catch {
    $dataDir = Join-Path $env:TEMP 'LapScope_Data'
    $dataWarn = $true
    Write-Host "  ! Pendrive is write-protected or full - saving to $dataDir" -ForegroundColor Yellow
}
$lapDir = Join-Path $dataDir 'laptops'
$repDir = Join-Path $dataDir 'Reports'
New-Item -ItemType Directory -Path $lapDir -Force | Out-Null
New-Item -ItemType Directory -Path $repDir -Force | Out-Null

# ---------------- v4.2: Automatic update ----------------
# While LapScope is open a background job waits for internet, reads version.json (at most
# one successful check a day) and downloads a newer version to Data\update. The ZIP is used
# only when its SHA-256 equals the one in version.json on arsolutionbd.com. It is installed
# when LapScope closes, or at the next start. Only app\ and README.txt are replaced: never
# Data\, and never the two .bat files (Windows reads a running .bat from the disk).
$script:updJob = $null
$script:updSync = $null
$updScript = {
    param($sync, $c)
    function Get-Bytes([string]$url, [int]$max) {
        $q = [Net.WebRequest]::Create($url)
        $q.Timeout = 15000; $q.ReadWriteTimeout = 20000; $q.UserAgent = 'LapScope'
        $q.CachePolicy = New-Object Net.Cache.RequestCachePolicy([Net.Cache.RequestCacheLevel]::NoCacheNoStore)
        $a = $q.GetResponse()
        try {
            $st = $a.GetResponseStream(); $ms = New-Object IO.MemoryStream; $b = New-Object byte[] 65536
            while (($k = $st.Read($b, 0, $b.Length)) -gt 0) {
                $ms.Write($b, 0, $k)
                if ($ms.Length -gt $max -or $sync.stop) { throw 'stopped' }
            }
            return ,$ms.ToArray()
        } finally { $a.Close() }
    }
    try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch { }
    $fails = 0
    while (-not $sync.stop) {
        $found = ''
        try {
            if ([Net.NetworkInformation.NetworkInterface]::GetIsNetworkAvailable()) {
                $j = ConvertFrom-Json -InputObject ([Text.Encoding]::UTF8.GetString((Get-Bytes $c.info 65536))) -ErrorAction Stop
                $v = [string]$j.version
                if ($v -match '^\d{1,4}(\.\d{1,4}){1,3}$') {
                    $day = (Get-Date).ToString('yyyy-MM-dd', [Globalization.CultureInfo]::InvariantCulture)
                    if ([version]$v -le [version]$c.current) {
                        [IO.File]::WriteAllText($c.stamp, "$day $v"); $sync.state = 'current'; return
                    }
                    $found = $v; $sha = ([string]$j.sha256).ToUpperInvariant()
                    if (-not $c.canInstall -or $sha -notmatch '^[0-9A-F]{64}$') {
                        [IO.File]::WriteAllText($c.stamp, "$day $v"); $sync.version = $v; $sync.state = 'notify'; return
                    }
                    $zip = Get-Bytes $c.zip 20971520
                    $h = [BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($zip)) -replace '-', ''
                    if ($h -ne $sha) { throw 'hash' }
                    [void][IO.Directory]::CreateDirectory($c.dir)
                    $pj = Join-Path $c.dir 'pending.json'
                    if ([IO.File]::Exists($pj)) { [IO.File]::Delete($pj) }
                    [IO.File]::WriteAllBytes((Join-Path $c.dir 'LapScope.zip'), $zip)
                    [IO.File]::WriteAllText($pj, '{"version":"' + $v + '","sha256":"' + $sha + '"}')
                    [IO.File]::WriteAllText($c.stamp, "$day $v")
                    $sync.version = $v; $sync.state = 'ready'; return
                }
            }
        } catch {
            # a newer version is known but could not be downloaded: tell the user after 3 tries
            if ($found) { $fails++; if ($fails -ge 3) { $sync.version = $found; $sync.state = 'notify'; return } }
        }
        for ($i = 0; $i -lt $c.waitSec * 4 -and -not $sync.stop; $i++) { Start-Sleep -Milliseconds 250 }
    }
}
function Start-UpdateCheck {
    $sync = [hashtable]::Synchronized(@{ state = 'wait'; version = ''; stop = $false })
    $script:updSync = $sync
    $stamp = Join-Path $dataDir '.upcheck'
    try {
        $t = ([string](Get-Content -LiteralPath $stamp -TotalCount 1 -ErrorAction Stop)).Trim() -split ' '
        if ($t[0] -eq (Get-Date).ToString('yyyy-MM-dd', [Globalization.CultureInfo]::InvariantCulture)) {
            # already checked today
            $sync.state = 'current'
            if ([version]$t[1] -gt [version]$AppVersion) { $sync.version = $t[1]; $sync.state = 'notify' }
            return
        }
    } catch { }
    $cfg = @{ info = $UpdInfoUrl; zip = $UpdZipUrl; dir = (Join-Path $dataDir 'update'); stamp = $stamp; current = $AppVersion; canInstall = (-not $dataWarn); waitSec = 15 }
    try {
        $ps = [powershell]::Create()
        [void]$ps.AddScript($updScript).AddArgument($sync).AddArgument($cfg)
        $script:updJob = @{ PS = $ps; Handle = $ps.BeginInvoke() }
    } catch { }
}
function Stop-UpdateCheck {
    if ($script:updSync) { $script:updSync.stop = $true }
    if ($script:updJob) { $n = 0; while (-not $script:updJob.Handle.IsCompleted -and $n -lt 12) { Start-Sleep -Milliseconds 250; $n++ } }
}
# Installs a downloaded version. Returns $true when the files were replaced.
function Install-Update {
    $dir = Join-Path $dataDir 'update'; $pj = Join-Path $dir 'pending.json'; $zp = Join-Path $dir 'LapScope.zip'
    if ($dataWarn -or -not (Test-Path -LiteralPath $pj)) { return $false }
    $files = [ordered]@{}; $ver = ''
    try {
        $o = ConvertFrom-Json -InputObject (Read-Utf8 $pj) -ErrorAction Stop
        $ver = [string]$o.version
        if ([version]$ver -le [version]$AppVersion) { throw 'old' }
        $bytes = [IO.File]::ReadAllBytes($zp)
        $h = [BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($bytes)) -replace '-', ''
        if ($h -ne [string]$o.sha256) { throw 'hash' }
        Add-Type -AssemblyName System.IO.Compression -ErrorAction Stop
        $ms = New-Object IO.MemoryStream(,$bytes)
        $za = New-Object IO.Compression.ZipArchive($ms)
        foreach ($en in $za.Entries) {
            $n = $en.FullName.Replace('\', '/')
            if ($n -match '^LapScope/(app/[A-Za-z0-9_-]+\.(ps1|js|html|css|svg|png)|README\.txt)$') {
                $m2 = New-Object IO.MemoryStream; $es = $en.Open(); $es.CopyTo($m2); $es.Close()
                $files[$n.Substring(9)] = $m2.ToArray()
            }
        }
        foreach ($need in 'app/checker.ps1', 'app/core.js', 'app/report.html', 'app/compare.html') {
            if (-not $files.Contains($need) -or $files[$need].Length -lt 1000) { throw 'incomplete' }
        }
        $src = [Text.Encoding]::UTF8.GetString($files['app/checker.ps1']).TrimStart([char]0xFEFF)
        if (-not $src.Contains("`$AppVersion = '$ver'")) { throw 'version' }
        $tk = $null; $er = $null
        [void][Management.Automation.Language.Parser]::ParseInput($src, [ref]$tk, [ref]$er)
        if (@($er).Count -gt 0) { throw 'syntax' }
    } catch {
        # damaged or not newer: drop it and check again at the next start
        Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction SilentlyContinue
        Remove-Item -LiteralPath (Join-Path $dataDir '.upcheck') -Force -ErrorAction SilentlyContinue
        return $false
    }
    try {
        # everything is written next to the old files first, then swapped in; checker.ps1 last,
        # so an interrupted update is simply repeated at the next start
        $names = @($files.Keys | Where-Object { $_ -ne 'app/checker.ps1' }) + 'app/checker.ps1'
        foreach ($n in $names) { [IO.File]::WriteAllBytes((Join-Path $root ($n + '.new')), $files[$n]) }
        foreach ($n in $names) { Move-Item -LiteralPath (Join-Path $root ($n + '.new')) -Destination (Join-Path $root $n) -Force -ErrorAction Stop }
        Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction SilentlyContinue
        Write-Host "  > LapScope was updated to version $ver" -ForegroundColor Green
        return $true
    } catch { return $false }
}
if (Install-Update) {
    # start again with the new files
    & (Join-Path $app 'checker.ps1') -Mode $Mode
    exit
}
Start-UpdateCheck

# ---------------- v4.0 Pro licence helpers ----------------
function Get-DeviceId {
    # the pendrive's volume serial (it changes when the pendrive is formatted)
    try {
        $drv = ([IO.Path]::GetPathRoot($root)).TrimEnd('\')
        if ($drv -match '^[A-Za-z]:$') {
            $ld = @(Q 'Win32_LogicalDisk' 'root\cimv2' "DeviceID='$drv'")[0]
            $vs = (Str $ld.VolumeSerialNumber) -replace '[^0-9A-Fa-f]', ''
            if ($vs) { return $vs.ToUpperInvariant() }
        }
    } catch {}
    return ''
}
function Get-Today {
    # "today" for the free period: never earlier than the last date this pendrive saw,
    # so turning the clock back does not extend it (a far-future clock is not remembered)
    $inv = [Globalization.CultureInfo]::InvariantCulture
    $now = (Get-Date).Date; $t = $now; $seen = $null
    $seenP = Join-Path $dataDir '.seen'
    try {
        if (Test-Path -LiteralPath $seenP) {
            $seen = [datetime]::ParseExact(([string](Get-Content -LiteralPath $seenP -TotalCount 1)).Trim(), 'yyyy-MM-dd', $inv)
            if ($seen -gt $t) { $t = $seen }
        }
    } catch { $seen = $null }
    try {
        if (-not $seen -or ($now -gt $seen -and ($now - $seen).TotalDays -le 400)) {
            Set-Content -LiteralPath $seenP -Value $now.ToString('yyyy-MM-dd', $inv) -Encoding ASCII
        }
    } catch {}
    return $t.ToString('yyyy-MM-dd', $inv)
}
function Read-License {
    $lp = Join-Path $dataDir 'license.json'
    try {
        if (Test-Path -LiteralPath $lp) {
            $t = Read-Utf8 $lp
            $null = ConvertFrom-Json -InputObject $t -ErrorAction Stop
            return $t.Replace('</', '<\/')
        }
    } catch {}
    return 'null'
}
function Fill-Licence([string]$html) {
    $lk = 'false'
    if (Test-Path -LiteralPath (Join-Path $dataDir 'license.locked')) { $lk = 'true' }
    return $html.Replace("/*__DEVICE__*/''", "'" + $script:deviceId + "'").Replace("/*__TODAY__*/''", "'" + $script:today + "'").Replace('/*__LIC__*/null', (Read-License)).Replace('/*__LICLOCK__*/false', $lk)
}
function Use-Tls12 {
    try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch {}
}
function Check-LicenseOnline {
    # once a week, if there is a licence and internet: has the code been locked (shared)?
    $lp = Join-Path $dataDir 'license.json'
    if (-not (Test-Path -LiteralPath $lp)) { return }
    $cp = Join-Path $dataDir '.licheck'
    try { if ((Test-Path -LiteralPath $cp) -and ((Get-Date) - (Get-Item -LiteralPath $cp).LastWriteTime).TotalDays -lt 7) { return } } catch {}
    try {
        $lic = ConvertFrom-Json -InputObject (Read-Utf8 $lp)
        Use-Tls12
        $body = @{ code = [string]$lic.code; device = $script:deviceId; app = $AppVersion } | ConvertTo-Json -Compress
        $resp = Invoke-WebRequest -Uri "$LicApi/check" -Method Post -Body $body -ContentType 'application/json' -UseBasicParsing -TimeoutSec 4 -ErrorAction Stop
        $o = ConvertFrom-Json -InputObject $resp.Content -ErrorAction Stop
        if ([string]$o.status -eq 'locked') { Move-Item -LiteralPath $lp -Destination (Join-Path $dataDir 'license.locked') -Force }
        Set-Content -LiteralPath $cp -Value 'checked' -Encoding ASCII
    } catch {}
}
$script:deviceId = Get-DeviceId
$script:today = Get-Today

function Rebuild-LaptopsJs {
    $items = @(Get-ChildItem -Path $lapDir -Filter '*.hw.json' -ErrorAction SilentlyContinue | Sort-Object LastWriteTime)
    $sb = New-Object Text.StringBuilder
    [void]$sb.Append("/* A&R LapScope A-Z - saved laptops (auto-generated, do not edit) */`nwindow.AR_LAPTOPS = [`n")
    $first = $true
    foreach ($f in $items) {
        $lid = $f.Name.Substring(0, $f.Name.Length - 8)
        $hw = Read-Utf8 $f.FullName
        $st = 'null'
        $sp = Join-Path $lapDir "$lid.state.json"
        if (Test-Path -LiteralPath $sp) { $st = Read-Utf8 $sp }
        if (-not $first) { [void]$sb.Append(",`n") }
        $first = $false
        [void]$sb.Append('{"id":"' + $lid + '","hw":' + $hw + ',"state":' + $st + '}')
    }
    [void]$sb.Append("`n];`n")
    Write-Atomic (Join-Path $dataDir 'laptops.js') $sb.ToString()
}

function Build-Report([string]$lid, [bool]$offline, [string]$tok = '') {
    $tplPath = Join-Path $app 'report.html'
    $hwPath = Join-Path $lapDir "$lid.hw.json"
    if (-not $lid -or -not (Test-Path -LiteralPath $tplPath) -or -not (Test-Path -LiteralPath $hwPath)) { return $null }
    $tpl = Read-Utf8 $tplPath
    $hw = (Read-Utf8 $hwPath).Replace('</', '<\/')
    $st = 'null'
    $sp = Join-Path $lapDir "$lid.state.json"
    if (Test-Path -LiteralPath $sp) { $st = (Read-Utf8 $sp).Replace('</', '<\/') }
    $html = $tpl.Replace('/*__DATA__*/null', $hw).Replace('/*__STATE__*/null', $st).Replace("/*__TOKEN__*/''", "'" + $tok + "'").Replace("/*__ID__*/''", "'" + $lid + "'")
    if ($offline) {
        $core = Read-Utf8 (Join-Path $app 'core.js')
        $html = $html.Replace('<script src="core.js"></script>', "<script>`n" + $core + "`n</script>").Replace('/*__OFFLINE__*/false', 'true')
    }
    return (Fill-Licence $html)
}

$id = ''
if ($Mode -ne 'compare') {
Write-Host "  Checking this laptop, please wait (20-40 sec) ..." -ForegroundColor Green
Write-Host ""
$d = [ordered]@{}
$d.version   = $AppVersion
$d.generated = (Get-Date).ToString('yyyy-MM-dd HH:mm')
$d.isAdmin   = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
$d.psVersion = "$($PSVersionTable.PSVersion)"
# v3.3: first temperature reading now, second at the end of the scan (a stuck sensor never changes)
$thermA = @(Read-Thermal); $thermT0 = Get-Date

# ---------------- System / BIOS / Windows ----------------
Say 'System, BIOS, Windows'
$cs = @(Q 'Win32_ComputerSystem')[0]
try {
    $bios = @(Q 'Win32_BIOS')[0]
    $os   = @(Q 'Win32_OperatingSystem')[0]
    $bb   = @(Q 'Win32_BaseBoard')[0]
    $enc  = @(Q 'Win32_SystemEnclosure')[0]
    $prod = @(Q 'Win32_ComputerSystemProduct')[0]
    $d.system = [ordered]@{
        manufacturer = Str $cs.Manufacturer
        model        = Str $cs.Model
        family       = Str $cs.SystemFamily
        sku          = Str $cs.SystemSKUNumber
        serial       = Str $bios.SerialNumber
        enclosureSerial = Str $enc.SerialNumber
        assetTag     = Str $enc.SMBIOSAssetTag
        productName  = Str $prod.Name
        productVersion = Str $prod.Version
        uuid         = Str $prod.UUID
        boardVersion = Str $bb.Version
        boardSerial  = Str $bb.SerialNumber
        chassis      = @($enc.ChassisTypes)
        pcSystemType = $cs.PCSystemType
        board        = ((Str $bb.Manufacturer) + ' ' + (Str $bb.Product)).Trim()
        biosVersion  = Str $bios.SMBIOSBIOSVersion
        biosDate     = D $bios.ReleaseDate 'yyyy-MM-dd'
        firmware     = Str $env:firmware_type
        os           = Str $os.Caption
        osVersion    = Str $os.Version
        osArch       = Str $os.OSArchitecture
        osInstall    = D $os.InstallDate 'yyyy-MM-dd'
        lastBoot     = D $os.LastBootUpTime 'yyyy-MM-dd HH:mm'
        computerName = Str $env:COMPUTERNAME
        userName     = Str $env:USERNAME
    }
} catch { $d.system = @{ error = "$_" } }

try {
    $lic = @(Q 'SoftwareLicensingProduct' 'root\cimv2' "PartialProductKey IS NOT NULL AND ApplicationID='55c92734-d682-4d71-983e-d6ec3f16059f'")[0]
    $svc = @(Q 'SoftwareLicensingService')[0]
    # Unofficial Windows: volume (GVLK/KMS) licence on a non-office laptop, or a
    # known KMS activator left on the disk (KMSpico, KMSAuto, AutoKMS, MAS KMS tasks)
    $kmsHost = Str $lic.KeyManagementServiceMachine
    if (-not $kmsHost) { $kmsHost = Str $lic.DiscoveredKeyManagementServiceMachineName }
    if (-not $kmsHost) { $kmsHost = Str $svc.KeyManagementServiceMachine }
    $actPaths = @("$env:windir\SECOH-QAD.exe", "$env:windir\SECOH-QAD.dll", "$env:windir\KMSAutoS", "$env:ProgramData\KMSAutoS",
                  "$env:ProgramData\KMSAuto", "$env:ProgramFiles\KMSpico", "$env:windir\System32\Tasks\AutoKMS",
                  "$env:windir\System32\Tasks\AutoPico Daily Restart", "$env:windir\System32\Tasks\KMSAutoNet",
                  "$env:windir\System32\Tasks\Activation-Renewal", "$env:windir\System32\Tasks\Activation-Run_Once")
    if (${env:ProgramFiles(x86)}) { $actPaths += "${env:ProgramFiles(x86)}\KMSpico" }
    $activators = @($actPaths | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | ForEach-Object { Split-Path $_ -Leaf })
    $activators += @(@('KMSELDI', 'Service KMSELDI', 'KMSEmulator') | Where-Object { Get-Service -Name $_ -ErrorAction SilentlyContinue })
    $chan = Str $lic.ProductKeyChannel
    $unofficial = ($activators.Count -gt 0) -or (($chan -match 'GVLK') -and -not [bool]$cs.PartOfDomain)
    $d.windows = [ordered]@{
        activated     = ($lic.LicenseStatus -eq 1)
        licenseStatus = $lic.LicenseStatus
        channel       = $chan
        oemKeyInBios  = Str $svc.OA3xOriginalProductKeyDescription
        kmsHost       = $kmsHost
        graceMinutes  = $lic.GracePeriodRemaining
        activators    = @($activators | Sort-Object -Unique)
        unofficial    = [bool]$unofficial
    }
} catch { $d.windows = @{ error = "$_" } }

# ---------------- CPU ----------------
Say 'Processor'
try {
    $cpu = @(Q 'Win32_Processor')[0]
    $d.cpu = [ordered]@{
        name       = Str $cpu.Name
        maker      = Str $cpu.Manufacturer
        cores      = $cpu.NumberOfCores
        threads    = $cpu.NumberOfLogicalProcessors
        maxMHz     = $cpu.MaxClockSpeed
        currentMHz = $cpu.CurrentClockSpeed
        load       = $cpu.LoadPercentage
        socket     = Str $cpu.SocketDesignation
    }
} catch { $d.cpu = @{ error = "$_" } }

# ---------------- RAM ----------------
Say 'Memory (RAM)'
try {
    $mods = @(Q 'Win32_PhysicalMemory' | ForEach-Object {
        [ordered]@{
            gb       = [math]::Round(([double]$_.Capacity) / 1GB, 1)
            speed    = $_.ConfiguredClockSpeed
            maxSpeed = $_.Speed
            maker    = Str $_.Manufacturer
            part     = Str $_.PartNumber
            slot     = Str $_.DeviceLocator
            type     = $_.SMBIOSMemoryType
            oldType  = $_.MemoryType
            form     = $_.FormFactor
            sn       = Str $_.SerialNumber
        }
    })
    $slots = @(Q 'Win32_PhysicalMemoryArray' | Measure-Object -Property MemoryDevices -Sum).Sum
    $sum = 0; foreach ($m in $mods) { $sum += $m.gb }
    $d.ram = [ordered]@{
        totalGB  = $sum
        usableGB = [math]::Round(([double]$cs.TotalPhysicalMemory) / 1GB, 1)
        slots    = $slots
        modules  = $mods
    }
} catch { $d.ram = @{ error = "$_" } }

# ---------------- GPU ----------------
Say 'Graphics'
try {
    $vram = @{}
    Get-ChildItem 'HKLM:\SYSTEM\ControlSet001\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}' -ErrorAction SilentlyContinue | ForEach-Object {
        try {
            $p = Get-ItemProperty $_.PSPath -ErrorAction Stop
            $m = $p.'HardwareInformation.qwMemorySize'
            if ($m -and $p.DriverDesc -and ($m -is [long] -or $m -is [int] -or $m -is [uint64])) { $vram[(Str $p.DriverDesc)] = [math]::Round([double]$m / 1GB, 1) }
        } catch { }
    }
    $d.gpu = @(Q 'Win32_VideoController' | ForEach-Object {
        $n = Str $_.Name
        [ordered]@{
            name    = $n
            driver  = Str $_.DriverVersion
            res     = "$($_.CurrentHorizontalResolution) x $($_.CurrentVerticalResolution)"
            refresh = $_.CurrentRefreshRate
            vramGB  = $vram[$n]
            status  = Str $_.Status
            errCode = $_.ConfigManagerErrorCode
        }
    })
} catch { $d.gpu = @() }

# ---------------- Display panel (EDID) ----------------
Say 'Display panel'
try {
    $sizes = @{}
    Q 'WmiMonitorBasicDisplayParams' 'root\wmi' | ForEach-Object {
        $w = [double]$_.MaxHorizontalImageSize; $h = [double]$_.MaxVerticalImageSize
        if ($w -gt 0 -and $h -gt 0) { $sizes[$_.InstanceName] = [math]::Round([math]::Sqrt($w * $w + $h * $h) / 2.54, 1) }
    }
    $d.monitors = @(Q 'WmiMonitorID' 'root\wmi' | ForEach-Object {
        [ordered]@{
            maker   = DecodeArr $_.ManufacturerName
            name    = DecodeArr $_.UserFriendlyName
            product = DecodeArr $_.ProductCodeID
            serial  = DecodeArr $_.SerialNumberID
            year    = $_.YearOfManufacture
            week    = $_.WeekOfManufacture
            inches  = $sizes[$_.InstanceName]
        }
    })
} catch { $d.monitors = @() }

# ---------------- Storage ----------------
Say 'Storage health'
try {
    $sysDisk = ''
    try { $sysDisk = Str (Get-Partition -DriveLetter $env:SystemDrive.Substring(0, 1) -ErrorAction Stop).DiskNumber } catch { }
    $d.disks = @(Get-PhysicalDisk | Where-Object { $_ } | ForEach-Object {
        $r = $_ | Get-StorageReliabilityCounter
        $ln = $null; if ((Str $_.BusType) -match 'NVMe|RAID') { $ln = Get-NvmeLink (Str $_.DeviceId) }
        [ordered]@{
            name         = Str $_.FriendlyName
            media        = Str $_.MediaType
            bus          = Str $_.BusType
            sizeGB       = [math]::Round(([double]$_.Size) / 1e9)
            health       = Str $_.HealthStatus
            opStatus     = Str ($_.OperationalStatus -join ',')
            firmware     = Str $_.FirmwareVersion
            sn           = Str $_.SerialNumber
            powerOnHours = $r.PowerOnHours
            tempC        = $r.Temperature
            tempMaxC     = $r.TemperatureMax
            wear         = $r.Wear
            readErr      = $r.ReadErrorsTotal
            writeErr     = $r.WriteErrorsTotal
            readErrUnc   = $r.ReadErrorsUncorrected
            writeErrUnc  = $r.WriteErrorsUncorrected
            startStop    = $r.StartStopCycleCount
            powerCycles  = $r.PowerCycleCount
            sys          = ($sysDisk -ne '' -and (Str $_.DeviceId) -eq $sysDisk)
            pcie         = $ln
        }
    })
    if ($d.disks.Count -eq 0) {
        # Windows without Storage module: basic info only
        $d.disks = @(Q 'Win32_DiskDrive' | ForEach-Object {
            [ordered]@{ name = Str $_.Model; media = Str $_.MediaType; bus = Str $_.InterfaceType; sizeGB = [math]::Round(([double]$_.Size) / 1e9); health = Str $_.Status }
        })
    }
    $d.volumes = @(Q 'Win32_LogicalDisk' 'root\cimv2' 'DriveType=3' | ForEach-Object {
        [ordered]@{ drive = Str $_.DeviceID; sizeGB = [math]::Round(([double]$_.Size) / 1e9); freeGB = [math]::Round(([double]$_.FreeSpace) / 1e9); fs = Str $_.FileSystem }
    })
} catch { $d.disks = @() }

# ---------------- Battery ----------------
Say 'Battery'
$bat = [ordered]@{ present = $false; batteries = @() }
try {
    $wb = @(Q 'Win32_Battery')
    if ($wb.Count -gt 0) {
        $bat.present = $true
        $bat.chargePercent = $wb[0].EstimatedChargeRemaining
        $bat.statusCode = $wb[0].BatteryStatus
    }
    $xmlPath = Join-Path $env:TEMP 'arlc_battery.xml'
    Remove-Item $xmlPath -Force
    & powercfg /batteryreport /xml /output "$xmlPath" | Out-Null
    Start-Sleep -Milliseconds 800
    if (Test-Path $xmlPath) {
        $x = New-Object xml
        $x.Load($xmlPath)
        $list = @($x.BatteryReport.Batteries.Battery | Where-Object { $_ })
        $bat.batteries = @($list | ForEach-Object {
            [ordered]@{
                id           = Str $_.Id
                maker        = Str $_.Manufacturer
                serial       = Str $_.SerialNumber
                chemistry    = Str $_.Chemistry
                manufactured = Str $_.ManufactureDate
                design       = [int64]("0" + (Str $_.DesignCapacity))
                full         = [int64]("0" + (Str $_.FullChargeCapacity))
                cycles       = Str $_.CycleCount
            }
        })
        if ($bat.batteries.Count -gt 0) { $bat.present = $true }
        Remove-Item $xmlPath -Force
    }
    # Fill gaps from the battery's own chip data (many laptops leave cycles / maker /
    # date out of the report; HP often reports 0 cycles)
    if ($bat.batteries.Count -gt 0) {
        $b0 = $bat.batteries[0]
        $sd0 = @(Q 'BatteryStaticData' 'root\wmi')[0]
        $cc0 = @(Q 'BatteryCycleCount' 'root\wmi')[0]
        if (((-not (Str $b0.cycles)) -or ((Str $b0.cycles) -eq '0')) -and $cc0 -and ([int]$cc0.CycleCount -gt 0)) { $b0.cycles = Str $cc0.CycleCount }
        if ((-not (Str $b0.manufactured)) -and $sd0) { $b0.manufactured = D $sd0.ManufactureDate 'yyyy-MM-dd' }
        if ((-not (Str $b0.maker)) -and $sd0) { $b0.maker = Str $sd0.ManufactureName }
    }
    $st = @(Q 'BatteryStatus' 'root\wmi')[0]
    if ($st) {
        $bat.live = [ordered]@{
            powerOnline   = $st.PowerOnline
            charging      = $st.Charging
            discharging   = $st.Discharging
            chargeRate    = $st.ChargeRate
            dischargeRate = $st.DischargeRate
            voltage       = $st.Voltage
            remaining     = $st.RemainingCapacity
        }
    }
    if ($bat.batteries.Count -eq 0) {
        $sd = @(Q 'BatteryStaticData' 'root\wmi')[0]
        $fc = @(Q 'BatteryFullChargedCapacity' 'root\wmi')[0]
        $cc = @(Q 'BatteryCycleCount' 'root\wmi')[0]
        if ($sd -and $fc) {
            $bat.present = $true
            $bat.batteries = @([ordered]@{
                id = Str $sd.DeviceName; maker = Str $sd.ManufactureName; serial = Str $sd.SerialNumber
                chemistry = ''; manufactured = ''
                design = [int64]$sd.DesignedCapacity; full = [int64]$fc.FullChargedCapacity; cycles = Str $cc.CycleCount
            })
        }
    }
} catch { $bat.error = "$_" }
$d.battery = $bat

# ---------------- Devices present / broken ----------------
Say 'Devices and drivers'
try {
    $pnp = @(Q 'Win32_PnPEntity')
    $d.problemDevices = @($pnp | Where-Object { $null -ne $_.ConfigManagerErrorCode -and $_.ConfigManagerErrorCode -ne 0 } | ForEach-Object {
        [ordered]@{ name = Str $_.Name; code = $_.ConfigManagerErrorCode; cls = Str $_.PNPClass }
    })
    $nics = @(Q 'Win32_NetworkAdapter' 'root\cimv2' 'PhysicalAdapter=True')
    $bt = @($pnp | Where-Object { $_.PNPClass -eq 'Bluetooth' -and ($_.Service -eq 'BTHUSB' -or $_.Service -eq 'BthMini' -or $_.Name -match 'Bluetooth.*(Radio|Adapter)|Wireless Bluetooth') })
    if ($bt.Count -eq 0) { $bt = @($pnp | Where-Object { $_.PNPClass -eq 'Bluetooth' -and $_.Name -notmatch 'Enumerator|Protocol|Service|RFCOMM|LE Generic|Avrcp|Gateway|Hands-Free|A2DP|Identification|Transport' }) }
    $d.devices = [ordered]@{
        camera      = Names ($pnp | Where-Object { $_.PNPClass -eq 'Camera' -or ($_.PNPClass -eq 'Image' -and $_.Name -notmatch 'scan|print') })
        bluetooth   = Names $bt
        fingerprint = Names ($pnp | Where-Object { $_.PNPClass -eq 'Biometric' })
        touchscreen = Names ($pnp | Where-Object { $_.Name -match 'touch ?screen' })
        audio       = Names @(Q 'Win32_SoundDevice')
        wifi        = Names ($nics | Where-Object { $_.Name -match 'Wi-?Fi|Wireless|802\.11|WLAN' })
        ethernet    = Names ($nics | Where-Object { $_.Name -match 'Ethernet|GbE|Gigabit|Family Controller|LAN' -and $_.Name -notmatch 'Virtual|Bluetooth|Wireless|Wi-?Fi' })
        keyboard    = Names @(Q 'Win32_Keyboard')
        pointing    = Names @(Q 'Win32_PointingDevice')
        cardReader  = Names ($pnp | Where-Object { $_.Name -match 'card reader|SD Host|SDXC|Memory Card' })
    }
} catch { $d.problemDevices = @() }

# ---------------- Security, locks, company ownership ----------------
Say 'Security and lock checks'
$sec = [ordered]@{}
try {
    # TPM
    $tpm = @(Q 'Win32_Tpm' 'root\cimv2\Security\MicrosoftTpm')[0]
    $sec.tpm = ''; $sec.tpmEnabled = $null
    if ($tpm) { $sec.tpm = Str $tpm.SpecVersion; $sec.tpmEnabled = $tpm.IsEnabled_InitialValue }
    # Secure Boot (throws on Legacy BIOS / non-admin)
    $sb = $null
    try { $sb = Confirm-SecureBootUEFI -ErrorAction Stop } catch { $sb = $null }
    $sec.secureBoot = $sb
    # BitLocker / device encryption
    $sec.bitlocker = @(Q 'Win32_EncryptableVolume' 'root\cimv2\Security\MicrosoftVolumeEncryption' | ForEach-Object {
        [ordered]@{ drive = Str $_.DriveLetter; protection = $_.ProtectionStatus; conversion = $_.ConversionStatus }
    })
    # BIOS password - vendor WMI (best effort)
    $bp = [ordered]@{ checked = $false; set = $null; vendor = ''; detail = '' }
    $lp = @(Q 'Lenovo_BiosPasswordSettings' 'root\wmi')[0]
    if ($lp) {
        $pst = [int]$lp.PasswordState
        $bp.checked = $true; $bp.vendor = 'Lenovo'; $bp.set = ($pst -ne 0); $bp.detail = "PasswordState=$pst"
    }
    $hpw = @(Q 'HP_BIOSPassword' 'root\HP\InstrumentedBIOS')
    if ($hpw.Count -gt 0) {
        $setNames = @($hpw | Where-Object { [int]$_.IsSet -eq 1 } | ForEach-Object { Str $_.Name })
        $bp.checked = $true; $bp.vendor = 'HP'; $bp.set = ($setNames.Count -gt 0); $bp.detail = ($setNames -join ', ')
    }
    $dpw = @(Q 'PasswordObject' 'root\dcim\sysman\wmisecurity')
    if ($dpw.Count -gt 0) {
        $setNames = @($dpw | Where-Object { [int]$_.IsPasswordSet -eq 1 } | ForEach-Object { Str $_.NameId })
        $bp.checked = $true; $bp.vendor = 'Dell'; $bp.set = ($setNames.Count -gt 0); $bp.detail = ($setNames -join ', ')
    } else {
        $dcm = @(Q 'DCIM_BIOSPassword' 'root\dcim\sysman')
        if ($dcm.Count -gt 0) {
            $setNames = @($dcm | Where-Object { "$($_.IsSet)" -match 'True|1' } | ForEach-Object { Str $_.AttributeName })
            $bp.checked = $true; $bp.vendor = 'Dell'; $bp.set = ($setNames.Count -gt 0); $bp.detail = ($setNames -join ', ')
        }
    }
    $sec.biosPw = $bp
    # Company / school ownership
    $corp = [ordered]@{
        domainJoined = [bool]$cs.PartOfDomain
        domain       = Str $cs.Domain
        azureJoined  = $false; workplaceJoined = $false; tenant = ''
        autopilotTenant = ''; mdm = @(); computrace = $false
    }
    $ds = ''
    if (Get-Command dsregcmd -ErrorAction SilentlyContinue) { $ds = (& dsregcmd /status 2>$null) -join "`n" }
    if ($ds) {
        $corp.azureJoined     = ($ds -match 'AzureAdJoined\s*:\s*YES')
        $corp.workplaceJoined = ($ds -match 'WorkplaceJoined\s*:\s*YES')
        if ($ds -match 'TenantName\s*:\s*([^\r\n]+)') { $corp.tenant = $matches[1].Trim() }
    }
    $ap = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Provisioning\Diagnostics\Autopilot' -ErrorAction SilentlyContinue
    if ($ap) { $corp.autopilotTenant = Str $ap.CloudAssignedTenantDomain }
    # Real MDM enrollments only. Every Windows has built-in entries such as
    # "Cloud Authority", "Deploy Authority", "Local Authority" - those are NOT a
    # company. Count an entry when it is Intune ("MS DM Server") or has a user (UPN).
    $corp.mdm = @(Get-ChildItem 'HKLM:\SOFTWARE\Microsoft\Enrollments' -ErrorAction SilentlyContinue | ForEach-Object {
        Get-ItemProperty $_.PSPath -ErrorAction SilentlyContinue
    } | Where-Object {
        $prov = ''
        if ($_) { $prov = Str $_.ProviderID }
        $prov -and ($prov -notmatch 'Authority$') -and (($prov -eq 'MS DM Server') -or (Str $_.UPN))
    } | ForEach-Object {
        $u = Str $_.UPN
        if ($u) { (Str $_.ProviderID) + ' / ' + $u } else { Str $_.ProviderID }
    } | Sort-Object -Unique)
    $corp.computrace = (Test-Path "$env:windir\System32\rpcnet.exe") -or (Test-Path "$env:windir\System32\rpcnetp.exe")
    $sec.corp = $corp
} catch { $sec.error = "$_" }
$d.security = $sec

# ---------------- Crash / shutdown history ----------------
Say 'Crash history (last 90 days)'
try {
    $since = (Get-Date).AddDays(-90)
    $bsod = @(Get-WinEvent -FilterHashtable @{ LogName = 'System'; Id = 1001; ProviderName = 'Microsoft-Windows-WER-SystemErrorReporting'; StartTime = $since } -ErrorAction SilentlyContinue)
    $kp   = @(Get-WinEvent -FilterHashtable @{ LogName = 'System'; Id = 41; ProviderName = 'Microsoft-Windows-Kernel-Power'; StartTime = $since } -ErrorAction SilentlyContinue)
    $whea = @(Get-WinEvent -FilterHashtable @{ LogName = 'System'; ProviderName = 'Microsoft-Windows-WHEA-Logger'; StartTime = $since } -ErrorAction SilentlyContinue)
    $oldest = Get-WinEvent -LogName System -MaxEvents 1 -Oldest -ErrorAction SilentlyContinue
    $lastB = ''; if ($bsod.Count -gt 0) { $lastB = D $bsod[0].TimeCreated 'yyyy-MM-dd' }
    $logS = ''; if ($oldest) { $logS = D $oldest.TimeCreated 'yyyy-MM-dd' }
    $d.events = [ordered]@{ bsod = $bsod.Count; lastBsod = $lastB; unexpected = $kp.Count; whea = $whea.Count; logStart = $logS }
} catch { $d.events = @{ error = "$_" } }

# ---------------- v4.1: last Windows Memory Diagnostic result (System log) ----------------
# 1101/1201 = no errors, 1102/1202 = errors found; newest first
$d.memdiag = $null
try {
    $md = @(Get-WinEvent -FilterHashtable @{ LogName = 'System'; ProviderName = 'Microsoft-Windows-MemoryDiagnostics-Results'; Id = 1101, 1102, 1201, 1202 } -MaxEvents 6 -ErrorAction SilentlyContinue)
    if ($md.Count -gt 0) {
        $e = $md[0]
        $d.memdiag = [ordered]@{ ok = ($e.Id -eq 1101 -or $e.Id -eq 1201); id = [int]$e.Id; date = D $e.TimeCreated 'yyyy-MM-dd HH:mm' }
    }
} catch { $d.memdiag = $null }

# ---------------- Temperature (if firmware exposes it) ----------------
# v3.3: each zone read twice (start and end of the scan); the report prefers the CPU zone,
# spots a stuck sensor, and reads it live during the stress test (/api/temp)
try {
    $thermB = @(Read-Thermal)
    $d.thermalGapSec = [int]((Get-Date) - $thermT0).TotalSeconds
    $d.thermalZones = @(foreach ($z in $thermB) {
        $a = @($thermA | Where-Object { $_.n -eq $z.n })[0]; $t1 = $null; if ($a) { $t1 = $a.t }
        [ordered]@{ n = $z.n; t1 = $t1; t2 = $z.t }
    })
    $d.thermal = @($thermB | ForEach-Object { $_.t })
} catch { $d.thermal = @(); $d.thermalZones = @() }

# ---------------- Save this laptop to the pendrive ----------------
Say 'Saving to the pendrive'
$serialRaw = Str $d.system.serial
$generic = $serialRaw -match '^(|to be filled.*|default string|system serial number|none|n/a|0+|123456789|0123456789|chassis serial number|not specified|oem|serial number)$'
if (-not $generic) { $id = Safe-Id $serialRaw }
if (-not $id) {
    $seed = (Str $d.system.uuid) + '|' + (Str $d.system.model) + '|' + (Str $d.system.board) + '|' + (Str $d.cpu.name)
    $sha = [Security.Cryptography.SHA1]::Create()
    $hash = $sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($seed))
    $id = 'PC-' + (-join ($hash[0..5] | ForEach-Object { $_.ToString('x2') }))
}
$d.id = $id
$d.dataWarn = $dataWarn
if ($d.battery.present) {
    $batName = "Battery_$id.html"
    & powercfg /batteryreport /output (Join-Path $repDir $batName) | Out-Null
    if (Test-Path (Join-Path $repDir $batName)) { $d.batteryReportFile = $batName }
}
$json = $d | ConvertTo-Json -Depth 8 -Compress
Write-Atomic (Join-Path $lapDir "$id.hw.json") $json
$offlineHtml = Build-Report $id $true
if ($offlineHtml) { Write-Atomic (Join-Path $repDir "Report_$id.html") $offlineHtml }
Write-Host "    Saved as: $id" -ForegroundColor Gray
}

Rebuild-LaptopsJs
Check-LicenseOnline

# ======================================================================
#  Local save service (127.0.0.1 only) - lets the browser save results
# ======================================================================
function Send-Bytes($s, [int]$code, [string]$ctype, [byte[]]$bytes, [string]$extra = '') {
    $reasons = @{ 200 = 'OK'; 302 = 'Found'; 400 = 'Bad Request'; 403 = 'Forbidden'; 404 = 'Not Found'; 405 = 'Method Not Allowed'; 500 = 'Server Error' }
    $reason = $reasons[$code]; if (-not $reason) { $reason = 'OK' }
    if ($null -eq $bytes) { $bytes = New-Object byte[] 0 }
    $hdr = "HTTP/1.1 $code $reason`r`nContent-Type: $ctype`r`nContent-Length: $($bytes.Length)`r`nCache-Control: no-store`r`nX-Content-Type-Options: nosniff`r`nConnection: close`r`n" + $extra + "`r`n"
    $hb = [Text.Encoding]::ASCII.GetBytes($hdr)
    try {
        $s.Write($hb, 0, $hb.Length)
        if ($bytes.Length -gt 0) { $s.Write($bytes, 0, $bytes.Length) }
        $s.Flush()
    } catch { }
}
function Send-Text($s, [int]$code, [string]$ctype, [string]$text, [string]$extra = '') {
    if ($ctype -notmatch 'charset') { $ctype = "$ctype; charset=utf-8" }
    Send-Bytes $s $code $ctype ([Text.Encoding]::UTF8.GetBytes($text)) $extra
}
function Read-Request($s) {
    $ms = New-Object IO.MemoryStream
    $buf = New-Object byte[] 16384
    $hEnd = -1
    while ($hEnd -lt 0) {
        $n = 0
        try { $n = $s.Read($buf, 0, $buf.Length) } catch { return $null }
        if ($n -le 0) { return $null }
        $ms.Write($buf, 0, $n)
        $hEnd = [Text.Encoding]::ASCII.GetString($ms.ToArray()).IndexOf("`r`n`r`n")
        if ($hEnd -lt 0 -and $ms.Length -gt 65536) { return $null }
    }
    $all = $ms.ToArray()
    $lines = [Text.Encoding]::ASCII.GetString($all, 0, $hEnd) -split "`r`n"
    $first = $lines[0] -split ' '
    if ($first.Count -lt 2) { return $null }
    $h = @{}
    for ($i = 1; $i -lt $lines.Count; $i++) {
        $c = $lines[$i].IndexOf(':')
        if ($c -gt 0) { $h[$lines[$i].Substring(0, $c).Trim().ToLowerInvariant()] = $lines[$i].Substring($c + 1).Trim() }
    }
    $len = 0
    if ($h.ContainsKey('content-length')) { [void][int]::TryParse($h['content-length'], [ref]$len) }
    if ($len -gt 4194304) { return $null }
    $bodyStart = $hEnd + 4
    while (($ms.Length - $bodyStart) -lt $len) {
        $n = 0
        try { $n = $s.Read($buf, 0, $buf.Length) } catch { break }
        if ($n -le 0) { break }
        $ms.Write($buf, 0, $n)
    }
    $all = $ms.ToArray()
    $body = ''
    if ($len -gt 0) { $body = [Text.Encoding]::UTF8.GetString($all, $bodyStart, [Math]::Min($len, $all.Length - $bodyStart)) }
    $target = $first[1]; $path = $target; $query = ''
    $qi = $target.IndexOf('?')
    if ($qi -ge 0) { $path = $target.Substring(0, $qi); $query = $target.Substring($qi + 1) }
    $qs = @{}
    foreach ($kv in ($query -split '&')) {
        if ($kv) {
            $pp = $kv -split '=', 2
            $val = ''
            if ($pp.Count -gt 1) { $val = [Uri]::UnescapeDataString($pp[1].Replace('+', ' ')) }
            $qs[[Uri]::UnescapeDataString($pp[0])] = $val
        }
    }
    return @{ method = $first[0].ToUpperInvariant(); path = [Uri]::UnescapeDataString($path); qs = $qs; headers = $h; body = $body }
}
function Route($s, $r) {
    $p = $r.path
    $J = 'application/json'
    # Only this computer's own pages may talk to the service:
    #  - Host must be 127.0.0.1/localhost (blocks DNS-rebinding web pages)
    #  - browsers mark requests from other websites "cross-site"/"same-site" (blocks
    #    a web page reading saved laptops through a <script src=...> tag)
    $hostH = [string]$r.headers['host']
    $sfs = [string]$r.headers['sec-fetch-site']
    if (($hostH -and $hostH -notmatch '^(127\.0\.0\.1|localhost)(:\d+)?$') -or $sfs -eq 'cross-site' -or $sfs -eq 'same-site') {
        Send-Text $s 403 'text/plain' 'Forbidden'
        return
    }
    if ($p.StartsWith('/api/')) {
        if ($r.headers['x-ar-token'] -ne $script:token) { Send-Text $s 403 $J '{"ok":false,"error":"token"}'; return }
        if ($p -eq '/api/ping') { Send-Text $s 200 $J '{"ok":true}'; return }
        if ($r.method -ne 'POST') { Send-Text $s 405 $J '{"ok":false}'; return }
        if ($p -eq '/api/temp') {
            # v3.3: live temperature during the stress test (tells a real sensor from a stuck one)
            $items = @(@(Read-Thermal) | ForEach-Object { '{"n":"' + ($_.n -replace '[^A-Za-z0-9_.]', '') + '","t":' + ([string]$_.t).Replace(',', '.') + '}' })
            Send-Text $s 200 $J ('{"zones":[' + ($items -join ',') + ']}')
            return
        }
        if ($p -eq '/api/memdiag') {
            # v4.1: open Windows Memory Diagnostic (the user picks "Restart now"); the result is read on the next scan
            $exe = Join-Path $env:WINDIR 'Sysnative\mdsched.exe'
            if (-not (Test-Path -LiteralPath $exe)) { $exe = Join-Path $env:WINDIR 'System32\mdsched.exe' }
            try { Start-Process -FilePath $exe -ErrorAction Stop; Send-Text $s 200 $J '{"ok":true}' }
            catch { Send-Text $s 200 $J '{"ok":false,"error":"start"}' }
            return
        }
        if ($p -eq '/api/update/status') {
            $u = $script:updSync
            Send-Text $s 200 $J ('{"state":"' + $u.state + '","version":"' + $u.version + '"}')
            return
        }
        if ($p -eq '/api/disktest/start') {
            $mb = 4096
            try { $v = [int](ConvertFrom-Json -InputObject $r.body).mb; if ($v -ge 1024 -and $v -le 8192) { $mb = $v } } catch { }
            $res = Start-DiskTest $mb
            if ($res -eq 'ok') { Send-Text $s 200 $J '{"ok":true}' } else { Send-Text $s 200 $J ('{"ok":false,"error":"' + $res + '"}') }
            return
        }
        if ($p -eq '/api/disktest/status') { Send-Text $s 200 $J (Get-DiskTestJson); return }
        if ($p -eq '/api/disktest/stop') { if ($script:diskSync) { $script:diskSync.stop = $true }; Send-Text $s 200 $J '{"ok":true}'; return }
        if ($p -eq '/api/license/activate') {
            # v4.0: send {code, device} once to arsolutionbd.com; keep the signed licence it returns
            $code = ''
            try { $code = [string](ConvertFrom-Json -InputObject $r.body).code } catch {}
            $code = $code.ToUpperInvariant() -replace '[^A-Z0-9]', ''
            if ($code.Length -ne 12) { Send-Text $s 200 $J '{"ok":false,"error":"format"}'; return }
            $code = $code.Substring(0, 4) + '-' + $code.Substring(4, 4) + '-' + $code.Substring(8, 4)
            try {
                Use-Tls12
                $body = @{ code = $code; device = $script:deviceId; app = $AppVersion } | ConvertTo-Json -Compress
                $resp = Invoke-WebRequest -Uri "$LicApi/activate" -Method Post -Body $body -ContentType 'application/json' -UseBasicParsing -TimeoutSec 20 -ErrorAction Stop
                $o = ConvertFrom-Json -InputObject $resp.Content -ErrorAction Stop
                if ($o.ok -and $o.license) {
                    $licJson = $o.license | ConvertTo-Json -Compress
                    Write-Atomic (Join-Path $dataDir 'license.json') $licJson
                    Remove-Item -LiteralPath (Join-Path $dataDir 'license.locked') -Force -ErrorAction SilentlyContinue
                    Set-Content -LiteralPath (Join-Path $dataDir '.licheck') -Value 'checked' -Encoding ASCII
                    Send-Text $s 200 $J ('{"ok":true,"license":' + $licJson + '}')
                } else {
                    $err = ([string]$o.error) -replace '[^a-z_]', ''
                    if (-not $err) { $err = 'invalid' }
                    Send-Text $s 200 $J ('{"ok":false,"error":"' + $err + '"}')
                }
            } catch { Send-Text $s 200 $J '{"ok":false,"error":"network"}' }
            return
        }
        $lid = Safe-Id ([string]$r.qs['id'])
        if ($p -eq '/api/getstate') {
            # latest saved results of one laptop, so a page can merge before saving
            $sp = Join-Path $lapDir "$lid.state.json"
            if ($lid -and (Test-Path -LiteralPath $sp)) { Send-Text $s 200 $J (Read-Utf8 $sp) } else { Send-Text $s 200 $J 'null' }
            return
        }
        if ($p -eq '/api/state') {
            if (-not $lid -or -not (Test-Path -LiteralPath (Join-Path $lapDir "$lid.hw.json"))) { Send-Text $s 404 $J '{"ok":false,"error":"unknown laptop"}'; return }
            try { $null = ConvertFrom-Json -InputObject $r.body -ErrorAction Stop } catch { Send-Text $s 400 $J '{"ok":false,"error":"bad json"}'; return }
            try {
                Write-Atomic (Join-Path $lapDir "$lid.state.json") $r.body
                Rebuild-LaptopsJs
                $off = Build-Report $lid $true
                if ($off) { Write-Atomic (Join-Path $repDir "Report_$lid.html") $off }
                Send-Text $s 200 $J '{"ok":true}'
            } catch { Send-Text $s 500 $J '{"ok":false,"error":"write failed"}' }
            return
        }
        elseif ($p -eq '/api/delete') {
            if ($lid) {
                Remove-Item -LiteralPath (Join-Path $lapDir "$lid.hw.json") -Force -ErrorAction SilentlyContinue
                Remove-Item -LiteralPath (Join-Path $lapDir "$lid.state.json") -Force -ErrorAction SilentlyContinue
                Get-ChildItem -Path $repDir -Filter "*_$lid.html" -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue
            }
            Rebuild-LaptopsJs
            Send-Text $s 200 $J '{"ok":true}'
            return
        }
        elseif ($p -eq '/api/reset') {
            Get-ChildItem -Path $lapDir -File -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue
            Get-ChildItem -Path $repDir -File -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue
            Rebuild-LaptopsJs
            Send-Text $s 200 $J '{"ok":true}'
            return
        }
        elseif ($p -eq '/api/quit') {
            Send-Text $s 200 $J '{"ok":true}'
            $script:running = $false
            return
        }
        Send-Text $s 404 $J '{"ok":false}'
        return
    }
    if ($r.method -ne 'GET') { Send-Text $s 405 'text/plain' 'Method not allowed'; return }
    if ($p -eq '/' -or $p -eq '') { Send-Text $s 302 'text/plain' '' ("Location: /app/compare.html`r`n"); return }
    if ($p -eq '/app/report.html') {
        $html = Build-Report (Safe-Id ([string]$r.qs['id'])) $false $script:token
        if ($html) { Send-Text $s 200 'text/html' $html }
        else { Send-Text $s 404 'text/html' '<h2>Laptop not found.</h2><p><a href="/app/compare.html">Open comparison</a></p>' }
        return
    }
    if ($p -eq '/app/compare.html') {
        Send-Text $s 200 'text/html' (Fill-Licence ((Read-Utf8 (Join-Path $app 'compare.html')).Replace("/*__TOKEN__*/''", "'" + $script:token + "'")))
        return
    }
    if ($p.StartsWith('/Data/')) { $baseDir = $dataDir; $rel = $p.Substring(6) } else { $baseDir = $root; $rel = $p.TrimStart('/') }
    $types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'application/javascript; charset=utf-8'; '.json' = 'application/json; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.png' = 'image/png'; '.svg' = 'image/svg+xml'; '.ico' = 'image/x-icon'; '.txt' = 'text/plain; charset=utf-8' }
    try {
        $bf = [IO.Path]::GetFullPath($baseDir).TrimEnd('\') + '\'
        $full = [IO.Path]::GetFullPath((Join-Path $baseDir ($rel -replace '/', '\')))
        $ext = [IO.Path]::GetExtension($full).ToLowerInvariant()
        if ($full.StartsWith($bf, [StringComparison]::OrdinalIgnoreCase) -and $types.ContainsKey($ext) -and (Test-Path -LiteralPath $full -PathType Leaf)) {
            Send-Bytes $s 200 $types[$ext] ([IO.File]::ReadAllBytes($full))
            return
        }
    } catch { }
    Send-Text $s 404 'text/plain' 'Not found'
}

Say 'Starting the local save service'
$script:token = [guid]::NewGuid().ToString('N')
$listener = $null
$port = 0
foreach ($pt in 47615..47640) {
    try {
        $l = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $pt)
        $l.Start()
        $listener = $l; $port = $pt
        break
    } catch { }
}
if (-not $listener) {
    Write-Host "  ! Could not start the local service. Opening the saved copy instead (results will not be saved)." -ForegroundColor Yellow
    if ($Mode -eq 'compare') { Open-InBrowser (Join-Path $app 'compare.html') } else { Open-InBrowser (Join-Path $repDir "Report_$id.html") }
    Read-Host '  Press Enter to close'
    exit
}
$base = "http://127.0.0.1:$port"
if ($Mode -eq 'compare') { $startUrl = "$base/app/compare.html" } else { $startUrl = "$base/app/report.html?id=$id" }

Write-Host ""
Write-Host "  ==========================================================" -ForegroundColor DarkGray
if ($Mode -eq 'compare') {
    Write-Host "   Comparison page is open in your browser." -ForegroundColor Green
} else {
    Write-Host "   Report is open in your browser." -ForegroundColor Green
    Write-Host "   Run the tests there - every result is saved to the pendrive." -ForegroundColor Green
}
Write-Host "   KEEP THIS WINDOW OPEN until you click 'Finish' (or close it when done)." -ForegroundColor Yellow
Write-Host "   Address (if the browser did not open): $startUrl" -ForegroundColor Gray
Write-Host "  ==========================================================" -ForegroundColor DarkGray
Open-InBrowser $startUrl
# v4.1: the address is also on the clipboard, and opening is retried if no browser connects
try { Set-Clipboard -Value $startUrl } catch { }
Write-Host "   (The address is copied: if no browser opened, open one and press Ctrl+V, Enter)" -ForegroundColor Gray
$script:served = $false
$openAt = Get-Date
$openStep = 0

$script:running = $true
$lastHit = Get-Date
while ($script:running) {
    if (-not $listener.Pending()) {
        Start-Sleep -Milliseconds 40
        if (((Get-Date) - $lastHit).TotalHours -ge 6) { break }
        if (-not $script:served -and $openStep -lt 3) {
            $el = ((Get-Date) - $openAt).TotalSeconds
            if ($openStep -eq 0 -and $el -ge 10) {
                $openStep = 1
                try { Start-Process $startUrl -ErrorAction Stop } catch { }
            } elseif ($openStep -eq 1 -and $el -ge 20) {
                $openStep = 2
                try { Start-Process -FilePath 'rundll32.exe' -ArgumentList ('url.dll,FileProtocolHandler ' + $startUrl) -ErrorAction Stop } catch { }
            } elseif ($openStep -eq 2 -and $el -ge 30) {
                $openStep = 3
                try { Set-Clipboard -Value $startUrl } catch { }
                Write-Host ""
                Write-Host "  ==========================================================" -ForegroundColor Yellow
                Write-Host "   The browser did not open by itself." -ForegroundColor Yellow
                Write-Host "   Open Chrome or Edge, click the address bar, press Ctrl+V and Enter." -ForegroundColor Yellow
                Write-Host "   Address: $startUrl" -ForegroundColor White
                Write-Host "  ==========================================================" -ForegroundColor Yellow
            }
        }
        continue
    }
    $client = $null
    try {
        $client = $listener.AcceptTcpClient()
        $lastHit = Get-Date
        $client.ReceiveTimeout = 2000
        $client.SendTimeout = 8000
        $stream = $client.GetStream()
        $req = Read-Request $stream
        if ($req) { $script:served = $true; Route $stream $req }
    } catch { }
    finally { if ($client) { try { $client.Close() } catch { } } }
}
try { $listener.Stop() } catch { }
Stop-DiskTest
Stop-UpdateCheck
[void](Install-Update)
Write-Host ""
Write-Host "  Finished. Everything is saved on the pendrive. This window will close." -ForegroundColor Green
Start-Sleep -Seconds 3
