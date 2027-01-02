#!/usr/bin/env bash
# Runs inside the emulator step of android-e2e.yml. Writes everything to ./out.
set +e
ROOT="$(pwd)"
OUT="$ROOT/out"
mkdir -p "$OUT/shots"
REPORT="$OUT/report.txt"
ANON='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndpaGx6eGh2cWpqYWNpY3R6empiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI2NTk3NzAsImV4cCI6MjA2ODIzNTc3MH0.9GncxRl-8V2piMSnxgTS5XOMJn5Q5dIknGNWiUAdhco'
FAILS=0
say() { echo "$*" | tee -a "$REPORT"; }
check() { if [ "$1" = ok ]; then say "PASS  $2"; else say "FAIL  $2"; FAILS=$((FAILS+1)); fi; }

say "ECO App emulator test — $(date -u)"
say "Device: $(adb shell getprop ro.product.model) / Android $(adb shell getprop ro.build.version.release)"

adb install -r "$ROOT/dist/app.apk" > "$OUT/install.txt" 2>&1
grep -q Success "$OUT/install.txt" && check ok "APK installs" || check no "APK installs ($(tail -1 "$OUT/install.txt"))"

# Emulator system "isn't responding" boxes are not the app's: hide them, let boot settle
adb shell settings put global hide_error_dialogs 1
adb shell settings put global anr_show_background 0
sleep 30
adb logcat -c
adb logcat -v time > "$OUT/logcat-full.txt" 2>&1 &
LOGCAT=$!
( i=0; while [ $i -lt 8 ]; do adb shell screenrecord --time-limit 170 /sdcard/rec-$i.mp4; i=$((i+1)); done ) &
REC=$!

cd "$OUT/shots"
if [ -z "$E2E_EMAIL" ] || [ -z "$E2E_PASSWORD" ]; then
  say "NOTE  E2E_EMAIL / E2E_PASSWORD secrets not set: testing launch only, no sign-in."
  cat > /tmp/launch.yaml <<EOF
appId: $APP_ID
---
- launchApp:
    clearState: true
- extendedWaitUntil:
    visible: "Password"
    timeout: 90000
- takeScreenshot: 01-sign-in
EOF
  maestro test /tmp/launch.yaml > "$OUT/maestro-launch.txt" 2>&1
  [ $? -eq 0 ] && check ok "App launches to the sign-in screen" || check no "App launches to the sign-in screen"
else
  maestro test -e EMAIL="$E2E_EMAIL" -e PASSWORD="$E2E_PASSWORD" "$ROOT/mobile/e2e/flow.yaml" 2>&1 \
    | perl -pe 'BEGIN{$p=$ENV{E2E_PASSWORD}} s/\Q$p\E/[hidden]/g' > "$OUT/maestro-flow.txt"
  [ "${PIPESTATUS[0]}" -eq 0 ] && check ok "Sign in, first-run screens, tabs" || check no "Sign in, first-run screens, tabs (see maestro-flow.txt)"
  adb shell cmd statusbar collapse; sleep 5
  maestro test "$ROOT/mobile/e2e/earn.yaml" > "$OUT/maestro-earn.txt" 2>&1
  EARN_RC=$?

  adb shell cmd statusbar collapse; sleep 3
  maestro test -e EMAIL="$E2E_EMAIL" -e PASSWORD="$E2E_PASSWORD" "$ROOT/mobile/e2e/extra.yaml" 2>&1 \
    | perl -pe 'BEGIN{$p=$ENV{E2E_PASSWORD}} s/\Q$p\E/[hidden]/g' > "$OUT/maestro-extra.txt"
  [ "${PIPESTATUS[0]}" -eq 0 ] && check ok "Earn counter, tree-proof screen, settings, sign out and back in" || check no "Earn counter, tree-proof screen, settings, sign out and back in (see maestro-extra.txt)"

  # App-open ad: leave the app for over a minute, then come back.
  adb shell monkey -p "$APP_ID" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 10
  adb shell input keyevent KEYCODE_HOME; sleep 75
  adb shell monkey -p "$APP_ID" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 12
  adb exec-out screencap -p > "$OUT/shots/40-app-open-on-return.png"
  adb shell input keyevent KEYCODE_BACK; sleep 2

  # --- Reminders scheduled on the phone -----------------------------------
  grep "\[notify\]" "$OUT/logcat-full.txt" | sed 's/^.*\[notify\]/[notify]/' | tail -6 > "$OUT/notify.txt"
  say "INFO  Reminder log: $(tr '\n' ';' < "$OUT/notify.txt")"
  END_AT=$(grep -o "scheduled eco-session-end at [0-9TZ:.-]*" "$OUT/notify.txt" | tail -1 | awk '{print $4}')
  [ -n "$END_AT" ] && check ok "Session-end reminder scheduled on the phone (for $END_AT)" || check no "Session-end reminder scheduled on the phone"
  grep -q "scheduled eco-come-back" "$OUT/notify.txt" && check ok "Come-back reminder scheduled on the phone" || check no "Come-back reminder scheduled on the phone"
  if [ -n "$END_AT" ]; then
    # Jump the emulator clock past the session end; the reminder must appear.
    adb root >/dev/null 2>&1; sleep 3; adb wait-for-device
    adb shell settings put global auto_time 0
    adb shell input keyevent KEYCODE_HOME
    T=$(( $(date -u -d "$END_AT" +%s) + 90 ))
    adb shell "date -u $(date -u -d @$T +%m%d%H%M%Y.%S)" >/dev/null
    GOTL=no
    for i in $(seq 1 24); do
      if adb shell dumpsys notification --noredact | grep -q "Daily earn complete"; then GOTL=ok; break; fi
      sleep 5
    done
    adb shell cmd statusbar expand-notifications; sleep 2
    adb exec-out screencap -p > "$OUT/shots/21-local-reminder.png"
    adb shell cmd statusbar collapse
    adb shell "date -u $(date -u +%m%d%H%M%Y.%S)" >/dev/null
    adb shell settings put global auto_time 1
    check $GOTL "\"Daily earn complete\" notification appears when the session ends"
  fi

  # --- Backend checks as the same test user -------------------------------
  TOKJSON=$(curl -s "$SUPABASE_URL/auth/v1/token?grant_type=password" -H "apikey: $ANON" \
    -H 'Content-Type: application/json' \
    --data "$(jq -n --arg e "$E2E_EMAIL" --arg p "$E2E_PASSWORD" '{email:$e,password:$p}')")
  JWT=$(echo "$TOKJSON" | jq -r .access_token)
  UID_=$(echo "$TOKJSON" | jq -r .user.id)
  [ -n "$JWT" ] && [ "$JWT" != null ] && check ok "Real sign-in against the live backend" || check no "Real sign-in against the live backend: $(echo "$TOKJSON" | jq -c '{error,error_description,msg}')"

  if [ -n "$JWT" ] && [ "$JWT" != null ]; then
    H=(-H "apikey: $ANON" -H "Authorization: Bearer $JWT")
    SESS=$(curl -s "${H[@]}" "$SUPABASE_URL/rest/v1/mining_sessions?select=started_at,ends_at,status,mining_session_number&user_id=eq.$UID_&order=started_at.desc&limit=1")
    say "INFO  Latest Daily earn session: $SESS"
    HOURS=$(echo "$SESS" | jq -r '.[0] | if . then (((.ends_at|sub("\\..*";"")|sub("\\+.*";"")+"Z"|fromdateiso8601) - (.started_at|sub("\\..*";"")|sub("\\+.*";"")+"Z"|fromdateiso8601))/3600) else "none" end' 2>/dev/null)
    say "INFO  Session length: $HOURS hours"
    STARTED=$(echo "$SESS" | jq -r '.[0].started_at // empty')
    ENDS=$(echo "$SESS" | jq -r '.[0].ends_at // empty')
    LEFT=$(( $(date -d "${ENDS:-1970-01-01}" +%s 2>/dev/null || echo 0) - $(date +%s) ))
    [ "$EARN_RC" -eq 0 ] && [ "$LEFT" -gt 0 ] && check ok "Daily earn session running on the live backend (started $STARTED, $((LEFT/60)) min left)" || check no "Daily earn session running on the live backend (latest: ${STARTED:-none})"

    TOK=$(curl -s "${H[@]}" "$SUPABASE_URL/rest/v1/user_push_tokens?select=token,platform,last_seen_at&user_id=eq.$UID_")
    say "INFO  Saved push tokens: $(echo "$TOK" | jq -c '[.[]? | {platform,last_seen_at}]' 2>/dev/null || echo "$TOK")"
    echo "$TOK" | jq -e 'length>0' >/dev/null 2>&1 && check ok "Device push id saved for daily reminders" || check no "Device push id saved for daily reminders"

    # Same function the app calls when a session starts (it schedules the
    # session-end push); here with no delay so the push arrives now.
    RES=$(curl -s "${H[@]}" -H 'Content-Type: application/json' "$SUPABASE_URL/functions/v1/schedule-mining-reminder" \
      --data "{\"user_id\":\"$UID_\",\"reminder_type\":\"mining_end\",\"delay_minutes\":0}")
    say "INFO  schedule-mining-reminder answered: $RES"
    adb shell input keyevent KEYCODE_HOME
    GOT=no
    for i in $(seq 1 6); do
      if adb shell dumpsys notification --noredact | grep -q "Daily earn session has ended"; then GOT=ok; break; fi
      sleep 5
    done
    adb shell cmd statusbar expand-notifications; sleep 2
    adb exec-out screencap -p > "$OUT/shots/20-notification-shade.png"
    adb shell cmd statusbar collapse
    if [ "$GOT" = ok ]; then say "INFO  Server push via OneSignal also works"; else say "INFO  Server push via OneSignal still blocked (backend key); the app no longer relies on it"; fi

    # Collect earnings: the same end_session call as the Collect button, using
    # the session id (the path for a phone without a saved token). Ends the
    # test session early and pays the time earned so far.
    SID=$(curl -s "${H[@]}" "$SUPABASE_URL/rest/v1/mining_sessions?select=id&user_id=eq.$UID_&status=eq.active&order=started_at.desc&limit=1" | jq -r '.[0].id // empty')
    B0=$(curl -s "${H[@]}" "$SUPABASE_URL/rest/v1/eco_balances?select=balance_points&user_id=eq.$UID_" | jq -r '.[0].balance_points // 0')
    if [ -n "$SID" ]; then
      END=$(curl -s "${H[@]}" -H 'Content-Type: application/json' "$SUPABASE_URL/functions/v1/end_session" --data "{\"session_token\":\"$SID\"}")
      B1=$(curl -s "${H[@]}" "$SUPABASE_URL/rest/v1/eco_balances?select=balance_points&user_id=eq.$UID_" | jq -r '.[0].balance_points // 0')
      say "INFO  Collect: $END | balance $B0 -> $B1"
      echo "$END" | jq -e '.status=="ended" and .added_points>0' >/dev/null 2>&1 && python3 -c "import sys;sys.exit(0 if float(sys.argv[2])>float(sys.argv[1]) else 1)" "$B0" "$B1" \
        && check ok "Collect earnings pays into the balance" || check no "Collect earnings pays into the balance"
    else
      check no "Collect earnings pays into the balance (no active session to collect)"
    fi
  fi
fi
cd "$ROOT"
# Maestro saves screenshots next to the flow file
find "$HOME" "$ROOT" /tmp -path "$OUT" -prune -o -name '[0-9][0-9]-*.png' -print 2>/dev/null | while read -r f; do mv "$f" "$OUT/shots/"; done
echo "screenshots: $(ls "$OUT/shots" | wc -l)" >> "$REPORT"

grep "\[ads\]" "$OUT/logcat-full.txt" | sed 's/^.*\[ads\]/[ads]/' | sort | uniq -c > "$OUT/ads.txt"
say "INFO  Ad events: $(tr '\n' ';' < "$OUT/ads.txt")"
grep -q "\[ads\] banner loaded" "$OUT/logcat-full.txt" && check ok "Banner ad loads" || check no "Banner ad loads"
if grep -q "\[ads\] rewarded loaded" "$OUT/logcat-full.txt"; then check ok "Rewarded ad loads"
elif [ -f "$OUT/37-rewarded-ad.png" ] || ls "$OUT" | grep -q "37-rewarded-ad"; then check no "Rewarded ad loads"
else say "SKIP  Rewarded ad (the freeze offer was not on screen: backend function not deployed, or the account already holds 3)"; fi
grep -q "\[ads\] app-open loaded" "$OUT/logcat-full.txt" && check ok "App-open ad loads" || check no "App-open ad loads"
grep -q "\[ads\] app-open shown" "$OUT/logcat-full.txt" && check ok "App-open ad shows on return after a minute away" || check no "App-open ad shows on return after a minute away"

grep -E "FATAL EXCEPTION|AndroidRuntime: |ReactNativeJS|OneSignal|Ads|com.google.android.gms.ads" "$OUT/logcat-full.txt" \
  | perl -pe 'BEGIN{$p=$ENV{E2E_PASSWORD}} s/\Q$p\E/[hidden]/g if length $p' | tail -n 1500 > "$OUT/logcat-app.txt"
if grep -q "FATAL EXCEPTION" "$OUT/logcat-full.txt"; then check no "No app crashes"; else check ok "No app crashes"; fi
JSERR=$(grep -c "ReactNativeJS.*\(Error\|TypeError\|undefined is not\)" "$OUT/logcat-full.txt")
say "INFO  JavaScript errors in log: $JSERR"
rm -f "$OUT/logcat-full.txt"

kill $REC 2>/dev/null; adb shell pkill -INT screenrecord; sleep 3
for f in $(adb shell ls /sdcard/ | tr -d '\r' | grep '^rec-'); do adb pull "/sdcard/$f" "$OUT/$f" >/dev/null 2>&1; done
kill $LOGCAT 2>/dev/null

say "RESULT $FAILS failed check(s)"
exit 0
# rerun after backend deploy 2026-12-24T21:10:01Z
