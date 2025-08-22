; 自定义安装脚本 - 检测并卸载旧版本
; 使用 electron-builder 支持的回调函数

; 包含必要的头文件
!include LogicLib.nsh

; 声明变量
Var userInstallPath
Var machineInstallPath
Var foundInstallations

; 使用 customInstallMode 宏 - 在安装模式选择时执行
!macro customInstallMode
  StrCpy $foundInstallations ""
  StrCpy $userInstallPath ""
  StrCpy $machineInstallPath ""
  
  ; 检查用户级安装 (HKCU)
  ReadRegStr $userInstallPath HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "InstallLocation"
  ${If} $userInstallPath != ""
    StrCpy $foundInstallations "$foundInstallations用户级安装: $userInstallPath$\n"
  ${EndIf}
  
  ; 检查系统级安装 (HKLM)  
  ReadRegStr $machineInstallPath HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "InstallLocation"
  ${If} $machineInstallPath != ""
    StrCpy $foundInstallations "$foundInstallations系统级安装: $machineInstallPath$\n"
  ${EndIf}
  
  ; 如果找到任何安装，显示卸载对话框
  ${If} $foundInstallations != ""
    MessageBox MB_YESNO|MB_ICONQUESTION \
      "检测到 SimiTalk 已安装:$\n$\n$foundInstallations$\n继续安装前需要卸载所有现有版本。$\n$\n是否继续卸载并重新安装？" \
      IDYES uninstallAllMacro IDNO exitInstallMacro
      
    uninstallAllMacro:
      ; 卸载用户级安装
      ${If} $userInstallPath != ""
        ReadRegStr $R0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "UninstallString"
        ${If} $R0 != ""
          ExecWait '"$R0" /S'
          Sleep 2000
        ${EndIf}
      ${EndIf}
      
      ; 卸载系统级安装
      ${If} $machineInstallPath != ""
        ReadRegStr $R1 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "UninstallString"
        ${If} $R1 != ""
          ExecWait '"$R1" /S'
          Sleep 2000
        ${EndIf}
      ${EndIf}
      
      ; 验证卸载是否成功
      ReadRegStr $R2 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "InstallLocation"
      ReadRegStr $R3 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "InstallLocation"
      
      ${If} $R2 != ""
      ${OrIf} $R3 != ""
        MessageBox MB_OK|MB_ICONEXCLAMATION "警告: 部分旧版本可能未完全卸载。建议手动卸载后重新运行安装程序。"
      ${EndIf}
      
      Goto endCheckMacro
      
    exitInstallMacro:
      Quit
      
    endCheckMacro:
  ${EndIf}
!macroend