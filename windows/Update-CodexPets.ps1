#Requires -Version 5.1
# 首次运行时指定 -Source 'buildhost:workspace/codex-pets/dist' 和 -CreateShortcut。
[CmdletBinding()]
param(
    [string]$Source = $env:CODEX_PETS_UPDATE_SOURCE,
    [string]$InstallDir = 'D:\codex-pets',
    [switch]$CreateShortcut,
    [switch]$FromShortcut
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($Source)) {
    throw "请用 -Source '主机别名:安装包目录' 指定更新来源，或设置 CODEX_PETS_UPDATE_SOURCE。"
}
$InstallDir = [IO.Path]::GetFullPath($InstallDir)
$room = [IO.Path]::GetFullPath((Join-Path $InstallDir 'App/PetRoom.exe'))
$launcher = Join-Path $InstallDir 'CodexPets.exe'
$runtime = Join-Path $InstallDir '.runtime'
$marker = Join-Path $runtime 'installed-zip.sha256'
$session = [Diagnostics.Process]::GetCurrentProcess().SessionId
$port = if ($env:CODEX_PET_PORT) { [int]$env:CODEX_PET_PORT } else { 47431 }

function Receive-PetsFile([string]$Name) {
    $outputFile = Join-Path $work $Name
    & scp.exe -o ConnectTimeout=15 -o ServerAliveInterval=15 "$Source/$Name" $outputFile
    if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $outputFile -PathType Leaf)) {
        throw "下载失败，请检查 SSH 连接和服务器文件 $Source/$Name"
    }
}

function Test-PetsInstall([string]$Folder) {
    foreach ($entry in 'CodexPets.exe','App/PetRoom.exe','App/resources/app/bootstrap.cjs','App/resources/app/package.json') {
        $file = Join-Path $Folder $entry
        if (!(Test-Path -LiteralPath $file -PathType Leaf) -or !(Get-Item -LiteralPath $file).Length) { return $false }
    }
    $package = Get-Content -LiteralPath (Join-Path $Folder 'App/resources/app/package.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    return $package.name -in 'codex-pets','codex-pet-room' -and $package.main -eq 'bootstrap.cjs'
}

function Get-PetsProcess([string]$File) {
    $name = [IO.Path]::GetFileNameWithoutExtension($File)
    Get-Process -Name $name -ErrorAction SilentlyContinue | Where-Object {
        $_.SessionId -eq $session -and $_.Path -eq $File
    }
}

function Stop-Pets {
    # 先停止本安装的跟随程序，避免关闭桌宠时又被拉起。绝不按进程名全局结束。
    foreach ($file in $launcher,$room) {
        $processes = @(Get-PetsProcess $file)
        if (!$processes.Count) { continue }
        foreach ($p in $processes) {
            try { [void]$p.CloseMainWindow() } catch [InvalidOperationException] {}
        }
        $deadline = [DateTime]::UtcNow.AddSeconds(2)
        while ((Get-PetsProcess $file) -and [DateTime]::UtcNow -lt $deadline) {
            Start-Sleep -Milliseconds 150
        }
        foreach ($p in (Get-PetsProcess $file)) {
            try { Stop-Process -InputObject $p -Force } catch { if (!$p.HasExited) { throw } }
        }
        $deadline = [DateTime]::UtcNow.AddSeconds(8)
        while (Get-PetsProcess $file) {
            if ([DateTime]::UtcNow -ge $deadline) { throw "无法退出 $file" }
            Start-Sleep -Milliseconds 200
        }
    }
}

function Test-PetsReady {
    try {
        $state = Invoke-RestMethod -Uri "http://127.0.0.1:$port/status" -UseBasicParsing -TimeoutSec 2 -MaximumRedirection 0
        return $state.desktop -eq $true -and $null -ne $state.pets
    } catch { return $false }
}

function Start-Pets {
    if ((Test-Path -LiteralPath (Join-Path $runtime 'follow') -PathType Leaf) -and !(Get-PetsProcess $launcher)) {
        Start-Process -FilePath $launcher -ArgumentList '--watch' -WorkingDirectory $InstallDir
        # Codex 已打开时优先交给跟随程序启动，保留原来的跟随退出行为。
        Start-Sleep -Seconds 2
    }
    if (!(Get-PetsProcess $room)) {
        Start-Process -FilePath $room -WorkingDirectory $InstallDir
    }
    $deadline = [DateTime]::UtcNow.AddSeconds(25)
    do {
        Start-Sleep -Milliseconds 350
        if ((Get-PetsProcess $room) -and (Test-PetsReady)) { return }
    } while ([DateTime]::UtcNow -lt $deadline)
    throw "桌宠未能正常启动，请检查本机端口 $port 和 pet.config.json。"
}

function Move-PetsEntry([string]$From, [string]$To, [string]$Entry) {
    # 在同一磁盘上重命名。文件被锁定时直接失败，避免部分复制。
    $src = Join-Path $From $Entry
    $dst = Join-Path $To $Entry
    if ($Entry -eq 'App') { [IO.Directory]::Move($src, $dst) }
    else { [IO.File]::Move($src, $dst) }
}

function Install-PetsPackage {
    $stage = Join-Path $work 'new'
    $backup = Join-Path $work 'previous'
    $manifest = 'codex-pets-latest-windows-x64.sha256'
    $installed = Test-PetsInstall $InstallDir
    if (Test-Path -LiteralPath $InstallDir) {
        if (!$installed -and (Get-ChildItem -LiteralPath $InstallDir -Force | Where-Object { $_.Name -notin '.runtime','pet.config.json' })) {
            throw "目标目录已有其他文件或安装不完整，已保留原状。$InstallDir"
        }
        foreach ($path in $InstallDir,$runtime,(Join-Path $InstallDir 'App')) {
            if ((Test-Path -LiteralPath $path) -and ((Get-Item -LiteralPath $path -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) {
                throw "为避免修改链接指向的目录，已停止更新。$path"
            }
        }
    }
    if (Test-Path -LiteralPath (Join-Path $runtime 'update-1.4.lock')) { throw '另一个更新器正在运行。' }

    Write-Host '正在检查最新的 Windows x64 版本…'
    Receive-PetsFile $manifest
    $line = (Get-Content -LiteralPath (Join-Path $work $manifest) -Raw -Encoding ASCII).Trim()
    if ($line -notmatch '^([0-9a-f]{64})  (codex-pets-[0-9]+\.[0-9]+\.[0-9]+(?:-[a-z0-9.-]+)?-windows-x64\.zip)$') {
        throw '服务器上的更新清单格式无效。'
    }
    $digest = $Matches[1]
    $name = $Matches[2]
    if (!(Get-PetsProcess $room) -and (Test-PetsReady)) {
        throw "另一个目录的桌宠正在使用端口 $port，已保留其运行状态。"
    }
    if ($installed -and (Test-Path -LiteralPath $marker -PathType Leaf) -and
        ([string](Get-Content -LiteralPath $marker -Raw -Encoding ASCII)).Trim() -eq $digest) {
        Start-Pets
        Write-Host '已经是最新版，桌宠正在运行。' -ForegroundColor Green
        return
    }

    Write-Host "正在下载 $name"
    Receive-PetsFile $name
    $archive = Join-Path $work $name
    if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne $digest) {
        throw '安装包 SHA-256 校验失败，旧版未变动。请重新运行更新。'
    }
    Write-Host '校验通过，正在解压…'
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [IO.Compression.ZipFile]::ExtractToDirectory($archive, $stage)
    if (!(Test-PetsInstall $stage) -or !(Test-Path -LiteralPath (Join-Path $stage 'pet.config.json') -PathType Leaf)) {
        throw '安装包缺少必要文件，旧版未变动。'
    }
    # 仅切换发行包管理的文件。整个 .runtime、已有连接配置及其他个人文件原地保留。
    $entries = @('App','CodexPets.exe','START-HERE.txt','README.md','README.zh-CN.md','LICENSE','ASSETS.md','LICENSE-Go.txt')
    if (!(Test-Path -LiteralPath (Join-Path $InstallDir 'pet.config.json'))) { $entries += 'pet.config.json' }
    foreach ($entry in $entries) {
        if (!(Test-Path -LiteralPath (Join-Path $stage $entry))) { throw "安装包缺少 $entry" }
    }
    $saved = @()
    $placed = @()
    $started = $false
    $wasRunning = (Get-PetsProcess $room) -or (Get-PetsProcess $launcher)
    [void][IO.Directory]::CreateDirectory($InstallDir)
    [void][IO.Directory]::CreateDirectory($backup)
    try {
        if ($installed) {
            Write-Host '正在退出本目录的旧版桌宠…'
            Stop-Pets
        }
        foreach ($entry in $entries) {
            $dest = Join-Path $InstallDir $entry
            if (Test-Path -LiteralPath $dest) {
                Move-PetsEntry $InstallDir $backup $entry
                $saved += $entry
            }
            Move-PetsEntry $stage $InstallDir $entry
            $placed += $entry
        }
        Write-Host '正在启动并检查桌宠…'
        $started = $true
        Start-Pets
    } catch {
        $reason = $_.Exception.Message
        Write-Warning "更新未完成，正在还原。$reason"
        try {
            if ($started) { Stop-Pets }
            foreach ($entry in $placed) { Move-PetsEntry $InstallDir $stage $entry }
            foreach ($entry in $saved) { Move-PetsEntry $backup $InstallDir $entry }
        } catch {
            throw "还原未完成，已保留临时目录 $work 。$($_.Exception.Message)"
        }
        if ($wasRunning) { Start-Pets }
        throw $reason
    }
    try {
        [void][IO.Directory]::CreateDirectory($runtime)
        Set-Content -LiteralPath $marker -Value $digest -Encoding ASCII
    } catch { Write-Warning '无法记录本次校验值，下次运行会重新下载。' }
    Remove-Item -LiteralPath $backup -Recurse -Force -ErrorAction SilentlyContinue
    Write-Host "更新成功，桌宠已启动。$InstallDir" -ForegroundColor Green
}

$lock = [Threading.Mutex]::new($false, 'Local\CodexPetsPowerShellUpdate')
$held = $false
$work = $null
try {
    try { $held = $lock.WaitOne(0) } catch [Threading.AbandonedMutexException] { $held = $true }
    if (!$held) { throw '另一个桌宠更新脚本正在运行。' }
    $work = Join-Path (Split-Path -Parent $InstallDir) ('.codex-pets-update-' + [Guid]::NewGuid().ToString('N'))
    [void][IO.Directory]::CreateDirectory($work)
    Install-PetsPackage
    if ($CreateShortcut) {
        $desktop = [Environment]::GetFolderPath('Desktop')
        $link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $desktop '更新 Codex Pets.lnk'))
        $link.TargetPath = Join-Path $PSHOME 'powershell.exe'
        if (!(Test-Path -LiteralPath $link.TargetPath)) { $link.TargetPath = Join-Path $PSHOME 'pwsh.exe' }
        $link.Arguments = '-NoProfile -ExecutionPolicy Bypass -File "' + $PSCommandPath + '" -Source "' + $Source + '" -InstallDir "' + $InstallDir + '" -FromShortcut'
        $link.WorkingDirectory = $PSScriptRoot
        $link.IconLocation = "$launcher,0"
        $link.Save()
        Write-Host '已创建桌面快捷方式「更新 Codex Pets」。'
    } elseif ($FromShortcut) {
        Start-Sleep -Seconds 2
    }
} catch {
    if ($FromShortcut) {
        Write-Host $_.Exception.Message -ForegroundColor Red
        [void](Read-Host '按回车关闭窗口')
    }
    throw
} finally {
    if ($work -and (Test-Path -LiteralPath $work)) {
        $old = Join-Path $work 'previous'
        if ((Test-Path -LiteralPath $old) -and (Get-ChildItem -LiteralPath $old -Force)) {
            Write-Warning "旧版文件保留在 $old"
        } else {
            Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue
        }
    }
    if ($held) { $lock.ReleaseMutex() }
    $lock.Dispose()
}
