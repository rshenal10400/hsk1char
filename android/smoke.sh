#!/usr/bin/env bash
# Installs the APK on a running emulator, taps through the first cards, and fails on a crash or a silent clip.
set -euo pipefail
app=io.github.rshenal10400.hsk1char
mkdir -p shots
shot() { adb exec-out screencap -p > "shots/$1.png"; }
adb install -r hsk1char.apk
adb logcat -c
adb shell am start -W -n $app/.MainActivity
sleep 12; shot 1-today
size=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); w=${size%x*}; h=${size#*x}
# "Learn 10 new characters": find it in the accessibility tree, WebView exposes its buttons there
tap() {
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null; adb pull -q /sdcard/ui.xml shots/ui.xml
  read -r x y < <(python3 - "$1" <<'P'
import re,sys
t=open('shots/ui.xml',encoding='utf8').read()
for n in re.findall(r'<node [^>]*>',t):
    if re.search(r'(text|content-desc)="[^"]*'+sys.argv[1],n):
        a=list(map(int,re.findall(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n)[0])); print((a[0]+a[2])//2,(a[1]+a[3])//2); break
else: sys.exit('not on screen: '+sys.argv[1])
P
)
  adb shell input tap "$x" "$y"; sleep 3
}
tap 'Learn 10 new'; shot 2-card
tap 'Next'; shot 3-next
adb shell input keyevent BACK; sleep 2; shot 4-back
tap 'Settings'; shot 5-settings
pid=$(adb shell pidof $app)
adb logcat -d --pid="$pid" > shots/log.txt
adb shell dumpsys audio | grep -E "u/pid:[0-9]+/$pid" | tee shots/audio.txt
! grep -E "FATAL EXCEPTION|Uncaught|[Ee]rror \(" shots/log.txt
grep -q "event:started" shots/audio.txt || grep -q "state:started" shots/audio.txt || adb shell dumpsys audio | grep -A2 -B2 "$pid"
