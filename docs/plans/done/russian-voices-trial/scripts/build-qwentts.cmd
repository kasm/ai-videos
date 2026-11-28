@echo off
rem A trial, not part of the tool: qwentts.cpp built for the CPU with this machine's Visual Studio 2019 Build Tools
rem (its compiler, CMake and Ninja). No CUDA toolkit and no Vulkan SDK are installed here, so no GPU build.
call "C:\Program Files (x86)\Microsoft Visual Studio\2019\BuildTools\VC\Auxiliary\Build\vcvars64.bat"
cd /d "%~dp0..\src\qwentts.cpp"
if not exist build-cpu mkdir build-cpu
cd build-cpu
cmake .. -G Ninja -DCMAKE_BUILD_TYPE=Release
if errorlevel 1 exit /b 1
cmake --build . -j %NUMBER_OF_PROCESSORS%
