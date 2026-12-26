mkdir -p out; P=io.github.angeloberardi.biginjapan; cap(){ adb exec-out screencap -p > out/$1.png; }; L=out/log.txt
curl -sSL -o vera.apk https://github.com/AngeloBerardi/big-in-japan/releases/download/android/big-in-japan.apk
adb shell settings put global hide_error_dialogs 1; adb logcat -G 8M; adb install -r vera.apk
for g in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION POST_NOTIFICATIONS; do adb shell pm grant $P android.permission.$g; done
adb push scatto.png /sdcard/Pictures/scatto.png; adb push foto.jpg /sdcard/Pictures/foto.jpg; for f in scatto.png foto.jpg; do adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Pictures/$f >/dev/null; done
adb logcat -c; adb shell am start -W -n $P/.MainActivity; sleep 45; adb shell input tap 215 760; sleep 4
python3 tocca.py Spese >> $L; sleep 4; cap 1spese
manda(){ ID=$(adb shell content query --uri content://media/external/images/media --projection _id:_display_name | grep $1 | sed -E 's/.*_id=([0-9]+).*/\1/' | head -1); U=content://media/external/images/media/$ID; adb shell "am start -n $P/.MainActivity -a android.intent.action.SEND -d $U -t $2 --eu android.intent.extra.STREAM $U --grant-read-uri-permission" >> $L 2>&1; sleep 4; }
manda scatto.png image/png; cap 2cose
python3 - >> $L <<'PY'
import subprocess,re
subprocess.run(['adb','shell','uiautomator','dump','/sdcard/u.xml'],capture_output=True);x=subprocess.run(['adb','shell','cat','/sdcard/u.xml'],capture_output=True,text=True).stdout
m=re.search(r'text="[^"]*Una spesa[^"]*"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',x);print('una spesa',bool(m))
if m: subprocess.run(['adb','shell','input','tap',str((int(m[1])+int(m[3]))//2),str((int(m[2])+int(m[4]))//2)])
PY
sleep 3; cap 3leggo; sleep 30; cap 4letto
adb shell cmd connectivity airplane-mode enable; sleep 4; adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity; sleep 12
manda foto.jpg image/jpeg
python3 - >> $L <<'PY'
import subprocess,re
subprocess.run(['adb','shell','uiautomator','dump','/sdcard/u.xml'],capture_output=True);x=subprocess.run(['adb','shell','cat','/sdcard/u.xml'],capture_output=True,text=True).stdout
m=re.search(r'text="[^"]*Una spesa[^"]*"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',x);print('una spesa',bool(m))
if m: subprocess.run(['adb','shell','input','tap',str((int(m[1])+int(m[3]))//2),str((int(m[2])+int(m[4]))//2)])
PY
sleep 35; cap 5senzarete
adb logcat -d | grep -E "CONSOLE|FATAL" | grep -viE "wikipedia|could not be loaded|Expected value|sw.js \(" | cut -c1-240 | tail -20 >> $L; cat $L; exit 0
