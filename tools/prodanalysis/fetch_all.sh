#!/bin/bash
cd "$(dirname "$0")"
F=./fetch.sh
$F en_kingsgenerals https://www.youtube.com/watch?v=IONLRDKLsvA &
$F en_johnnyharris https://www.youtube.com/watch?v=LjieOlWXwTw &
$F en_epichistory https://www.youtube.com/watch?v=8TnOyaEBGqA &
$F en_historiacivilis https://www.youtube.com/watch?v=9XBxMk_plhA &
$F en_olliebye https://www.youtube.com/watch?v=oys6EQtpCJk &
$F en_reallifelore https://www.youtube.com/watch?v=H1aDZe-RoMA &
wait
$F cn_xiaoyuehan https://www.bilibili.com/video/BV1Uy4y1S7Eq &
$F cn_lishidiaoyanshi https://www.bilibili.com/video/BV1zK4y1b7Yg &
$F cn_diqiuzhishiju https://www.bilibili.com/video/BV1Lm421L7Tk &
$F cn_mengdanren https://www.bilibili.com/video/BV1C841127dB &
$F cn_xingqiulishi https://www.youtube.com/watch?v=UKiWMzQsURE &
wait
echo ALLDONE
