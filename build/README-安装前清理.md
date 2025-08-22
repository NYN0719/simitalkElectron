# SimiTalk 安装前清理工具使用说明

## 问题描述

在Windows系统上，SimiTalk应用可能会被安装在不同的磁盘分区（如D盘、F盘等），这会导致：
- 多个版本同时存在
- 注册表信息混乱
- 文件关联错误
- 启动项重复

## 解决方案

我们提供了多种清理工具来确保安装前完全清理之前的版本：

### 1. NSIS脚本自动清理（推荐）

**文件位置**: `build/installer-advanced.nsh`

**功能**:
- 自动检测并卸载之前安装的版本
- 清理所有可能的安装目录
- 删除注册表残留
- 清理文件关联和启动项
- 在安装过程中自动执行

**使用方法**:
- 已集成到所有electron-builder配置文件中
- 安装时会自动执行，无需手动操作

### 2. PowerShell脚本深度清理

**文件位置**: `build/cleanup-installations.ps1`

**功能**:
- 停止所有相关进程
- 深度清理所有安装目录
- 完全清理注册表项
- 清理文件关联、启动项、快捷方式
- 清理临时文件和用户数据

**使用方法**:
```powershell
# 以管理员身份运行PowerShell
# 进入项目目录
cd "path\to\SimiTalk-electron"

# 运行清理脚本
.\build\cleanup-installations.ps1

# 或者使用详细模式
.\build\cleanup-installations.ps1 -Verbose

# 清理后自动启动安装程序（如果有）
.\build\cleanup-installations.ps1 -Force
```

### 3. 批处理文件基础清理

**文件位置**: `build/cleanup-installations.bat`

**功能**:
- 停止相关进程
- 清理安装目录和用户数据
- 删除快捷方式
- 清理临时文件

**使用方法**:
```cmd
# 双击运行或在命令行中执行
build\cleanup-installations.bat
```

## 清理范围

### 安装目录
- `%ProgramFiles%\私米`
- `%ProgramFiles%\私米Dev`
- `%ProgramFiles%\SimiTalk`
- `%LOCALAPPDATA%\Programs\私米`
- `%LOCALAPPDATA%\Programs\私米Dev`
- `%LOCALAPPDATA%\Programs\SimiTalk-Global`
- 以及其他可能的安装路径

### 用户数据
- `%APPDATA%\私米`
- `%APPDATA%\私米Dev`
- `%APPDATA%\SimiTalk`
- `%USERPROFILE%\AppData\Local\私米`
- `%USERPROFILE%\AppData\Roaming\私米`

### 注册表项
- 卸载信息 (`HKLM/HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall`)
- 应用设置 (`HKLM/HKCU\Software\私米`)
- 全局版本设置 (`HKLM/HKCU\Software\SimiTalk`)
- 文件关联
- 启动项

### 快捷方式
- 桌面快捷方式
- 开始菜单快捷方式

## 使用建议

### 对于普通用户
1. 直接运行安装程序，NSIS脚本会自动清理
2. 如果遇到问题，可以运行批处理文件进行基础清理

### 对于开发人员
1. 使用PowerShell脚本进行深度清理
2. 确保以管理员权限运行
3. 在清理后重新构建项目

### 对于系统管理员
1. 使用PowerShell脚本进行批量部署前的清理
2. 可以修改脚本以适应企业环境需求

## 注意事项

### 安全提醒
- 清理操作会删除所有SimiTalk相关数据
- 建议在清理前备份重要数据
- 确保没有重要文件在应用目录中

### 权限要求
- 注册表清理需要管理员权限
- 某些系统目录的删除需要管理员权限
- 建议以管理员身份运行清理工具

### 兼容性
- 支持Windows 7及以上版本
- 支持32位和64位系统
- 支持中文和英文系统

## 故障排除

### 常见问题

**Q: 清理后仍然无法安装**
A: 尝试以管理员身份运行PowerShell脚本，或手动检查注册表

**Q: 某些文件无法删除**
A: 确保没有进程在使用这些文件，尝试重启系统后再次清理

**Q: 注册表清理失败**
A: 检查是否有防病毒软件阻止，或使用注册表编辑器手动清理

### 手动清理步骤
如果自动工具无法完全清理，可以手动执行以下步骤：

1. 停止所有相关进程
2. 删除安装目录
3. 清理注册表项
4. 删除快捷方式
5. 清理用户数据

## 技术支持

如果遇到问题，请：
1. 查看清理工具的详细输出
2. 检查Windows事件查看器中的错误信息
3. 联系技术支持团队

---

**版本**: 1.0.0  
**更新日期**: 2025-01-27  
**维护者**: SimiTalk开发团队
