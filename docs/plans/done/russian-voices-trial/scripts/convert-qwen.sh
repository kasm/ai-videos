#!/usr/bin/env bash
# A trial, not part of the tool, and NOT RUN YET (2026-11-28): the Qwen3-TTS stress fine-tune as GGUF files for
# qwentts.cpp. Nobody publishes it so. qwentts.cpp's convert.py (Python: numpy, safetensors, gguf) reads
# checkpoints/Qwen3-TTS-12Hz-1.7B-Base and checkpoints/Qwen3-TTS-Tokenizer-12Hz and writes 32-bit GGUFs (the talker
# 7.7 GB); its `quantize` tool, built with the rest (scripts/build-qwentts.cmd), makes the smaller ones.
#   1. py-qwen/Scripts/python -m pip install gguf
#   2. bash scripts/convert-qwen.sh
#      -> src/qwentts.cpp/models/qwen-talker-1.7b-base-{F32,BF16,Q8_0}.gguf, qwen-tokenizer-12hz-{F32,Q8_0}.gguf
set -eu
here="$(cd "$(dirname "$0")/.." && pwd)"
cd "$here/src/qwentts.cpp"
mkdir -p checkpoints/Qwen3-TTS-12Hz-1.7B-Base checkpoints/Qwen3-TTS-Tokenizer-12Hz
# The fine-tune is laid out as the base model is: its files are copied as links, which take no room.
for f in config.json generation_config.json merges.txt preprocessor_config.json tokenizer_config.json vocab.json model.safetensors; do
  ln -f "$here/models/qwen-ru/$f" "checkpoints/Qwen3-TTS-12Hz-1.7B-Base/$f"
done
for f in config.json configuration.json preprocessor_config.json model.safetensors; do
  ln -f "$here/models/qwen-ru/speech_tokenizer/$f" "checkpoints/Qwen3-TTS-Tokenizer-12Hz/$f"
done
"$here/py-qwen/Scripts/python" convert.py
for src in models/qwen-talker-1.7b-base-F32.gguf models/qwen-tokenizer-12hz-F32.gguf; do
  for type in BF16 Q8_0; do
    out="${src/-F32.gguf/-$type.gguf}"
    [ -f "$out" ] || ./build-cpu/quantize.exe "$src" "$out" "$type"
  done
done
ls -la models
