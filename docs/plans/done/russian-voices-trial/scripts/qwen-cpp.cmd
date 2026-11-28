@echo off
rem A trial, not part of the tool: the no-Python half for the Qwen fine-tune, in one command, for the user to run.
rem   1. builds qwentts.cpp for the CPU (build-qwentts.cmd: this machine's Visual Studio 2019 Build Tools);
rem      what the build says goes to logs\build-qwentts.log
rem   2. says m4-ru's lines with its qwen-tts (qwen-cpp.ts): every word marked, in the Supertonic-made voice,
rem      then five of them again, to see whether the bytes are the same; its summary is qwen-cpp.summary.txt
rem Everything it writes is under out\russian-voices.
rem   cd d:\m\web\ai-videos\out\russian-voices
rem   .\scripts\qwen-cpp.cmd
setlocal
echo Building qwentts.cpp (a few minutes)...
call "%~dp0build-qwentts.cmd" > "%~dp0..\logs\build-qwentts.log" 2>&1
if errorlevel 1 (
  echo The build failed. The end of logs\build-qwentts.log:
  powershell -NoProfile -Command "Get-Content '%~dp0..\logs\build-qwentts.log' -Tail 30"
  exit /b 1
)
echo Built.
cd /d "%~dp0.."
node scripts\qwen-cpp.ts %*
