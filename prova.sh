mkdir -p out; P=io.github.angeloberardi.biginjapan; Q=io.github.angeloberardi.prova
cap(){ adb exec-out screencap -p > out/$1.png; }
perm(){ for g in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION POST_NOTIFICATIONS; do adb shell pm grant $1 android.permission.$g || true; done; }
adb logcat -G 8M; adb install -r vera.apk; perm $P
adb logcat -c
adb shell am start -W -n $P/.MainActivity; sleep 40; adb shell input tap 215 760; sleep 4; cap 1avvio
adb shell am start -a android.intent.action.VIEW -d 'biginjapan://gruppo/AAAABBBBCCCC'; sleep 5; cap 2codice
echo "== offline" >> out/rete.txt; adb shell cmd connectivity airplane-mode enable; sleep 5; adb shell ping -c1 -W2 8.8.8.8 >> out/rete.txt 2>&1
adb shell am force-stop $P; sleep 2; adb shell am start -W -n $P/.MainActivity >> out/rete.txt 2>&1; sleep 12; cap 3senzarete
adb shell dumpsys activity activities | grep -E "topResumedActivity|ResumedActivity" >> out/rete.txt
adb shell input tap 970 2210; sleep 3; cap 3bdocumenti
adb logcat -d | grep -iE "biginjapan|chromium|FATAL|AndroidRuntime" | cut -c1-260 | tail -120 > out/log1.txt
adb shell cmd connectivity airplane-mode disable; sleep 12
adb install -r prova.apk; perm $Q; adb logcat -c
adb shell am start -W -n $Q/$P.MainActivity; sleep 6
adb shell screencap -p /sdcard/Pictures/scatto.png; adb shell content call --uri content://media --method scan_volume --arg external_primary >/dev/null 2>&1; adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Pictures/scatto.png >/dev/null; sleep 4
adb shell content query --uri content://media/external/images/media --projection _id:_display_name > out/media.txt
ID=$(grep scatto out/media.txt | sed -E 's/.*_id=([0-9]+).*/\1/' | head -1); U=content://media/external/images/media/$ID; echo "$U" >> out/media.txt
adb shell "am start -n $Q/$P.MainActivity -a android.intent.action.SEND -d $U -t image/png --eu android.intent.extra.STREAM $U --grant-read-uri-permission" >> out/media.txt 2>&1; sleep 4; cap 5condiviso
adb shell input tap 300 330; sleep 5; adb shell input tap 490 2090; sleep 6; cap 6media
adb shell input tap 280 900; sleep 4; cap 6bscelto
adb shell uiautomator dump /sdcard/u.xml >/dev/null; adb shell cat /sdcard/u.xml | grep -oE 'text="[^"]{2,40}"[^>]*bounds="[^"]*"' | sed -E 's/ .*bounds/ bounds/' | head -40 > out/ui.txt
adb shell input keyevent BACK; sleep 1
adb shell "am start -n $Q/$P.MainActivity -a android.intent.action.VIEW -d 'https://angeloberardi.github.io/big-in-japan/'" >/dev/null; sleep 1
adb logcat -d | grep -E "PROVA|FATAL|AndroidRuntime: (java|FATAL|Caused|\s+at)|SecurityException" | cut -c1-300 > out/log.txt; cat out/log.txt
exit 0
