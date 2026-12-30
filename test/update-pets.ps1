#Requires -Version 5.1
# Run in a separate PowerShell process. Use real ZIPs, hashes, files and
# directory swaps, with stand-ins for OpenSSH, Electron and the Windows shell.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$update = Join-Path $PSScriptRoot '../windows/Update-CodexPets.ps1'
$root = Join-Path ([IO.Path]::GetTempPath()) ('pets-测试 ' + [Guid]::NewGuid().ToString('N'))
$target = Join-Path $root 'codex-pets'
$fixture = Join-Path $root 'package'
$payload = Join-Path $fixture 'App/resources/app'
$zipName = 'codex-pets-0.0.1-windows-x64.zip'
$zip = Join-Path $root $zipName
$list = Join-Path $root 'codex-pets-latest-windows-x64.sha256'
$mock = @{ PetRoom = $false; CodexPets = $false; downloads = 0; stops = 0; fail = ''; offline = $false }
$currentSession = [Diagnostics.Process]::GetCurrentProcess().SessionId
$roomPath = [IO.Path]::GetFullPath((Join-Path $target 'App/PetRoom.exe'))
$launcherPath = Join-Path $target 'CodexPets.exe'

function Assert-Check($Value, $Message) {
    if (!$Value) { throw $Message }
}
function Publish-Fixture([string]$Build) {
    Set-Content -LiteralPath (Join-Path $fixture 'App/PetRoom.exe') -Value $Build -Encoding ASCII
    if (Test-Path -LiteralPath $zip) { Remove-Item -LiteralPath $zip }
    [IO.Compression.ZipFile]::CreateFromDirectory($fixture, $zip)
    $hash = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash
    Set-Content -LiteralPath $list -Encoding ASCII -Value "$hash  $zipName"
}
function scp.exe {
    $remote = $args[-2]
    Assert-Check ($remote.StartsWith('buildhost:dist/')) 'Unexpected scp source'
    if ($mock.offline) { $global:LASTEXITCODE = 1; return }
    $file = $remote.Split('/')[-1]
    if ($file -eq $zipName) { $mock.downloads++ }
    Copy-Item -LiteralPath (Join-Path $root $file) -Destination $args[-1]
    $global:LASTEXITCODE = 0
}
function Get-Process {
    param($Name)
    Assert-Check ($Name -in 'PetRoom','CodexPets') 'Wrong process name'
    $path = if ($Name -eq 'PetRoom') { $roomPath } else { $launcherPath }
    # Neither a second installation nor another user session may be closed.
    [pscustomobject]@{Path=$path; SessionId=$currentSession+1}
    [pscustomobject]@{Path=(Join-Path $root "$Name.exe"); SessionId=$currentSession}
    if ($mock[$Name]) {
        $proc = [pscustomobject]@{Path=$path; SessionId=$currentSession; Name=$Name}
        $proc | Add-Member ScriptMethod CloseMainWindow {
            $mock[$this.Name] = $false
            $mock.stops++
            return $true
        }
        $proc
    }
}
function Stop-Process { throw 'Unexpected forced termination' }
function Start-Process {
    param($FilePath,$ArgumentList,$WorkingDirectory)
    Assert-Check ($WorkingDirectory -eq $target) 'Wrong working directory'
    if ($FilePath -eq $launcherPath -and $ArgumentList -eq '--watch') {
        $mock.CodexPets = $true
        return
    }
    Assert-Check ($FilePath -eq $roomPath) 'Unexpected start target'
    if ((Get-Content -LiteralPath $roomPath) -eq $mock.fail) { throw 'failed to launch fixture' }
    $mock.PetRoom = $true
}
function Invoke-RestMethod { return @{desktop=$mock.PetRoom; pets=@{}} }
function Start-Sleep {}
function Invoke-Update([string]$ExpectedFailure = '') {
    $message = ''
    try { & $update -InstallDir $target -Source 'buildhost:dist' }
    catch { $message = $_.Exception.Message }
    if ($ExpectedFailure) {
        Assert-Check ($message -like "*$ExpectedFailure*") "Expected '$ExpectedFailure', got '$message'"
    } else { Assert-Check (!$message) "Unexpected error $message" }
}
try {
    [void][IO.Directory]::CreateDirectory($payload)
    foreach ($file in 'CodexPets.exe','README.md','README.zh-CN.md','START-HERE.txt','LICENSE','LICENSE-Go.txt','ASSETS.md','pet.config.json','App/resources/app/bootstrap.cjs') {
        Set-Content -LiteralPath (Join-Path $fixture $file) -Value 'fixture'
    }
    Set-Content -LiteralPath (Join-Path $payload 'package.json') -Value '{"name":"codex-pets","main":"bootstrap.cjs"}'
    Publish-Fixture 'first'
    Invoke-Update
    Assert-Check ($mock.PetRoom -and $mock.downloads -eq 1) 'First install did not start'
    $prefs = @('pet.config.json','.runtime/settings.json','.runtime/positions.json','.runtime/follow','custom.txt')
    foreach ($item in $prefs) { Set-Content -LiteralPath (Join-Path $target $item) -Value "saved $item" -Encoding UTF8 }
    $mock.CodexPets = $true
    Invoke-Update
    Assert-Check ($mock.downloads -eq 1 -and !$mock.stops) 'Unchanged package downloaded or stopped a pet'
    $mock.offline = $true
    Invoke-Update '下载失败'
    $mock.offline = $false
    Set-Content -LiteralPath $list -Value (('0'*64) + '  ' + $zipName)
    Invoke-Update 'SHA-256'
    Assert-Check ($mock.PetRoom -and !$mock.stops) 'A failed download affected the live installation'
    Publish-Fixture 'second'
    Invoke-Update
    Assert-Check ($mock.PetRoom -and $mock.CodexPets -and $mock.stops -eq 2) 'Failed to restart the room and watcher'
    Assert-Check ((Get-Content -LiteralPath $roomPath) -eq 'second') 'Same-version rebuild did not install'
    Publish-Fixture 'broken'
    $mock.fail = 'broken'
    Invoke-Update 'failed to launch fixture'
    Assert-Check ($mock.PetRoom -and $mock.CodexPets -and (Get-Content -LiteralPath $roomPath) -eq 'second') 'Rollback failed'
    foreach ($item in $prefs) {
        Assert-Check ((Get-Content -LiteralPath (Join-Path $target $item) -Encoding UTF8) -eq "saved $item") "Changed $item"
    }
    Assert-Check (!(Get-ChildItem -LiteralPath $root -Force -Filter '.codex-pets-update-*')) 'Temporary directory leaked'
    Write-Host 'PowerShell updater tests passed.'
} finally {
    Remove-Item -LiteralPath $root -Recurse -Force
}
