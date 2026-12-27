#!/bin/bash
cd "$(dirname "$0")"
P=~/apps/history-maps/research/prod
for n in own_ep01v6 en_oversimplified en_kurzgesagt en_johnnyharris en_kingsgenerals en_epichistory en_historiacivilis en_olliebye en_reallifelore cn_xiaoyuehan cn_lishidiaoyanshi cn_diqiuzhishiju cn_xingqiulishi doc_hexi doc_ottoman_trailer; do
  case $n in cn_*|own_*|doc_hexi) L=zh;; doc_ottoman*) L=en;; *) L=en;; esac
  echo "== $n"; .venv/bin/python -I analyze.py $P/$n --lang $L 2>&1 | tail -1
  .venv/bin/python -I specsheet.py $P/$n 60 60 2>&1 | tail -1
done
echo RUNALL_DONE
