#!/bin/bash
# voxcpm_say.sh TEXT OUT.wav [SEED]  -- client for voxcpm_server.py
python3 -c 'import json,sys,urllib.request; urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:8771", json.dumps({"text": sys.argv[1], "out": sys.argv[2], "seed": int(sys.argv[3])}).encode()), timeout=900).read()' "$1" "$(realpath -m "$2")" "${3:-3}"
