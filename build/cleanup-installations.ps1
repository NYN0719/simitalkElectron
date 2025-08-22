# SimiTalk 安装前清理脚本
# 此脚本用于清理所有之前的安装版本

param(
    [switch]$Force,
    [switch]$Verbose
)

# 设置执行策略（如果需要）
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser -Force

# 定义应用信息
$appNames = @("私米", "私米Dev", "SimiTalk", "SimiTalk-Global")
$appIds = @("com.simitalk.app", "com.simitalk.dev.app", "com.simitalk-global.app")

Write-Host "开始清理 SimiTalk 相关安装..." -ForegroundColor Green

# 函数：安全删除目录
function Remove-DirectorySafely {
    param([string]$Path)
    
    if (Test-Path $Path) {
        try {
            Write-Host "正在删除目录: $Path" -ForegroundColor Yellow
            Remove-Item -Path $Path -Recurse -Force -ErrorAction Stop
            Write-Host "目录删除成功: $Path" -ForegroundColor Green
        }
        catch {
            Write-Warning "删除目录失败: $Path - $($_.Exception.Message)"
        }
    }
}

# 函数：安全删除注册表项
function Remove-RegistryKeySafely {
    param([string]$Root, [string]$Key)
    
    if (Test-Path "$Root\$Key") {
        try {
            Write-Host "正在删除注册表项: $Root\$Key" -ForegroundColor Yellow
            Remove-Item -Path "$Root\$Key" -Recurse -Force -ErrorAction Stop
            Write-Host "注册表项删除成功: $Root\$Key" -ForegroundColor Green
        }
        catch {
            Write-Warning "删除注册表项失败: $Root\$Key - $($_.Exception.Message)"
        }
    }
}

# 函数：停止进程
function Stop-ProcessSafely {
    param([string]$ProcessName)
    
    $processes = Get-Process -Name $ProcessName -ErrorAction SilentlyContinue
    if ($processes) {
        try {
            Write-Host "正在停止进程: $ProcessName" -ForegroundColor Yellow
            Stop-Process -Name $ProcessName -Force -ErrorAction Stop
            Write-Host "进程停止成功: $ProcessName" -ForegroundColor Green
        }
        catch {
            Write-Warning "停止进程失败: $ProcessName - $($_.Exception.Message)"
        }
    }
}

# 1. 停止所有相关进程
Write-Host "`n步骤 1: 停止相关进程..." -ForegroundColor Cyan
$appNames | ForEach-Object {
    Stop-ProcessSafely -ProcessName $_
}

# 2. 清理安装目录
Write-Host "`n步骤 2: 清理安装目录..." -ForegroundColor Cyan
$installPaths = @(
    "$env:ProgramFiles\私米",
    "$env:ProgramFiles\私米Dev", 
    "$env:ProgramFiles\SimiTalk",
    "$env:ProgramFiles\SimiTalk-Global",
    "$env:ProgramFiles(x86)\私米",
    "$env:ProgramFiles(x86)\私米Dev",
    "$env:ProgramFiles(x86)\SimiTalk",
    "$env:LOCALAPPDATA\Programs\私米",
    "$env:LOCALAPPDATA\Programs\私米Dev",
    "$env:LOCALAPPDATA\Programs\SimiTalk-Global",
    "$env:APPDATA\私米",
    "$env:APPDATA\私米Dev",
    "$env:APPDATA\SimiTalk",
    "$env:USERPROFILE\AppData\Local\私米",
    "$env:USERPROFILE\AppData\Local\私米Dev",
    "$env:USERPROFILE\AppData\Local\SimiTalk",
    "$env:USERPROFILE\AppData\Roaming\私米",
    "$env:USERPROFILE\AppData\Roaming\私米Dev",
    "$env:USERPROFILE\AppData\Roaming\SimiTalk"
)

foreach ($path in $installPaths) {
    Remove-DirectorySafely -Path $path
}

# 3. 清理注册表
Write-Host "`n步骤 3: 清理注册表..." -ForegroundColor Cyan

# 卸载信息
$uninstallKeys = @(
    "HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall",
    "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall"
)

foreach ($uninstallKey in $uninstallKeys) {
    if (Test-Path $uninstallKey) {
        $subKeys = Get-ChildItem -Path $uninstallKey -ErrorAction SilentlyContinue
        foreach ($subKey in $subKeys) {
            $displayName = Get-ItemProperty -Path $subKey.PSPath -Name "DisplayName" -ErrorAction SilentlyContinue
            if ($displayName -and $appNames -contains $displayName.DisplayName) {
                Write-Host "发现卸载项: $($subKey.Name)" -ForegroundColor Yellow
                Remove-RegistryKeySafely -Root $uninstallKey -Key $subKey.PSChildName
            }
        }
    }
}

# 应用注册表项
$appRegKeys = @(
    "HKLM:\Software\私米",
    "HKCU:\Software\私米",
    "HKLM:\Software\SimiTalk",
    "HKCU:\Software\SimiTalk"
)

foreach ($regKey in $appRegKeys) {
    Remove-RegistryKeySafely -Root (Split-Path $regKey) -Key (Split-Path $regKey -Leaf)
}

# 4. 清理文件关联
Write-Host "`n步骤 4: 清理文件关联..." -ForegroundColor Cyan
$fileAssocKeys = @(
    "HKLM:\Software\Classes\Applications\私米.exe",
    "HKLM:\Software\Classes\Applications\私米Dev.exe",
    "HKLM:\Software\Classes\Applications\SimiTalk.exe"
)

foreach ($assocKey in $fileAssocKeys) {
    Remove-RegistryKeySafely -Root (Split-Path $assocKey) -Key (Split-Path $assocKey -Leaf)
}

# 5. 清理启动项
Write-Host "`n步骤 5: 清理启动项..." -ForegroundColor Cyan
$runKeys = @(
    "HKLM:\Software\Microsoft\Windows\CurrentVersion\Run",
    "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run"
)

foreach ($runKey in $runKeys) {
    if (Test-Path $runKey) {
        $runValues = Get-ItemProperty -Path $runKey -ErrorAction SilentlyContinue
        $properties = $runValues.PSObject.Properties | Where-Object { $_.Name -notin @("PSPath", "PSParentPath", "PSChildName", "PSProvider") }
        
        foreach ($prop in $properties) {
            if ($prop.Value -and $appNames -contains $prop.Value.Split('\')[-1].Replace('.exe', '')) {
                Write-Host "正在删除启动项: $($prop.Name)" -ForegroundColor Yellow
                Remove-ItemProperty -Path $runKey -Name $prop.Name -ErrorAction SilentlyContinue
            }
        }
    }
}

# 6. 清理快捷方式
Write-Host "`n步骤 6: 清理快捷方式..." -ForegroundColor Cyan
$shortcutPaths = @(
    "$env:USERPROFILE\Desktop\私米.lnk",
    "$env:USERPROFILE\Desktop\私米Dev.lnk",
    "$env:USERPROFILE\Desktop\SimiTalk.lnk",
    "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\私米",
    "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\私米Dev",
    "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\SimiTalk"
)

foreach ($shortcutPath in $shortcutPaths) {
    if (Test-Path $shortcutPath) {
        try {
            Write-Host "正在删除快捷方式: $shortcutPath" -ForegroundColor Yellow
            Remove-Item -Path $shortcutPath -Recurse -Force -ErrorAction Stop
            Write-Host "快捷方式删除成功: $shortcutPath" -ForegroundColor Green
        }
        catch {
            Write-Warning "删除快捷方式失败: $shortcutPath - $($_.Exception.Message)"
        }
    }
}

# 7. 清理临时文件
Write-Host "`n步骤 7: 清理临时文件..." -ForegroundColor Cyan
$tempPaths = @(
    "$env:TEMP\私米*",
    "$env:TEMP\SimiTalk*",
    "$env:TEMP\*私米*",
    "$env:TEMP\*SimiTalk*"
)

foreach ($tempPath in $tempPaths) {
    Get-ChildItem -Path $tempPath -ErrorAction SilentlyContinue | ForEach-Object {
        try {
            Write-Host "正在删除临时文件: $($_.FullName)" -ForegroundColor Yellow
            Remove-Item -Path $_.FullName -Recurse -Force -ErrorAction Stop
        }
        catch {
            Write-Warning "删除临时文件失败: $($_.FullName) - $($_.Exception.Message)"
        }
    }
}

Write-Host "`n清理完成！" -ForegroundColor Green
Write-Host "现在可以安全地安装新版本了。" -ForegroundColor Green

# 如果需要，可以在这里添加安装程序的启动
if ($Force) {
    Write-Host "`n正在启动安装程序..." -ForegroundColor Cyan
    # 这里可以添加启动安装程序的代码
}
