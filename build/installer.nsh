!macro preInit
  SetRegView 64
  
  # 检查并卸载之前的所有版本
  !define UNINSTALL_REG_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall"
  
  # 检查64位注册表中的安装信息
  ReadRegStr $R0 HKLM "${UNINSTALL_REG_KEY}\{${PRODUCT_GUID}}" "UninstallString"
  ${If} $R0 != ""
    DetailPrint "发现已安装的64位版本，正在卸载..."
    ExecWait '$R0 /S _?=$INSTDIR'
    Delete $R0
    RMDir $INSTDIR
  ${EndIf}
  
  # 检查用户注册表中的安装信息
  ReadRegStr $R0 HKCU "${UNINSTALL_REG_KEY}\{${PRODUCT_GUID}}" "UninstallString"
  ${If} $R0 != ""
    DetailPrint "发现已安装的用户版本，正在卸载..."
    ExecWait '$R0 /S _?=$INSTDIR'
    Delete $R0
    RMDir $INSTDIR
  ${EndIf}
  
  # 检查其他可能的安装路径
  ${If} ${FileExists} "$PROGRAMFILES\私米\私米.exe"
    DetailPrint "发现程序文件中的安装，正在删除..."
    RMDir /r "$PROGRAMFILES\私米"
  ${EndIf}
  
  ${If} ${FileExists} "$PROGRAMFILES64\私米\私米.exe"
    DetailPrint "发现64位程序文件中的安装，正在删除..."
    RMDir /r "$PROGRAMFILES64\私米"
  ${EndIf}
  
  ${If} ${FileExists} "$LOCALAPPDATA\Programs\私米\私米.exe"
    DetailPrint "发现本地应用数据中的安装，正在删除..."
    RMDir /r "$LOCALAPPDATA\Programs\私米"
  ${EndIf}
  
  # 检查开发版本
  ${If} ${FileExists} "$PROGRAMFILES\私米Dev\私米Dev.exe"
    DetailPrint "发现开发版本，正在删除..."
    RMDir /r "$PROGRAMFILES\私米Dev"
  ${EndIf}
  
  ${If} ${FileExists} "$LOCALAPPDATA\Programs\私米Dev\私米Dev.exe"
    DetailPrint "发现开发版本，正在删除..."
    RMDir /r "$LOCALAPPDATA\Programs\私米Dev"
  ${EndIf}
  
  # 检查全局版本
  ${If} ${FileExists} "$PROGRAMFILES\SimiTalk\SimiTalk.exe"
    DetailPrint "发现全局版本，正在删除..."
    RMDir /r "$PROGRAMFILES\SimiTalk"
  ${EndIf}
  
  ${If} ${FileExists} "$LOCALAPPDATA\Programs\SimiTalk-Global\SimiTalk.exe"
    DetailPrint "发现全局版本，正在删除..."
    RMDir /r "$LOCALAPPDATA\Programs\SimiTalk-Global"
  ${EndIf}
  
  # 清理注册表残留
  DeleteRegKey HKLM "${UNINSTALL_REG_KEY}\{${PRODUCT_GUID}}"
  DeleteRegKey HKCU "${UNINSTALL_REG_KEY}\{${PRODUCT_GUID}}"
  DeleteRegKey HKLM "Software\私米"
  DeleteRegKey HKCU "Software\私米"
  DeleteRegKey HKLM "Software\SimiTalk"
  DeleteRegKey HKCU "Software\SimiTalk"
  
  # 设置默认安装路径
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\私米"
  
  # 写入注册表安装位置
  WriteRegExpandStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation $INSTDIR
  WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation $INSTDIR
  
  SetRegView 32
  
  # 32位注册表检查
  ReadRegStr $R0 HKLM "${UNINSTALL_REG_KEY}\{${PRODUCT_GUID}}" "UninstallString"
  ${If} $R0 != ""
    DetailPrint "发现已安装的32位版本，正在卸载..."
    ExecWait '$R0 /S _?=$INSTDIR'
    Delete $R0
    RMDir $INSTDIR
  ${EndIf}
  
  ReadRegStr $R0 HKCU "${UNINSTALL_REG_KEY}\{${PRODUCT_GUID}}" "UninstallString"
  ${If} $R0 != ""
    DetailPrint "发现已安装的32位用户版本，正在卸载..."
    ExecWait '$R0 /S _?=$INSTDIR'
    Delete $R0
    RMDir $INSTDIR
  ${EndIf}
  
  # 32位注册表清理
  DeleteRegKey HKLM "${UNINSTALL_REG_KEY}\{${PRODUCT_GUID}}"
  DeleteRegKey HKCU "${UNINSTALL_REG_KEY}\{${PRODUCT_GUID}}"
  
  # 设置32位安装路径
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\私米"
  WriteRegExpandStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation $INSTDIR
  WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation $INSTDIR
  
!macroend

!macro customUnInit
  # 卸载时清理所有相关文件和注册表
  SetRegView 64
  
  # 删除安装目录
  RMDir /r "$INSTDIR"
  
  # 清理注册表
  DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\{${PRODUCT_GUID}}"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\{${PRODUCT_GUID}}"
  DeleteRegKey HKLM "Software\私米"
  DeleteRegKey HKCU "Software\私米"
  
  # 删除开始菜单快捷方式
  RMDir /r "$SMPROGRAMS\私米"
  
  # 删除桌面快捷方式
  Delete "$DESKTOP\私米.lnk"
  
  SetRegView 32
  DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\{${PRODUCT_GUID}}"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\{${PRODUCT_GUID}}"
  
!macroend
