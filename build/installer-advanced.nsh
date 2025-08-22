!macro preInit
  SetRegView 64
  
  # 定义常量
  !define UNINSTALL_REG_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall"
  !define APP_REG_KEY "Software\私米"
  !define APP_GLOBAL_REG_KEY "Software\SimiTalk"
  
  DetailPrint "开始检查并清理之前的安装..."
  
  # 函数：强制删除目录
  !macro ForceDeleteDir path
    ${If} ${FileExists} "${path}"
      DetailPrint "正在删除目录: ${path}"
      RMDir /r "${path}"
      ${If} ${FileExists} "${path}"
        DetailPrint "警告: 目录删除失败: ${path}"
      ${EndIf}
    ${EndIf}
  !macroend
  
  # 函数：强制删除文件
  !macro ForceDeleteFile path
    ${If} ${FileExists} "${path}"
      DetailPrint "正在删除文件: ${path}"
      Delete "${path}"
      ${If} ${FileExists} "${path}"
        DetailPrint "警告: 文件删除失败: ${path}"
      ${EndIf}
    ${EndIf}
  !macroend
  
  # 函数：清理注册表项
  !macro CleanRegKey root key
    ${If} ${RegKeyExists} "${root}" "${key}"
      DetailPrint "正在清理注册表: ${root}\${key}"
      DeleteRegKey "${root}" "${key}"
    ${EndIf}
  !macroend
  
  # 1. 检查并卸载通过注册表安装的版本
  ReadRegStr $R0 HKLM "${UNINSTALL_REG_KEY}\{${PRODUCT_GUID}}" "UninstallString"
  ${If} $R0 != ""
    DetailPrint "发现已安装的64位版本，正在卸载..."
    ${If} ${FileExists} "$R0"
      ExecWait '$R0 /S _?=$INSTDIR'
      !insertmacro ForceDeleteFile "$R0"
    ${EndIf}
  ${EndIf}
  
  ReadRegStr $R0 HKCU "${UNINSTALL_REG_KEY}\{${PRODUCT_GUID}}" "UninstallString"
  ${If} $R0 != ""
    DetailPrint "发现已安装的用户版本，正在卸载..."
    ${If} ${FileExists} "$R0"
      ExecWait '$R0 /S _?=$INSTDIR'
      !insertmacro ForceDeleteFile "$R0"
    ${EndIf}
  ${EndIf}
  
  # 2. 检查并删除所有可能的安装目录
  !insertmacro ForceDeleteDir "$PROGRAMFILES\私米"
  !insertmacro ForceDeleteDir "$PROGRAMFILES64\私米"
  !insertmacro ForceDeleteDir "$LOCALAPPDATA\Programs\私米"
  !insertmacro ForceDeleteDir "$APPDATA\私米"
  !insertmacro ForceDeleteDir "$USERPROFILE\AppData\Local\私米"
  !insertmacro ForceDeleteDir "$USERPROFILE\AppData\Roaming\私米"
  
  # 检查开发版本
  !insertmacro ForceDeleteDir "$PROGRAMFILES\私米Dev"
  !insertmacro ForceDeleteDir "$PROGRAMFILES64\私米Dev"
  !insertmacro ForceDeleteDir "$LOCALAPPDATA\Programs\私米Dev"
  !insertmacro ForceDeleteDir "$APPDATA\私米Dev"
  
  # 检查全局版本
  !insertmacro ForceDeleteDir "$PROGRAMFILES\SimiTalk"
  !insertmacro ForceDeleteDir "$PROGRAMFILES64\SimiTalk"
  !insertmacro ForceDeleteDir "$LOCALAPPDATA\Programs\SimiTalk-Global"
  !insertmacro ForceDeleteDir "$APPDATA\SimiTalk"
  
  # 3. 检查并删除可执行文件
  !insertmacro ForceDeleteFile "$PROGRAMFILES\私米\私米.exe"
  !insertmacro ForceDeleteFile "$PROGRAMFILES64\私米\私米.exe"
  !insertmacro ForceDeleteFile "$LOCALAPPDATA\Programs\私米\私米.exe"
  !insertmacro ForceDeleteFile "$PROGRAMFILES\私米Dev\私米Dev.exe"
  !insertmacro ForceDeleteFile "$PROGRAMFILES\SimiTalk\SimiTalk.exe"
  !insertmacro ForceDeleteFile "$LOCALAPPDATA\Programs\SimiTalk-Global\SimiTalk.exe"
  
  # 4. 清理注册表
  !insertmacro CleanRegKey HKLM "${UNINSTALL_REG_KEY}\{${PRODUCT_GUID}}"
  !insertmacro CleanRegKey HKCU "${UNINSTALL_REG_KEY}\{${PRODUCT_GUID}}"
  !insertmacro CleanRegKey HKLM "${APP_REG_KEY}"
  !insertmacro CleanRegKey HKCU "${APP_REG_KEY}"
  !insertmacro CleanRegKey HKLM "${APP_GLOBAL_REG_KEY}"
  !insertmacro CleanRegKey HKCU "${APP_GLOBAL_REG_KEY}"
  
  # 5. 清理文件关联
  !insertmacro CleanRegKey HKLM "Software\Classes\Applications\私米.exe"
  !insertmacro CleanRegKey HKLM "Software\Classes\Applications\私米Dev.exe"
  !insertmacro CleanRegKey HKLM "Software\Classes\Applications\SimiTalk.exe"
  
  # 6. 清理启动项
  !insertmacro CleanRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Run"
  !insertmacro CleanRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Run"
  
  # 7. 设置新的安装路径
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\私米"
  
  # 写入新的注册表安装位置
  WriteRegExpandStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation $INSTDIR
  WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation $INSTDIR
  
  # 32位注册表检查
  SetRegView 32
  
  ReadRegStr $R0 HKLM "${UNINSTALL_REG_KEY}\{${PRODUCT_GUID}}" "UninstallString"
  ${If} $R0 != ""
    DetailPrint "发现已安装的32位版本，正在卸载..."
    ${If} ${FileExists} "$R0"
      ExecWait '$R0 /S _?=$INSTDIR'
      !insertmacro ForceDeleteFile "$R0"
    ${EndIf}
  ${EndIf}
  
  ReadRegStr $R0 HKCU "${UNINSTALL_REG_KEY}\{${PRODUCT_GUID}}" "UninstallString"
  ${If} $R0 != ""
    DetailPrint "发现已安装的32位用户版本，正在卸载..."
    ${If} ${FileExists} "$R0"
      ExecWait '$R0 /S _?=$INSTDIR'
      !insertmacro ForceDeleteFile "$R0"
    ${EndIf}
  ${EndIf}
  
  # 32位注册表清理
  !insertmacro CleanRegKey HKLM "${UNINSTALL_REG_KEY}\{${PRODUCT_GUID}}"
  !insertmacro CleanRegKey HKCU "${UNINSTALL_REG_KEY}\{${PRODUCT_GUID}}"
  !insertmacro CleanRegKey HKLM "${APP_REG_KEY}"
  !insertmacro CleanRegKey HKCU "${APP_REG_KEY}"
  
  # 设置32位安装路径
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\私米"
  WriteRegExpandStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation $INSTDIR
  WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation $INSTDIR
  
  DetailPrint "之前的安装清理完成，准备安装新版本..."
  
!macroend

!macro customUnInit
  DetailPrint "正在完全卸载应用..."
  
  SetRegView 64
  
  # 删除安装目录
  ${If} ${FileExists} "$INSTDIR"
    DetailPrint "正在删除安装目录: $INSTDIR"
    RMDir /r "$INSTDIR"
  ${EndIf}
  
  # 清理注册表
  !insertmacro CleanRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\{${PRODUCT_GUID}}"
  !insertmacro CleanRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\{${PRODUCT_GUID}}"
  !insertmacro CleanRegKey HKLM "Software\私米"
  !insertmacro CleanRegKey HKCU "Software\私米"
  !insertmacro CleanRegKey HKLM "Software\SimiTalk"
  !insertmacro CleanRegKey HKCU "Software\SimiTalk"
  
  # 删除开始菜单快捷方式
  ${If} ${FileExists} "$SMPROGRAMS\私米"
    DetailPrint "正在删除开始菜单快捷方式"
    RMDir /r "$SMPROGRAMS\私米"
  ${EndIf}
  
  # 删除桌面快捷方式
  ${If} ${FileExists} "$DESKTOP\私米.lnk"
    DetailPrint "正在删除桌面快捷方式"
    Delete "$DESKTOP\私米.lnk"
  ${EndIf}
  
  # 清理用户数据
  ${If} ${FileExists} "$APPDATA\私米"
    DetailPrint "正在删除用户数据"
    RMDir /r "$APPDATA\私米"
  ${EndIf}
  
  ${If} ${FileExists} "$LOCALAPPDATA\私米"
    DetailPrint "正在删除本地用户数据"
    RMDir /r "$LOCALAPPDATA\私米"
  ${EndIf}
  
  # 32位注册表清理
  SetRegView 32
  !insertmacro CleanRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\{${PRODUCT_GUID}}"
  !insertmacro CleanRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\{${PRODUCT_GUID}}"
  !insertmacro CleanRegKey HKLM "Software\私米"
  !insertmacro CleanRegKey HKCU "Software\私米"
  
  DetailPrint "应用卸载完成"
  
!macroend
