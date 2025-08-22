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
          DetailPrint "安装路径: $userInstallPath"
          ClearErrors
          ExecWait '$R0 _?=$userInstallPath'
          ${If} ${Errors}
            DetailPrint "用户级安装卸载失败，尝试替代方法..."
            ReadRegStr $R0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "UninstallString"
            ${If} $R0 != ""
              DetailPrint "尝试使用UninstallString: $R0"
              ExecWait '$R0 /S _?=$userInstallPath'
              ${If} ${Errors}
                DetailPrint "带/S参数卸载失败，尝试不带参数卸载..."
                ExecWait '$R0 _?=$userInstallPath'
                ${If} ${Errors}
                  DetailPrint "所有卸载方法均失败"
                  MessageBox MB_YESNO|MB_ICONEXCLAMATION "用户级安装卸载失败，是否继续安装？" IDYES continue_user IDNO abort_user
                  abort_user:
                    Abort
                  continue_user:
                    DetailPrint "用户选择继续安装..."
                ${EndIf}
              ${EndIf}
            ${Else}
              DetailPrint "找不到用户级卸载程序"
              MessageBox MB_YESNO|MB_ICONEXCLAMATION "找不到用户级卸载程序，是否继续安装？" IDYES continue_user_missing IDNO abort_user_missing
              abort_user_missing:
                Abort
              continue_user_missing:
                DetailPrint "用户选择继续安装..."
            ${EndIf}
          ${Else}
            DetailPrint "用户级安装卸载成功"
          ${EndIf}
          Sleep 2000
        ${Else}
          ReadRegStr $R0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "UninstallString"
          ${If} $R0 != ""
            DetailPrint "正在卸载用户级安装..."
            DetailPrint "卸载命令: $R0 /S"
            DetailPrint "安装路径: $userInstallPath"
            ClearErrors
            ExecWait '$R0 /S _?=$userInstallPath'
            ${If} ${Errors}
              DetailPrint "用户级安装卸载失败，尝试不带参数的卸载..."
              ExecWait '$R0 _?=$userInstallPath'
              ${If} ${Errors}
                DetailPrint "所有卸载方法均失败"
                MessageBox MB_YESNO|MB_ICONEXCLAMATION "用户级安装卸载失败，是否继续安装？" IDYES continue_user2 IDNO abort_user2
                abort_user2:
                  Abort
                continue_user2:
                  DetailPrint "用户选择继续安装..."
              ${EndIf}
            ${Else}
              DetailPrint "用户级安装卸载成功"
            ${EndIf}
            Sleep 2000
          ${Else}
            DetailPrint "找不到用户级卸载程序"
            MessageBox MB_YESNO|MB_ICONEXCLAMATION "找不到用户级卸载程序，是否继续安装？" IDYES continue_user_missing2 IDNO abort_user_missing2
            abort_user_missing2:
              Abort
            continue_user_missing2:
              DetailPrint "用户选择继续安装..."
          ${EndIf}
        ${EndIf}
      ${EndIf}
      
      ; 卸载系统级安装
      ${If} $machineInstallPath != ""
        ReadRegStr $R1 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "QuietUninstallString"
        ${If} $R1 != ""
          DetailPrint "正在卸载系统级安装..."
          DetailPrint "卸载命令: $R1"
          DetailPrint "安装路径: $machineInstallPath"
          ClearErrors
          ExecWait '$R1 _?=$machineInstallPath'
          ${If} ${Errors}
            DetailPrint "系统级安装卸载失败，尝试替代方法..."
            ReadRegStr $R1 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "UninstallString"
            ${If} $R1 != ""
              DetailPrint "尝试使用UninstallString: $R1"
              ExecWait '$R1 /S _?=$machineInstallPath'
              ${If} ${Errors}
                DetailPrint "带/S参数卸载失败，尝试不带参数卸载..."
                ExecWait '$R1 _?=$machineInstallPath'
                ${If} ${Errors}
                  DetailPrint "所有卸载方法均失败"
                  MessageBox MB_YESNO|MB_ICONEXCLAMATION "系统级安装卸载失败，可能需要管理员权限。是否继续安装？" IDYES continue_machine IDNO abort_machine
                  abort_machine:
                    Abort
                  continue_machine:
                    DetailPrint "用户选择继续安装..."
                ${EndIf}
              ${EndIf}
            ${Else}
              DetailPrint "找不到系统级卸载程序"
              MessageBox MB_YESNO|MB_ICONEXCLAMATION "找不到系统级卸载程序，是否继续安装？" IDYES continue_machine_missing IDNO abort_machine_missing
              abort_machine_missing:
                Abort
              continue_machine_missing:
                DetailPrint "用户选择继续安装..."
            ${EndIf}
          ${Else}
            DetailPrint "系统级安装卸载成功"
          ${EndIf}
          Sleep 2000
        ${Else}
          ReadRegStr $R1 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "UninstallString"
          ${If} $R1 != ""
            DetailPrint "正在卸载系统级安装..."
            DetailPrint "卸载命令: $R1 /S"
            DetailPrint "安装路径: $machineInstallPath"
            ClearErrors
            ExecWait '$R1 /S _?=$machineInstallPath'
            ${If} ${Errors}
              DetailPrint "系统级安装卸载失败，尝试不带参数的卸载..."
              ExecWait '$R1 _?=$machineInstallPath'
              ${If} ${Errors}
                DetailPrint "所有卸载方法均失败"
                MessageBox MB_YESNO|MB_ICONEXCLAMATION "系统级安装卸载失败，可能需要管理员权限。是否继续安装？" IDYES continue_machine2 IDNO abort_machine2
                abort_machine2:
                  Abort
                continue_machine2:
                  DetailPrint "用户选择继续安装..."
              ${EndIf}
            ${Else}
              DetailPrint "系统级安装卸载成功"
            ${EndIf}
            Sleep 2000
          ${Else}
            DetailPrint "找不到系统级卸载程序"
            MessageBox MB_YESNO|MB_ICONEXCLAMATION "找不到系统级卸载程序，是否继续安装？" IDYES continue_machine_missing2 IDNO abort_machine_missing2
            abort_machine_missing2:
              Abort
            continue_machine_missing2:
              DetailPrint "用户选择继续安装..."
          ${EndIf}
        ${EndIf}
      ${EndIf}
      
      ; 验证卸载是否成功
      DetailPrint "验证卸载是否成功..."
      ReadRegStr $R2 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "InstallLocation"
      ReadRegStr $R3 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "InstallLocation"
      ReadRegStr $R4 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP_ID}" "InstallLocation"
      ReadRegStr $R5 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP_ID}" "InstallLocation"
      
      ${If} $R2 != ""
      ${OrIf} $R3 != ""
      ${OrIf} $R4 != ""
      ${OrIf} $R5 != ""
        DetailPrint "检测到旧版本仍然存在，尝试强制删除注册表项..."
        
        ${If} $R2 != ""
          DetailPrint "删除用户级注册表项 UNINSTALL_APP_KEY..."
          DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}"
          ClearErrors
          ${If} ${Errors}
            DetailPrint "删除用户级注册表项失败"
          ${Else}
            DetailPrint "删除用户级注册表项成功"
          ${EndIf}
        ${EndIf}
        
        ${If} $R4 != ""
          DetailPrint "删除用户级注册表项 APP_ID..."
          DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP_ID}"
          ClearErrors
          ${If} ${Errors}
            DetailPrint "删除用户级注册表项失败"
          ${Else}
            DetailPrint "删除用户级注册表项成功"
          ${EndIf}
        ${EndIf}
        
        ${If} $R3 != ""
          DetailPrint "删除系统级注册表项 UNINSTALL_APP_KEY..."
          DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}"
          ClearErrors
          ${If} ${Errors}
            DetailPrint "删除系统级注册表项失败，可能需要管理员权限"
          ${Else}
            DetailPrint "删除系统级注册表项成功"
          ${EndIf}
        ${EndIf}
        
        ${If} $R5 != ""
          DetailPrint "删除系统级注册表项 APP_ID..."
          DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP_ID}"
          ClearErrors
          ${If} ${Errors}
            DetailPrint "删除系统级注册表项失败，可能需要管理员权限"
          ${Else}
            DetailPrint "删除系统级注册表项成功"
          ${EndIf}
        ${EndIf}
        
        ; 再次验证
        ReadRegStr $R2 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "InstallLocation"
        ReadRegStr $R3 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}" "InstallLocation"
        ReadRegStr $R4 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP_ID}" "InstallLocation"
        ReadRegStr $R5 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP_ID}" "InstallLocation"
        
        ${If} $R2 != ""
        ${OrIf} $R3 != ""
        ${OrIf} $R4 != ""
        ${OrIf} $R5 != ""
          MessageBox MB_YESNO|MB_ICONEXCLAMATION "警告: 部分旧版本可能未完全卸载。是否继续安装？" IDYES continue_anyway IDNO abort_install
          abort_install:
            Abort
          continue_anyway:
            DetailPrint "用户选择继续安装..."
        ${Else}
          DetailPrint "注册表项已成功删除，旧版本卸载完成"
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