!include "LogicLib.nsh"
!include "x64.nsh"
!include "MUI2.nsh"

; 定义变量
Var /GLOBAL installScope
Var /GLOBAL existingInstallPath
Var /GLOBAL existingUninstaller
Var /GLOBAL installMutexHandle
Var /GLOBAL detectedScopeType
Var /GLOBAL userInstallPath
Var /GLOBAL machineInstallPath

Function showInstallationDialog
    StrCmp $userInstallPath "" 0 +2
      StrCpy $R2 "$R2• 用户范围安装位置: $userInstallPath$\n"
    StrCmp $machineInstallPath "" 0 +2
      StrCpy $R2 "$R2• 系统全局范围安装位置: $machineInstallPath$\n"

    StrCmp $R2 "" continueInstall

    MessageBox MB_YESNOCANCEL|MB_ICONEXCLAMATION \
      "检测到 SimiTalk 已安装:$\n$\n$R2$\n\
      继续安装前需要卸载所有现有版本。$\n$\n\
      请选择:$\n\
      • 是(Y): 卸载所有现有版本并重新安装$\n\
      • 否(N): 退出安装程序$\n\
      • 取消: 退出安装程序" /SD IDNO $R0
    
    StrCmp $R0 "IDYES" 0 +2
      Goto uninstallAll
    StrCmp $R0 "IDNO" 0 +2
      Goto exitInstall
    Goto exitInstall  ; IDCANCEL 的情况

    uninstallAll:
      DetailPrint "正在卸载所有现有版本..."
      StrCmp $userInstallPath "" +4 0
        DetailPrint "正在卸载用户范围安装..."
        ClearErrors
        ExecWait '"$userUninstaller" /S _?=$userInstallPath'
        IfErrors 0 +2
          MessageBox MB_OK|MB_ICONSTOP "卸载用户范围安装失败！请手动卸载后再尝试安装。"
          Abort
        Sleep 2000
      StrCmp $machineInstallPath "" +4 0
        DetailPrint "正在卸载系统全局范围安装..."
        ClearErrors
        ExecWait '"$machineUninstaller" /S _?=$machineInstallPath'
        IfErrors 0 +2
          MessageBox MB_OK|MB_ICONSTOP "卸载系统全局范围安装失败！您可能需要管理员权限。"
          Abort
        Sleep 2000
      ; 卸载后重新检查是否还有其他安装
      !insertmacro checkExistingInstallation
      StrCmp $userInstallPath "" 0 +2
        StrCpy $R3 "$R3• 用户范围: $userInstallPath$\n"
      StrCmp $machineInstallPath "" 0 +2
        StrCpy $R3 "$R3• 系统全局范围: $machineInstallPath$\n"
      StrCmp $R3 "" continueInstall
      MessageBox MB_YESNO|MB_ICONEXCLAMATION \
        "检测到仍有 SimiTalk 安装存在:$\n$\n$R3$\n\
        是否尝试再次卸载？选择否将退出安装。" \
        IDYES uninstallAll
        IDNO exitInstall
      Goto continueInstall

    exitInstall:
      DetailPrint "用户选择退出安装。"
      Abort

    continueInstall:
      DetailPrint "继续安装过程..."
  FunctionEnd
    ClearErrors
    ReadRegStr $userInstallPath HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP_ID}" "InstallLocation"
    ReadRegStr $userUninstaller HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP_ID}" "UninstallString"
  ${EndIf}
  
  ; 检查系统范围安装
  Push "HKLM"
  Call FindExistingInstallation
  ${If} $uninstallKey != ""
    ClearErrors
    ReadRegStr $machineInstallPath HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP_ID}" "InstallLocation"
    ReadRegStr $machineUninstaller HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP_ID}" "UninstallString"
  ${EndIf}
  
  ; 如果任一范围存在安装，显示卸载提示
  ${If} $userInstallPath != "" 
  ${OrIf} $machineInstallPath != ""
    ${If} $userInstallPath != ""
      StrCpy $existingInstallPath $userInstallPath
      StrCpy $existingUninstaller $userUninstaller
      StrCpy $detectedScopeType "用户范围"
    ${EndIf}
    ${If} $machineInstallPath != ""
      StrCpy $existingInstallPath $machineInstallPath
      StrCpy $existingUninstaller $machineUninstaller
      StrCpy $detectedScopeType "系统全局范围"
    ${EndIf}
  ${EndIf}
!macroend

!macro showInstallationDialog
  ${If} $userInstallPath != "" 
  ${OrIf} $machineInstallPath != ""
    MessageBox MB_YESNOCANCEL|MB_ICONEXCLAMATION \
      "检测到 SimiTalk 已安装:$\n$\n\
      ${If} $userInstallPath != ""
      • 用户范围安装位置: $userInstallPath$\n\
      ${EndIf}
      ${If} $machineInstallPath != ""
      • 系统全局范围安装位置: $machineInstallPath$\n\
      ${EndIf}
      $\n\
      继续安装前需要卸载所有现有版本。$\n$\n\
      请选择:$\n\
      • 是(Y): 卸载所有现有版本并重新安装$\n\
      • 否(N): 退出安装程序$\n\
      • 取消: 退出安装程序" \
      IDYES uninstallAll
      IDNO exitInstall
      IDCANCEL exitInstall
    
    uninstallAll:
      DetailPrint "正在卸载所有现有版本..."
      
      ${If} $userInstallPath != ""
        DetailPrint "正在卸载用户范围安装..."
        ClearErrors
        ExecWait '"$userUninstaller" /S _?=$userInstallPath'
        ${If} ${Errors}
          MessageBox MB_OK|MB_ICONSTOP "卸载用户范围安装失败！请手动卸载后再尝试安装。"
          Abort
        ${EndIf}
        Sleep 2000
      ${EndIf}
      
      ${If} $machineInstallPath != ""
        DetailPrint "正在卸载系统全局范围安装..."
        ClearErrors
        ExecWait '"$machineUninstaller" /S _?=$machineInstallPath'
        ${If} ${Errors}
          MessageBox MB_OK|MB_ICONSTOP "卸载系统全局范围安装失败！您可能需要管理员权限。"
          Abort
        ${EndIf}
        Sleep 2000
      ${EndIf}
      
      ; 卸载后重新检查是否还有其他安装
      !insertmacro checkExistingInstallation
      ${If} $userInstallPath != "" 
      ${OrIf} $machineInstallPath != ""
        MessageBox MB_YESNO|MB_ICONEXCLAMATION \
          "检测到仍有 SimiTalk 安装存在:$\n$\n\
          ${If} $userInstallPath != ""
          • 用户范围: $userInstallPath$\n\
          ${EndIf}
          ${If} $machineInstallPath != ""
          • 系统全局范围: $machineInstallPath$\n\
          ${EndIf}
          $\n\
          是否尝试再次卸载？选择否将退出安装。" \
          IDYES uninstallAll
          IDNO exitInstall
      ${EndIf}
      
      Goto continueInstall
    
    exitInstall:
      DetailPrint "用户选择退出安装。"
      Abort
      
    continueInstall:
      DetailPrint "继续安装过程..."
  ${EndIf}
!macroend

!macro createInstallMutex
  ; 创建全局互斥锁，防止多个安装程序同时运行
  System::Call 'kernel32::CreateMutexA(i 0, i 0, t "Global\SimiTalk_Install_Mutex") i .r0 ?e'
  Pop $1
  StrCpy $installMutexHandle $0
  
  ${If} $1 != 0
    MessageBox MB_OK|MB_ICONEXCLAMATION "SimiTalk 安装程序已经在运行中！请等待当前安装完成或关闭其他安装程序实例。"
    Abort
  ${EndIf}
!macroend

!macro releaseInstallMutex
  ; 释放互斥锁
  ${If} $installMutexHandle != 0
    System::Call 'kernel32::CloseHandle(i $installMutexHandle)'
  ${EndIf}
!macroend

; 安装前初始化
!macro preInit
  DetailPrint "正在初始化 SimiTalk 安装程序..."
  
  ; 创建互斥锁
  !insertmacro createInstallMutex
  
  ; 初始化安装范围
  !insertmacro initInstallationScope
  
  ; 检查所有范围的现有安装
  !insertmacro checkExistingInstallation
  
  ; 显示安装对话框（如果需要）
  !insertmacro showInstallationDialog
!macroend

; 安装完成后
!macro customInstall
  DetailPrint "SimiTalk 安装完成！"
  !insertmacro releaseInstallMutex
!macroend

; 安装失败时
!macro customInstallFailed
  DetailPrint "SimiTalk 安装失败！"
  !insertmacro releaseInstallMutex
!macroend

; 卸载前
!macro customUnInstall
  DetailPrint "正在卸载 SimiTalk..."
!macroend

