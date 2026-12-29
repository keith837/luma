Unicode true
!ifndef PROJECT_DIR
!define PROJECT_DIR ".."
!endif
!include "MUI2.nsh"

!define APP_NAME "Luma"
!define APP_VERSION "1.0.1"
!define APP_PUBLISHER "Luma"
!define APP_EXE "Luma.exe"

Name "${APP_NAME}"
OutFile "${PROJECT_DIR}/dist-win/Luma-${APP_VERSION}-win32-x64-setup.exe"
InstallDir "$LOCALAPPDATA\Programs\Luma"
InstallDirRegKey HKCU "Software\Luma" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma

!define MUI_ICON "${PROJECT_DIR}/assets/icon.ico"
!define MUI_UNICON "${PROJECT_DIR}/assets/icon.ico"
!define MUI_ABORTWARNING

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "SimpChinese"
!insertmacro MUI_LANGUAGE "English"

Section "Luma" SecMain
  SetOutPath "$INSTDIR"
  File /r "${PROJECT_DIR}/dist-win/Luma-win32-x64/*.*"
  CreateShortCut "$DESKTOP\Luma.lnk" "$INSTDIR\${APP_EXE}"
  CreateDirectory "$SMPROGRAMS\Luma"
  CreateShortCut "$SMPROGRAMS\Luma\Luma.lnk" "$INSTDIR\${APP_EXE}"
  CreateShortCut "$SMPROGRAMS\Luma\卸载 Luma.lnk" "$INSTDIR\uninstall.exe"
  WriteUninstaller "$INSTDIR\uninstall.exe"
  WriteRegStr HKCU "Software\Luma" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Luma" "DisplayName" "${APP_NAME}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Luma" "DisplayVersion" "${APP_VERSION}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Luma" "Publisher" "${APP_PUBLISHER}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Luma" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Luma" "DisplayIcon" "$INSTDIR\${APP_EXE}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Luma" "UninstallString" '"$INSTDIR\uninstall.exe"'
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Luma" "NoModify" 1
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Luma" "NoRepair" 1
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\Luma.lnk"
  RMDir /r "$SMPROGRAMS\Luma"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Luma"
  DeleteRegKey HKCU "Software\Luma"
SectionEnd
