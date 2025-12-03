!macro preInit
  SetRegView 64
  # 设置window默认安装路径
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\SimiTalkDev-Global"
  # 全局安装
  WriteRegExpandStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation  $INSTDIR
  # 用户安装
  WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation  $INSTDIR 
  SetRegView 32
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\SimiTalkDev-Global"
  WriteRegExpandStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation  $INSTDIR 
  WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation  $INSTDIR 
!macroend

!macro customInit
  # 自动卸载旧版本 - Global版 (所有用户安装)
  ReadRegStr $0 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\com.simitalk-global.app" "UninstallString"
  ${If} $0 != ""
    DetailPrint "检测到SimiTalk Global旧版本（所有用户），正在自动卸载..."
    ExecWait '$0 /S' $1
    Sleep 1000
  ${EndIf}
  
  # 自动卸载旧版本 - Global版 (当前用户安装)
  ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\com.simitalk-global.app" "UninstallString"
  ${If} $0 != ""
    DetailPrint "检测到SimiTalk Global旧版本（当前用户），正在自动卸载..."
    ExecWait '$0 /S' $1
    Sleep 1000
  ${EndIf}
  
  # 自动卸载旧版本 - 标准版"私米" (所有用户安装)
  ReadRegStr $0 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\com.simitalk.app" "UninstallString"
  ${If} $0 != ""
    DetailPrint "检测到私米旧版本（所有用户），正在自动卸载..."
    ExecWait '$0 /S' $1
    Sleep 1000
  ${EndIf}
  
  # 自动卸载旧版本 - 标准版"私米" (当前用户安装)
  ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\com.simitalk.app" "UninstallString"
  ${If} $0 != ""
    DetailPrint "检测到私米旧版本（当前用户），正在自动卸载..."
    ExecWait '$0 /S' $1
    Sleep 1000
  ${EndIf}
  
  # 清理可能残留的旧安装目录
  ${If} ${FileExists} "$LOCALAPPDATA\Programs\SimiTalk-Global\*.*"
    RMDir /r "$LOCALAPPDATA\Programs\SimiTalk-Global"
  ${EndIf}
  
  ${If} ${FileExists} "$LOCALAPPDATA\Programs\SimiTalk\*.*"
    RMDir /r "$LOCALAPPDATA\Programs\SimiTalk"
  ${EndIf}
!macroend