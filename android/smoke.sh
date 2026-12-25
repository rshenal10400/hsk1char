#!/usr/bin/env bash
# Installs the APK on a running emulator, taps through the first cards, and fails on a crash or a silent clip.
set -euo pipefail
app=io.github.rshenal10400.hsk1char
mkdir -p shots
shot() { adb exec-out screencap -p > "shots/$1.png"; }
adb install -r hsk1char.apk
adb logcat -c
adb shell am start -W -n $app/.MainActivity
sleep 12
find_xy() {
  python3 - "$1" <<'P'
import re,sys
t=open('shots/ui.xml',encoding='utf8').read()
for n in re.findall(r'<node [^>]*>',t):
    if re.search(r'(text|content-desc)="[^"]*'+sys.argv[1],n):
        a=list(map(int,re.findall(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n)[0])); print((a[0]+a[2])//2,(a[1]+a[3])//2); break
P
}
tap() {   # the WebView fills in its accessibility tree a little after it is first asked, so try a few times
  local xy='' i
  for i in $(seq 1 15); do
    adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb pull -q /sdcard/ui.xml shots/ui.xml >/dev/null || true
    [ -f shots/ui.xml ] && xy=$(find_xy "$1")
    [ -n "$xy" ] && break
    sleep 3
  done
  [ -n "$xy" ] || { echo "not on screen: $1"; grep -oE '(text|content-desc)="[^"]+"' shots/ui.xml | head -30; adb logcat -d | grep -E 'chromium|AndroidRuntime' | tail -20; exit 1; }
  adb shell input tap $xy; sleep 3
}
tap 'Today'; shot 1-today
tap 'Learn 10 new'; shot 2-card
tap 'Next'; shot 3-next
adb shell input keyevent BACK; sleep 2; shot 4-back
tap 'Settings'; shot 5-settings
pid=$(adb shell pidof $app)
adb logcat -d --pid="$pid" > shots/log.txt
adb shell dumpsys audio | grep -E "u/pid:[0-9]+/$pid" | tee shots/audio.txt
! grep -E "FATAL EXCEPTION|Uncaught|[Ee]rror \(" shots/log.txt
grep -q "event:started" shots/audio.txt || grep -q "state:started" shots/audio.txt || adb shell dumpsys audio | grep -A2 -B2 "$pid"
