#!/bin/bash
cd "$(dirname "$0")"
./fetch_full.sh en_olliebye https://www.youtube.com/watch?v=oys6EQtpCJk &
./fetch_full.sh en_historiacivilis https://www.youtube.com/watch?v=9XBxMk_plhA &
./fetch_full.sh en_kingsgenerals https://www.youtube.com/watch?v=IONLRDKLsvA &
./fetch_full.sh en_epichistory https://www.youtube.com/watch?v=8TnOyaEBGqA &
wait; echo RETRYDONE
