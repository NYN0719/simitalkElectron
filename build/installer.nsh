; 自定义安装脚本 - 检测并卸载旧版本
; 使用标准的 .onInit 回调函数

; 包含必要的头文件
!include LogicLib.nsh

; 声明变量
Var userInstallPath
Var machineInstallPath
Var foundInstallations

; 标准的初始化函数 - 在安装开始前执行
Function .onInit
  StrCpy $foundInstallations ""
  StrCpy $userInstallPath ""
  StrCpy $machineInstallPath ""
  
  ; 检查用户级安装 (HKCU)
  ReadRegStr $userInstallPath HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "InstallLocation"
  ${If} $userInstallPath != ""
    ReadRegStr $R4 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "DisplayName"
    ReadRegStr $R5 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "DisplayVersion"
    StrCpy $foundInstallations "$foundInstallations用户级安装: $R4 ($R5)$\n路径: $userInstallPath$\n$\n"
  ${EndIf}
  
  ; 检查系统级安装 (HKLM)  
  ReadRegStr $machineInstallPath HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "InstallLocation"
  ${If} $machineInstallPath != ""
    ReadRegStr $R6 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "DisplayName"
    ReadRegStr $R7 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "DisplayVersion"
    StrCpy $foundInstallations "$foundInstallations系统级安装: $R6 ($R7)$\n路径: $machineInstallPath$\n$\n"
  ${EndIf}
  
  ; 如果找到任何安装，显示卸载对话框
  ${If} $foundInstallations != ""
    MessageBox MB_YESNO|MB_ICONQUESTION \
      "检测到 SimiTalk 已安装:$\n$\n$foundInstallations继续安装前需要卸载所有现有版本。$\n$\n是否继续卸载并重新安装？" \
      IDYES uninstallAll IDNO exitInstall
      
    uninstallAll:
      ; 卸载用户级安装
      ${If} $userInstallPath != ""
        ReadRegStr $R0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "QuietUninstallString"
        ${If} $R0 != ""
          DetailPrint "正在卸载用户级安装..."
          DetailPrint "卸载命令: $R0"
          ClearErrors
          ExecWait '$R0 _?=$userInstallPath'
          ${If} ${Errors}
            DetailPrint "用户级安装卸载失败，尝试替代方法..."
          ${Else}
            DetailPrint "用户级安装卸载成功"
          ${EndIf}
          Sleep 2000
        ${Else}
          ReadRegStr $R0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "UninstallString"
          ${If} $R0 != ""
            DetailPrint "正在卸载用户级安装..."
            DetailPrint "卸载命令: $R0 /S"
            ClearErrors
            ExecWait '$R0 /S _?=$userInstallPath'
            ${If} ${Errors}
              DetailPrint "用户级安装卸载失败，尝试不带参数的卸载..."
              ExecWait '$R0 _?=$userInstallPath'
            ${Else}
              DetailPrint "用户级安装卸载成功"
            ${EndIf}
            Sleep 2000
          ${Else}
            DetailPrint "找不到用户级卸载程序"
          ${EndIf}
        ${EndIf}
      ${EndIf}
      
      ; 卸载系统级安装
      ${If} $machineInstallPath != ""
        ReadRegStr $R1 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "QuietUninstallString"
        ${If} $R1 != ""
          DetailPrint "正在卸载系统级安装..."
          DetailPrint "卸载命令: $R1"
          ClearErrors
          ExecWait '$R1 _?=$machineInstallPath'
          ${If} ${Errors}
            DetailPrint "系统级安装卸载失败，尝试替代方法..."
          ${Else}
            DetailPrint "系统级安装卸载成功"
          ${EndIf}
          Sleep 2000
        ${Else}
          ReadRegStr $R1 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "UninstallString"
          ${If} $R1 != ""
            DetailPrint "正在卸载系统级安装..."
            DetailPrint "卸载命令: $R1 /S"
            ClearErrors
            ExecWait '$R1 /S _?=$machineInstallPath'
            ${If} ${Errors}
              DetailPrint "系统级安装卸载失败，尝试不带参数的卸载..."
              ExecWait '$R1 _?=$machineInstallPath'
            ${Else}
              DetailPrint "系统级安装卸载成功"
            ${EndIf}
            Sleep 2000
          ${Else}
            DetailPrint "找不到系统级卸载程序"
          ${EndIf}
        ${EndIf}
      ${EndIf}
      
      ; 验证卸载是否成功
      DetailPrint "验证卸载是否成功..."
      ReadRegStr $R2 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "InstallLocation"
      ReadRegStr $R3 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "InstallLocation"
      
      ${If} $R2 != ""
      ${OrIf} $R3 != ""
        DetailPrint "检测到旧版本仍然存在，尝试强制删除注册表项..."
        
        ${If} $R2 != ""
          DetailPrint "删除用户级注册表项..."
          DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}"
        ${EndIf}
        
        ${If} $R3 != ""
          DetailPrint "删除系统级注册表项..."
          DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}"
        ${EndIf}
        
        ; 再次验证
        ReadRegStr $R2 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "InstallLocation"
        ReadRegStr $R3 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "InstallLocation"
        
        ${If} $R2 != ""
        ${OrIf} $R3 != ""
          MessageBox MB_YESNO|MB_ICONEXCLAMATION "警告: 部分旧版本可能未完全卸载。是否继续安装？" IDYES continue_anyway IDNO abort_install
          abort_install:
            Abort
          continue_anyway:
            DetailPrint "用户选择继续安装..."
        ${Else}
          DetailPrint "注册表项已成功删除"
        ${EndIf}
      ${Else}
        DetailPrint "旧版本卸载完成，继续安装新版本..."
      ${EndIf}
      
      Goto endCheck
      
    exitInstall:
      Quit
      
    endCheck:
  ${EndIf}
FunctionEnd