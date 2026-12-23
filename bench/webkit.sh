#!/usr/bin/env bash
cd "$(dirname "$0")"
port=${1:?usage: webkit.sh PORT COUNT} count=${2:-300} work=$(mktemp -d)
{ cat page.js; sed "s/__COUNT__/$count/g" webkit-page.js; } > "$work/run.js"
bash display.sh start :7 1600x900
trap 'bash display.sh stop :7; cat "$work/out"; rm -r "$work"' EXIT
(bash display.sh run :7 python3 -I webkit.py "http://localhost:$port" --size 1600x900 --js-file "$work/run.js" > "$work/out" 2>/dev/null) &
for i in $(seq 200); do
  title=$(python3 -I x.py :7 list 2>/dev/null | grep -o 'ph [^"|]*' | head -1)
  unit=$(systemctl --user list-units 'claude-app-7-*' --no-legend --plain | awk '{print $1}' | head -1)
  [ -z "$unit" ] && [ "$i" -gt 15 ] && { echo "process ended"; break; }
  group=/sys/fs/cgroup$(systemctl --user show "$unit" -p ControlGroup --value 2>/dev/null)
  [ -n "$title" ] && echo "$title  $(awk '/^(anon|shmem) /{printf "%s %d MB  ",$1,$2/1048576}' "$group/memory.stat" 2>/dev/null)"
  [ "$title" = "ph fim" ] && break
  sleep 0.3
done
