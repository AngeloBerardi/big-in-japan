mkdir -p out; O=out/esito-$API.txt; BT=$(ls -d $ANDROID_HOME/build-tools/* | sort -V | tail -1)
keytool -genkeypair -keystore k.jks -alias a -keyalg RSA -keysize 2048 -validity 999 -storepass 123456 -keypass 123456 -dname CN=vecchia 2>/dev/null
cp v8.apk vecchia.apk; $BT/apksigner sign --ks k.jks --ks-pass pass:123456 vecchia.apk
echo "Android $(adb shell getprop ro.build.version.release)" > $O
echo "vecchia: $(adb install vecchia.apk 2>&1 | tail -1)" >> $O
echo "v8 sopra la vecchia: $(adb install -r v8.apk 2>&1 | grep -o 'INSTALL_[A-Z_]*\|Success' | head -1)" >> $O
echo "v9 accanto alla vecchia: $(adb install v9.apk 2>&1 | tail -1)" >> $O
P=io.github.angeloberardi.biginjapan.gruppo
adb logcat -c; adb shell am start -W -n $P/io.github.angeloberardi.biginjapan.MainActivity >> $O 2>&1; sleep 25
adb exec-out screencap -p > out/v9-$API.png
echo "in primo piano: $(adb shell dumpsys activity activities | grep -m1 -i 'ResumedActivity')" >> $O
echo "errori: $(adb logcat -d -s AndroidRuntime:E | grep -c FATAL)" >> $O
adb shell pm list packages | grep biginjapan >> $O; cat $O
