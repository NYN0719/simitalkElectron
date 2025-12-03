!macro preInit
  SetRegView 64
  # Check for existing installation path
  ReadRegStr $0 HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation
  ${If} $0 != ""
    StrCpy $INSTDIR "$0"
  ${Else}
    ReadRegStr $0 HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation
    ${If} $0 != ""
      StrCpy $INSTDIR "$0"
    ${Else}
      # 设置window默认安装路径
      StrCpy $INSTDIR "$LOCALAPPDATA\Programs\SimiTalkDev-Global"
    ${EndIf}
  ${EndIf}
  # 全局安装
  WriteRegExpandStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation  $INSTDIR
  # 用户安装
  WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation  $INSTDIR 
  SetRegView 32
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\SimiTalkDev-Global"
  WriteRegExpandStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation  $INSTDIR 
  WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation  $INSTDIR 
!macroend

