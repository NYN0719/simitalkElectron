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
        ClearErrors
        ExecWait '"$userUninstaller" /S _?=$userInstallPath'
        ${If} ${Errors}
          MessageBox MB_OK|MB_ICONSTOP "卸载用户范围安装失败，请手动卸载后重试。"
          Abort
        ${EndIf}
        Sleep 1200
      ${EndIf}

      ${If} $machineInstallPath != ""
        ClearErrors
        ExecWait '"$machineUninstaller" /S _?=$machineInstallPath'
        ${If} ${Errors}
          MessageBox MB_OK|MB_ICONSTOP "卸载系统全局安装失败，请使用管理员权限或手动卸载。"
          Abort
        ${EndIf}
        Sleep 1200
      ${EndIf}

      ; 卸载后再次检查
      Call FindAllExistingInstalls
      ${If} $userInstallPath != ""
      ${OrIf} $machineInstallPath != ""
        MessageBox MB_YESNO|MB_ICONEXCLAMATION "仍检测到历史安装，是否再次尝试卸载？否将退出安装。" IDYES do_uninstall IDNO abort_install
      ${EndIf}
      Goto continue_install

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