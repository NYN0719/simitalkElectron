@echo off
chcp 65001 >nul
title SimiTalk 安装前清理工具

echo.
echo ========================================
echo        SimiTalk 安装前清理工具
echo ========================================
echo.

echo 此工具将清理所有之前的 SimiTalk 相关安装
echo 包括文件、注册表项和快捷方式
echo.
echo 警告：此操作将删除所有 SimiTalk 相关数据！
echo.

set /p confirm="确认继续？(y/N): "
if /i not "%confirm%"=="y" (
    echo 操作已取消
    pause
    exit /b 0
)

echo.
echo 开始清理过程...
echo.

REM 1. 停止相关进程
echo [1/7] 正在停止相关进程...
taskkill /f /im "私米.exe" >nul 2>&1
taskkill /f /f /im "私米Dev.exe" >nul 2>&1
taskkill /f /f /im "SimiTalk.exe" >nul 2>&1
echo ✓ 进程已停止

REM 2. 清理安装目录
echo [2/7] 正在清理安装目录...
if exist "%ProgramFiles%\私米" (
    echo   正在删除: %ProgramFiles%\私米
    rmdir /s /q "%ProgramFiles%\私米" >nul 2>&1
)
if exist "%ProgramFiles%\私米Dev" (
    echo   正在删除: %ProgramFiles%\私米Dev
    rmdir /s /q "%ProgramFiles%\私米Dev" >nul 2>&1
)
if exist "%ProgramFiles%\SimiTalk" (
    echo   正在删除: %ProgramFiles%\SimiTalk
    rmdir /s /q "%ProgramFiles%\SimiTalk" >nul 2>&1
)
if exist "%ProgramFiles(x86)%\私米" (
    echo   正在删除: %ProgramFiles(x86)%\私米
    rmdir /s /q "%ProgramFiles(x86)%\私米" >nul 2>&1
)
if exist "%LOCALAPPDATA%\Programs\私米" (
    echo   正在删除: %LOCALAPPDATA%\Programs\私米
    rmdir /s /q "%LOCALAPPDATA%\Programs\私米" >nul 2>&1
)
if exist "%LOCALAPPDATA%\Programs\私米Dev" (
    echo   正在删除: %LOCALAPPDATA%\Programs\私米Dev
    rmdir /s /q "%LOCALAPPDATA%\Programs\私米Dev" >nul 2>&1
)
if exist "%LOCALAPPDATA%\Programs\SimiTalk-Global" (
    echo   正在删除: %LOCALAPPDATA%\Programs\SimiTalk-Global
    rmdir /s /q "%LOCALAPPDATA%\Programs\SimiTalk-Global" >nul 2>&1
)
echo ✓ 安装目录已清理

REM 3. 清理用户数据
echo [3/7] 正在清理用户数据...
if exist "%APPDATA%\私米" (
    echo   正在删除: %APPDATA%\私米
    rmdir /s /q "%APPDATA%\私米" >nul 2>&1
)
if exist "%APPDATA%\私米Dev" (
    echo   正在删除: %APPDATA%\私米Dev
    rmdir /s /q "%APPDATA%\私米Dev" >nul 2>&1
)
if exist "%APPDATA%\SimiTalk" (
    echo   正在删除: %APPDATA%\SimiTalk
    rmdir /s /q "%APPDATA%\SimiTalk" >nul 2>&1
)
echo ✓ 用户数据已清理

REM 4. 清理桌面快捷方式
echo [4/7] 正在清理快捷方式...
if exist "%USERPROFILE%\Desktop\私米.lnk" (
    echo   正在删除桌面快捷方式: 私米
    del "%USERPROFILE%\Desktop\私米.lnk" >nul 2>&1
)
if exist "%USERPROFILE%\Desktop\私米Dev.lnk" (
    echo   正在删除桌面快捷方式: 私米Dev
    del "%USERPROFILE%\Desktop\私米Dev.lnk" >nul 2>&1
)
if exist "%USERPROFILE%\Desktop\SimiTalk.lnk" (
    echo   正在删除桌面快捷方式: SimiTalk
    del "%USERPROFILE%\Desktop\SimiTalk.lnk" >nul 2>&1
)
echo ✓ 快捷方式已清理

REM 5. 清理开始菜单
echo [5/7] 正在清理开始菜单...
if exist "%APPDATA%\Microsoft\Windows\Start Menu\Programs\私米" (
    echo   正在删除开始菜单: 私米
    rmdir /s /q "%APPDATA%\Microsoft\Windows\Start Menu\Programs\私米" >nul 2>&1
)
if exist "%APPDATA%\Microsoft\Windows\Start Menu\Programs\私米Dev" (
    echo   正在删除开始菜单: 私米Dev
    rmdir /s /q "%APPDATA%\Microsoft\Windows\Start Menu\Programs\私米Dev" >nul 2>&1
)
if exist "%APPDATA%\Microsoft\Windows\Start Menu\Programs\SimiTalk" (
    echo   正在删除开始菜单: SimiTalk
    rmdir /s /q "%APPDATA%\Microsoft\Windows\Start Menu\Programs\SimiTalk" >nul 2>&1
)
echo ✓ 开始菜单已清理

REM 6. 清理临时文件
echo [6/7] 正在清理临时文件...
if exist "%TEMP%\私米*" (
    echo   正在删除临时文件: 私米相关
    del /q "%TEMP%\私米*" >nul 2>&1
)
if exist "%TEMP%\SimiTalk*" (
    echo   正在删除临时文件: SimiTalk相关
    del /q "%TEMP%\SimiTalk*" >nul 2>&1
)
echo ✓ 临时文件已清理

REM 7. 注册表清理提示
echo [7/7] 注册表清理...
echo    注意：注册表项需要管理员权限才能完全清理
echo    建议使用 PowerShell 脚本进行完整的注册表清理
echo ✓ 基础清理完成

echo.
echo ========================================
echo           清理完成！
echo ========================================
echo.
echo 所有 SimiTalk 相关文件已清理
echo 现在可以安全地安装新版本了
echo.
echo 提示：如需完全清理注册表，请以管理员身份运行：
echo       build\cleanup-installations.ps1
echo.

set /p launch="是否立即启动安装程序？(y/N): "
if /i "%launch%"=="y" (
    echo 正在启动安装程序...
    REM 这里可以添加启动安装程序的命令
    echo 请手动运行安装程序
)

pause
