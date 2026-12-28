; 升级时清掉旧英文快捷方式，并把已固定的任务栏项改回「茶话间」。
; productName 仍为 Teahouse，避免安装路径出现中文（决议 #60）。
; Windows 安装版自留当前 nsis 安装器到数据目录，供局域网更新源回传（决议 #166/#323）。

!macro removeLegacyShortcut target
  ${if} ${FileExists} "${target}"
    Delete "${target}"
  ${endIf}
!macroend

!macro renamePinnedTaskbarShortcut oldName newName
  ${if} ${FileExists} "$APPDATA\Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar\${oldName}"
    ${if} ${FileExists} "$APPDATA\Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar\${newName}"
      Delete "$APPDATA\Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar\${oldName}"
    ${else}
      Rename "$APPDATA\Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar\${oldName}" "$APPDATA\Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar\${newName}"
    ${endIf}
  ${endIf}
!macroend

!macro cleanupLegacyWindowsDisplayNames
  !insertmacro removeLegacyShortcut "$SMPROGRAMS\Teahouse.lnk"
  !insertmacro removeLegacyShortcut "$SMPROGRAMS\Pantry.lnk"
  !insertmacro removeLegacyShortcut "$DESKTOP\Teahouse.lnk"
  !insertmacro removeLegacyShortcut "$DESKTOP\Pantry.lnk"
  !insertmacro renamePinnedTaskbarShortcut "Teahouse.lnk" "茶话间.lnk"
  !insertmacro renamePinnedTaskbarShortcut "Pantry.lnk" "茶话间.lnk"
  System::Call 'Shell32::SHChangeNotify(i 0x8000000, i 0, i 0, i 0)'
!macroend

!macro windowsUpdatePackageArch outVar
  !ifdef APP_ARM64
    StrCpy ${outVar} "arm64"
  !else ifdef APP_64
    StrCpy ${outVar} "x64"
  !else
    StrCpy ${outVar} "ia32"
  !endif
!macroend

!macro windowsUpdatePackagePath outVar
  !insertmacro windowsUpdatePackageArch $R8
  StrCpy ${outVar} "$APPDATA\茶话间\data\updates\Teahouse-${VERSION}-win-$R8-setup.exe"
!macroend

; 安装失败不阻断：留下安装器只影响本机能否成为更新源。
!macro keepWindowsUpdatePackage
  CreateDirectory "$APPDATA\茶话间"
  CreateDirectory "$APPDATA\茶话间\data"
  CreateDirectory "$APPDATA\茶话间\data\updates"
  !insertmacro windowsUpdatePackagePath $R9
  GetFullPathName $R7 "$EXEPATH"
  GetFullPathName $R6 "$R9"
  ${if} $R7 != $R6
    System::Call 'kernel32::CopyFileW(w "$EXEPATH", w "$R9", i 0) i .r0'
  ${endIf}
!macroend

!macro removeKeptWindowsUpdatePackage
  !insertmacro windowsUpdatePackagePath $R9
  ${if} ${FileExists} "$R9"
    Delete "$R9"
  ${endIf}
!macroend

!macro customInstall
  !insertmacro cleanupLegacyWindowsDisplayNames
  !insertmacro keepWindowsUpdatePackage
!macroend

!macro customUnInstall
  !insertmacro cleanupLegacyWindowsDisplayNames
  !insertmacro removeKeptWindowsUpdatePackage
!macroend
