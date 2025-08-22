!include "LogicLib.nsh"
!include "x64.nsh"
!include "UAC.nsh"

!ifndef APP_ID
!define APP_ID "SimiTalk"
!endif

Var /GLOBAL userInstallPath
Var /GLOBAL userUninstaller
Var /GLOBAL machineInstallPath
Var /GLOBAL machineUninstaller

!ifndef UNINSTALL_APP_KEY
!define UNINSTALL_APP_KEY "${APP_ID}"
!endif

!macro _FindByKey ROOT KEYNAME
  ClearErrors
  ReadRegStr $R1 ${ROOT} "Software\Microsoft\Windows\CurrentVersion\Uninstall\${KEYNAME}" "InstallLocation"
  ${IfNot} ${Errors}
    StrCpy $R9 "found"
    ReadRegStr $R2 ${ROOT} "Software\Microsoft\Windows\CurrentVersion\Uninstall\${KEYNAME}" "UninstallString"
  ${EndIf}
!macroend

!macro _FindByDisplayName ROOT
  ClearErrors
  StrCpy $3 0
  loop_${ROOT}:
    EnumRegKey $4 ${ROOT} "Software\Microsoft\Windows\CurrentVersion\Uninstall" $3
    ${If} $4 == ""
      Goto end_${ROOT}
    ${EndIf}
    ReadRegStr $5 ${ROOT} "Software\Microsoft\Windows\CurrentVersion\Uninstall\$4" "DisplayName"
    ${If} $5 == "${UNINSTALL_DISPLAY_NAME}"
      ReadRegStr $R1 ${ROOT} "Software\Microsoft\Windows\CurrentVersion\Uninstall\$4" "InstallLocation"
      ReadRegStr $R2 ${ROOT} "Software\Microsoft\Windows\CurrentVersion\Uninstall\$4" "UninstallString"
      StrCpy $R9 "found"
      Goto end_${ROOT}
    ${EndIf}
    IntOp $3 $3 + 1
    Goto loop_${ROOT}
  end_${ROOT}:
!macroend

Function FindAllExistingInstalls
  StrCpy $userInstallPath ""
  StrCpy $userUninstaller ""
  StrCpy $machineInstallPath ""
  StrCpy $machineUninstaller ""

  StrCpy $6 0
  view_loop:
    ${If} $6 = 0
      SetRegView 64
    ${Else}
      SetRegView 32
    ${EndIf}

    ; HKCU
    StrCpy $R9 ""
    !insertmacro _FindByKey HKCU "${UNINSTALL_APP_KEY}"
    ${If} $R9 != "found"
      !insertmacro _FindByKey HKCU "${APP_ID}"
    ${EndIf}
    ${If} $R9 != "found"
      !insertmacro _FindByDisplayName HKCU
    ${EndIf}
    ${If} $R9 == "found"
      ${If} $userInstallPath == ""
        StrCpy $userInstallPath $R1
        StrCpy $userUninstaller $R2
      ${EndIf}
    ${EndIf}

    ; HKLM
    StrCpy $R9 ""
    !insertmacro _FindByKey HKLM "${UNINSTALL_APP_KEY}"
    ${If} $R9 != "found"
      !insertmacro _FindByKey HKLM "${APP_ID}"
    ${EndIf}
    ${If} $R9 != "found"
      !insertmacro _FindByDisplayName HKLM
    ${EndIf}
    ${If} $R9 == "found"
      ${If} $machineInstallPath == ""
        StrCpy $machineInstallPath $R1
        StrCpy $machineUninstaller $R2
      ${EndIf}
    ${EndIf}

    IntOp $6 $6 + 1
    ${IfThen} $6 < 2 ${|} Goto view_loop ${|}
FunctionEnd

!macro _ShowUninstallDialog
  ${If} $userInstallPath != ""
  ${OrIf} $machineInstallPath != ""
    StrCpy $0 "检测到 SimiTalk 已安装:$\r$\n"
    StrCpy $0 "$0$\r$\n"
    ${If} $userInstallPath != ""
      StrCpy $0 "$0用户范围安装位置: $userInstallPath$\r$\n"
    ${EndIf}
    ${If} $machineInstallPath != ""
      StrCpy $0 "$0系统全局安装位置: $machineInstallPath$\r$\n"
    ${EndIf}
    StrCpy $0 "$0$\r$\n继续安装前需要卸载所有现有版本。$\r$\n$\r$\n是否现在卸载? (是=卸载并继续 / 否=退出)"

    MessageBox MB_YESNO|MB_ICONEXCLAMATION "$0" IDYES do_uninstall IDNO abort_install
    Goto abort_install

    do_uninstall:
      ${If} $userInstallPath != ""
        DetailPrint "正在卸载用户范围安装: $userInstallPath"
        DetailPrint "卸载命令: $userUninstaller"
        ClearErrors
        ${If} $userUninstaller != ""
          DetailPrint "执行卸载命令: $userUninstaller /S _?=$userInstallPath"
          ExecWait '"$userUninstaller" /S _?=$userInstallPath'
          ${If} ${Errors}
            DetailPrint "卸载命令执行出错，尝试不带参数的卸载..."
            ExecWait '"$userUninstaller" _?=$userInstallPath'
            ${If} ${Errors}
              MessageBox MB_OK|MB_ICONSTOP "卸载用户范围安装失败，请手动卸载后重试。"
              Abort
            ${EndIf}
          ${EndIf}
        ${Else}
          DetailPrint "找不到用户范围卸载程序: $userUninstaller"
          MessageBox MB_OK|MB_ICONSTOP "找不到用户范围卸载程序，请手动卸载后重试。"
          Abort
        ${EndIf}
        Sleep 2000
      ${EndIf}

      ${If} $machineInstallPath != ""
        DetailPrint "正在卸载系统全局安装: $machineInstallPath"
        DetailPrint "卸载命令: $machineUninstaller"
        ClearErrors
        ${If} $machineUninstaller != ""
          DetailPrint "执行卸载命令: $machineUninstaller /S _?=$machineInstallPath"
          ExecWait '"$machineUninstaller" /S _?=$machineInstallPath'
          ${If} ${Errors}
            DetailPrint "卸载命令执行出错，尝试不带参数的卸载..."
            ExecWait '"$machineUninstaller" _?=$machineInstallPath'
            ${If} ${Errors}
              MessageBox MB_OK|MB_ICONSTOP "卸载系统全局安装失败，请使用管理员权限或手动卸载。"
              Abort
            ${EndIf}
          ${EndIf}
        ${Else}
          DetailPrint "找不到系统全局卸载程序: $machineUninstaller"
          MessageBox MB_OK|MB_ICONSTOP "找不到系统全局卸载程序，请手动卸载后重试。"
          Abort
        ${EndIf}
        Sleep 2000
      ${EndIf}

      ; 卸载后再次检查
      DetailPrint "验证卸载是否成功..."
      Call FindAllExistingInstalls
      ${If} $userInstallPath != ""
      ${OrIf} $machineInstallPath != ""
        DetailPrint "检测到旧版本仍然存在，尝试强制删除注册表项..."
        
        ${If} $userInstallPath != ""
          DetailPrint "删除用户级注册表项 UNINSTALL_APP_KEY..."
          DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}"
          ClearErrors
          ${If} ${Errors}
            DetailPrint "删除用户级注册表项 UNINSTALL_APP_KEY 失败"
          ${Else}
            DetailPrint "删除用户级注册表项 UNINSTALL_APP_KEY 成功"
          ${EndIf}
          
          DetailPrint "删除用户级注册表项 APP_ID..."
          DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP_ID}"
          ClearErrors
          ${If} ${Errors}
            DetailPrint "删除用户级注册表项 APP_ID 失败"
          ${Else}
            DetailPrint "删除用户级注册表项 APP_ID 成功"
          ${EndIf}
        ${EndIf}
        
        ${If} $machineInstallPath != ""
          DetailPrint "删除系统级注册表项 UNINSTALL_APP_KEY..."
          DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}"
          ClearErrors
          ${If} ${Errors}
            DetailPrint "删除系统级注册表项 UNINSTALL_APP_KEY 失败，可能需要管理员权限"
          ${Else}
            DetailPrint "删除系统级注册表项 UNINSTALL_APP_KEY 成功"
          ${EndIf}
          
          DetailPrint "删除系统级注册表项 APP_ID..."
          DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP_ID}"
          ClearErrors
          ${If} ${Errors}
            DetailPrint "删除系统级注册表项 APP_ID 失败，可能需要管理员权限"
          ${Else}
            DetailPrint "删除系统级注册表项 APP_ID 成功"
          ${EndIf}
        ${EndIf}
        
        ; 再次验证
        Call FindAllExistingInstalls
        ${If} $userInstallPath != ""
        ${OrIf} $machineInstallPath != ""
          MessageBox MB_YESNO|MB_ICONEXCLAMATION "仍检测到历史安装，是否再次尝试卸载？否将退出安装。" IDYES do_uninstall IDNO abort_install
        ${Else}
          DetailPrint "注册表项已成功删除，旧版本卸载完成"
          Goto continue_install
        ${EndIf}
      ${Else}
        DetailPrint "旧版本卸载完成，继续安装新版本..."
        Goto continue_install
      ${EndIf}

    abort_install:
      Abort

    continue_install:
      DetailPrint "继续安装..."
  ${EndIf}
!macroend

!macro preInit
  ; 设置默认安装路径（保持与原逻辑一致）
  ${If} ${RunningX64}
    SetRegView 64
  ${Else}
    SetRegView 32
  ${EndIf}
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\SimiTalk-Global"
  WriteRegExpandStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation  $INSTDIR
  WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation  $INSTDIR

  ; 检查并提示卸载历史版本
  Call FindAllExistingInstalls
  !insertmacro _ShowUninstallDialog
!macroend