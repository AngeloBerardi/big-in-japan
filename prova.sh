mkdir -p out; P=io.github.angeloberardi.biginjapan; Q=io.github.angeloberardi.prova
cap(){ adb exec-out screencap -p > out/$1.png; }
adb install -r vera.apk; adb install -r prova.apk
for p in $P $Q; do for g in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION POST_NOTIFICATIONS; do adb shell pm grant $p android.permission.$g || true; done; done
adb logcat -c
adb shell am start -W -n $P/.MainActivity; sleep 30; cap 1avvio
adb shell am start -a android.intent.action.VIEW -d 'biginjapan://gruppo/AAAABBBBCCCC'; sleep 14; cap 2codice
adb shell svc wifi disable; adb shell svc data disable; sleep 3; adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity; sleep 14; cap 3senzarete
adb shell svc wifi enable; adb shell svc data enable; sleep 10
adb shell am start -W -n $Q/$P.MainActivity; sleep 6; cap 4ponti
adb shell "am start -n $Q/$P.MainActivity -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'Ristorante https://maps.app.goo.gl/x'"; sleep 3
adb shell screencap -p /sdcard/Pictures/scatto.png; adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Pictures/scatto.png; sleep 2
ID=$(adb shell content query --uri content://media/external/images/media --projection _id | tail -1 | sed 's/.*_id=//' | tr -d '\r')
adb shell "am start -n $Q/$P.MainActivity -a android.intent.action.SEND -t image/png --eu android.intent.extra.STREAM content://media/external/images/media/$ID --grant-read-uri-permission"; sleep 4; cap 5condiviso
adb shell input tap 300 330; sleep 6; cap 6scelta
adb shell input keyevent BACK; sleep 2
adb shell "am start -n $Q/$P.MainActivity" ; sleep 2
adb logcat -d | grep -E "PROVA|FATAL|AndroidRuntime|biginjapan.*Exception" | cut -c1-300 > out/log.txt; cat out/log.txt
adb shell am force-stop $P; adb shell dumpsys package $P | grep -E "versionCode|REQUEST_INSTALL|WITHOUT_USER" > out/pacchetto.txt
exit 0
