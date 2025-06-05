!macro preInit
  SetRegView 64
  # 设置window默认安装路径
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\SimiTalkDev"
  # 全局安装
  WriteRegExpandStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation  $INSTDIR
  # 用户安装
  WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation  $INSTDIR 
  SetRegView 32
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\SimiTalkDev"
  WriteRegExpandStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation  $INSTDIR 
  WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation  $INSTDIR 
!macroend