; AgentMeter-specific uninstall behavior layered onto Tauri's generated NSIS flow.
; Default and silent uninstall preserve app data. Only the explicit /PURGE flag
; or Tauri's interactive delete-data checkbox enables data deletion.
!define OLD_AGENTMETER_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\AgentMeter P0"
Var OldAgentMeterDir

!macro NSIS_HOOK_PREINSTALL
  ReadRegStr $0 HKCU "${OLD_AGENTMETER_KEY}" "InstallLocation"
  ${If} $0 != ""
    StrCpy $OldAgentMeterDir $0
    StrCpy $1 $0 1
    ${If} $1 == '"'
      StrCpy $OldAgentMeterDir $0 -1 1
    ${EndIf}
    ${If} ${FileExists} "$OldAgentMeterDir\${MAINBINARYNAME}.exe"
    ${AndIf} $INSTDIR == "$LOCALAPPDATA\${PRODUCTNAME}"
      StrCpy $INSTDIR $OldAgentMeterDir
      SetOutPath "$INSTDIR"
    ${EndIf}
  ${EndIf}
!macroend

!macro RenameAgentMeterShortcut DIRECTORY
  !insertmacro IsShortcutTarget "${DIRECTORY}\AgentMeter P0.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
  Pop $0
  ${If} $0 = 1
    ${If} ${FileExists} "${DIRECTORY}\${PRODUCTNAME}.lnk"
      Delete "${DIRECTORY}\AgentMeter P0.lnk"
    ${Else}
      Rename "${DIRECTORY}\AgentMeter P0.lnk" "${DIRECTORY}\${PRODUCTNAME}.lnk"
    ${EndIf}
  ${EndIf}
!macroend

!macro NSIS_HOOK_POSTINSTALL
  ${If} $OldAgentMeterDir == $INSTDIR
    !insertmacro RenameAgentMeterShortcut "$SMPROGRAMS"
    !insertmacro RenameAgentMeterShortcut "$DESKTOP"
    DeleteRegKey HKCU "${OLD_AGENTMETER_KEY}"
  ${EndIf}
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  ${GetOptions} $CMDLINE "/PURGE" $R9
  ${IfNot} ${Errors}
    StrCpy $DeleteAppDataCheckboxState 1
  ${EndIf}

  ; Remove the pre-0.1.0 startup name, but preserve it during an in-place update.
  ${If} $UpdateMode <> 1
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "AgentMeterP0"
  ${EndIf}
!macroend
