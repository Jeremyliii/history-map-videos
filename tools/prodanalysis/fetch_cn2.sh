#!/bin/bash
cd "$(dirname "$0")"
./fetch_full.sh cn_xiaoyuehan https://www.youtube.com/watch?v=y9Z2_zemALI &
./fetch_full.sh cn_lishidiaoyanshi https://www.youtube.com/watch?v=klmr9Utu-iw &
./fetch_full.sh cn_diqiuzhishiju https://www.youtube.com/watch?v=XiXOWByWyek &
wait
sed 's/ -N 4//' fetch_full.sh > fetch_full1.sh; chmod +x fetch_full1.sh
./fetch_full1.sh cn_mengdanren https://www.bilibili.com/video/BV1C841127dB
echo CN2DONE
