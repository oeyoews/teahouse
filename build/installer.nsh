; 升级时清掉旧英文快捷方式，并把已固定的任务栏项改回「茶话间」。
; productName 仍为 Teahouse，避免安装路径出现中文（决议 #60）。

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

!macro customInstall
  !insertmacro cleanupLegacyWindowsDisplayNames
!macroend

!macro customUnInstall
  !insertmacro cleanupLegacyWindowsDisplayNames
!macroend
