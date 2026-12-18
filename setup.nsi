Unicode true
!include MUI2.nsh
!include x64.nsh
Name "Джарвис"
OutFile "../public/Jarvis-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\JarvisVoice"
RequestExecutionLevel user
SetCompressor zlib
!define MUI_ICON "/tmp/jar/app.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Jarvis.exe"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Russian"
Function .onInit
 ${IfNot} ${RunningX64}
  MessageBox MB_OK "Требуется Windows x64"
  Abort
 ${EndIf}
FunctionEnd
Section
 SetOutPath "$INSTDIR"
 File /r "/tmp/jar/release/*"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateShortcut "$SMPROGRAMS\Джарвис.lnk" "$INSTDIR\Jarvis.exe"
 !define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\JarvisVoice"
 WriteRegStr HKCU "${KEY}" "DisplayName" "Джарвис"
 WriteRegStr HKCU "${KEY}" "DisplayVersion" "1.0.0"
 WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\Jarvis.exe"
 WriteRegStr HKCU "${KEY}" "UninstallString" '$\"$INSTDIR\Uninstall.exe$\"'
SectionEnd
Section Uninstall
 IfFileExists "$INSTDIR\Jarvis.exe" 0 done
 ClearErrors
 Delete "$INSTDIR\Jarvis.exe"
 IfErrors 0 done
 MessageBox MB_OK "Сначала выберите «Выход» в меню Джарвиса в трее."
 Abort
 done:
 Delete "$SMPROGRAMS\Джарвис.lnk"
 DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "JarvisVoice"
 DeleteRegKey HKCU "Software\JarvisVoice"
 DeleteRegKey HKCU "${KEY}"
 Delete "$INSTDIR\yes.wav"
 Delete "$INSTDIR\NAudio.dll"
 Delete "$INSTDIR\libvosk.dll"
 Delete "$INSTDIR\libstdc++-6.dll"
 Delete "$INSTDIR\libwinpthread-1.dll"
 Delete "$INSTDIR\libgcc_s_seh-1.dll"
 RMDir /r "$INSTDIR\vosk-model-small-ru-0.22"
 RMDir /r "$INSTDIR\licenses"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
SectionEnd
