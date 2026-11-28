@echo off
rem A trial, not part of the tool: ESpeech-TTS-1 RL-V2 exported once to ONNX, in Python, for the user to run.
rem It runs DakeQQ/F5-TTS-ONNX's own export script (src\F5-TTS-ONNX, Apache-2.0) in ESpeech's Python environment,
rem twice: for 48 sampling steps (what the Python columns of the page used) and for 32 (F5-TTS's own number).
rem The number of steps is fixed in the exported file. Each export writes three graphs, about 1.4 GB in all, into
rem onnx\espeech\nfe48 and onnx\espeech\nfe32; what it says goes to logs\export-espeech-48.log and -32.log.
rem It reads onnx\espeech\espeech_ema.safetensors and vocab.txt (scripts\espeech_onnx_prep.py made them) and Vocos
rem from this trial's Hugging Face cache. It says nothing itself: scripts\espeech-node.ts does, from Node.
rem   cd d:\m\web\ai-videos\out\russian-voices
rem   .\scripts\espeech-export.cmd
setlocal
set "ROOT=%~dp0.."
set "HF_HOME=%ROOT%\hf"
set "PYTHONUTF8=1"
set "O=%ROOT%\onnx\espeech"
set "VOCOS=%ROOT%\hf\hub\models--charactr--vocos-mel-24khz\snapshots\0feb3fdd929bcd6649e0e7c5a688cf7dd012ef21"
set "CONFIG=%ROOT%\py-espeech\Lib\site-packages\f5_tts\configs\F5TTS_v1_Base.yaml"
cd /d "%ROOT%\src\F5-TTS-ONNX\Export_ONNX\F5_TTS"
for %%N in (48 32) do call :export %%N || exit /b 1
echo Both exports are there.
exit /b 0

:export
if exist "%O%\nfe%1\F5_Transformer.onnx" (
  echo %1 steps: exported already.
  exit /b 0
)
if not exist "%O%\nfe%1" mkdir "%O%\nfe%1"
echo Exporting for %1 steps (some minutes)...
"%ROOT%\py-espeech\Scripts\python.exe" Export_F5.py --model_series v1 --f5safetensor_path "%O%\espeech_ema.safetensors" --vocab_path "%O%\vocab.txt" --omegacfg_path "%CONFIG%" --vocosmodel_dir "%VOCOS%" --preprocessmodel_path "%O%\nfe%1\F5_Preprocess.onnx" --transformermodel_path "%O%\nfe%1\F5_Transformer.onnx" --decodermodel_path "%O%\nfe%1\F5_Decode.onnx" --metadatamodel_path "%O%\nfe%1\F5_Metadata.onnx" --nfe_step %1 --skip_inference > "%ROOT%\logs\export-espeech-%1.log" 2>&1
if errorlevel 1 (
  echo The export for %1 steps failed. The end of logs\export-espeech-%1.log:
  powershell -NoProfile -Command "Get-Content '%ROOT%\logs\export-espeech-%1.log' -Tail 25"
  exit /b 1
)
echo %1 steps: done.
exit /b 0
