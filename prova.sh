mkdir -p out; P=io.github.angeloberardi.biginjapan; cap(){ adb exec-out screencap -p > out/$1.png; }; L=out/log.txt
adb shell settings put global hide_error_dialogs 1; adb logcat -G 8M; adb install -r v7.apk
for g in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION POST_NOTIFICATIONS; do adb shell pm grant $P android.permission.$g; done
adb shell appops set $P REQUEST_INSTALL_PACKAGES allow
ver(){ adb shell dumpsys package $P | grep -m1 versionCode >> $L; }
ver; adb logcat -c; adb shell am start -W -n $P/.MainActivity; sleep 40; adb shell input tap 215 760; sleep 4
python3 tocca.py Wait >> $L; sleep 2; python3 tocca.py Angelo >> $L; sleep 3
python3 tocca.py Giorni >> $L; sleep 5; cap 1home
python3 tocca.py Aggiorna >> $L; sleep 25; cap 2conferma
python3 tocca.py Update Install Aggiorna >> $L; sleep 25; cap 3dopo; ver
adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity; sleep 25; cap 4riaperta
adb shell dumpsys jobscheduler | grep -A3 "biginjapan/.Controllo" | head -8 >> $L
adb logcat -d | grep -iE "FATAL|biginjapan.*(Exception|denied)|System.err" | cut -c1-220 | tail -15 >> $L; cat $L; exit 0
