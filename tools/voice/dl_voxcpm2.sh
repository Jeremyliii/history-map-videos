#!/bin/bash
cd ~/tools/voxcpm-models/VoxCPM2
for f in tokenization_voxcpm2.py audiovae.pth model.safetensors; do
  for i in $(seq 1 60); do
    curl -sSL --retry 5 -C - -o $f https://huggingface.co/openbmb/VoxCPM2/resolve/main/$f && break
    sleep 5
  done
done
ls -la
