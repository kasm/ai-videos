#!/usr/bin/env bash
# A trial, not part of the tool: the two models as their authors publish them, each at a pinned revision.
#   bash fetch-models.sh        (run again, it goes on where it stopped)
set -u
here="$(cd "$(dirname "$0")/.." && pwd)"
get() { # repo revision file folder
  mkdir -p "$(dirname "$4/$3")"
  curl -sSL --fail --retry 5 --retry-delay 5 -C - -o "$4/$3" "https://huggingface.co/$1/resolve/$2/$3" || echo "FAILED $1 $3"
  echo "$(date +%T) $1 $3 $(stat -c %s "$4/$3" 2>/dev/null)"
}
E=ESpeech/ESpeech-TTS-1_RL-V2; ER=f582b6e5897fe8a5835059405a8439d13bdf7684
Q=siriusfreak/qwen3-tts-12hz-1.7b-ru-stress-cf; QR=c16b3af3db3095120efc1ebb73f6522442bcb3b1
get $E $ER vocab.txt "$here/models/espeech"
for f in config.json generation_config.json merges.txt preprocessor_config.json tokenizer_config.json vocab.json \
  speech_tokenizer/config.json speech_tokenizer/configuration.json speech_tokenizer/preprocessor_config.json \
  scripts/README.md scripts/control_big.py scripts/merge_lora.py scripts/listen2.py scripts/probe.py scripts/sentences_big.py \
  meter/README.md meter/meter2.py lora/adapter.json eval/control_meter2.txt eval/natural_text_meter2.txt; do
  get $Q $QR $f "$here/models/qwen-ru"
done
get $E $ER espeech_tts_rlv2.pt "$here/models/espeech" &
get $Q $QR speech_tokenizer/model.safetensors "$here/models/qwen-ru"
get $Q $QR model.safetensors "$here/models/qwen-ru"
wait
echo "$(date +%T) done"
