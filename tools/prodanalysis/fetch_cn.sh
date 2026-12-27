#!/bin/bash
cd "$(dirname "$0")"
./fetch_full.sh cn_xiaoyuehan https://www.bilibili.com/video/BV1Uy4y1S7Eq &
./fetch_full.sh cn_lishidiaoyanshi https://www.bilibili.com/video/BV1zK4y1b7Yg &
./fetch_full.sh cn_diqiuzhishiju https://www.bilibili.com/video/BV1Lm421L7Tk &
./fetch_full.sh cn_mengdanren https://www.bilibili.com/video/BV1C841127dB &
./fetch_full.sh en_epichistory https://www.youtube.com/watch?v=oRmDd6Pzcf0 &
wait; echo CNDONE
