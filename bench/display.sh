#!/usr/bin/env bash
# An isolated X display for driving the real app without touching the user's Wayland session.
# The display is Xvfb: it lives in memory, opens no window and never takes the user's focus. Never swap it for Xephyr.
# Xvfb and every app run in transient systemd scopes named claude-*-<n>, capped at 3 GB, so a leak kills only them
# and `stop` stops only what started here.
#
#   xephyr.sh start [:7] [1400x920]      display up, waits until it answers
#   xephyr.sh run   [:7] <command...>     command on that display (foreground; append & to background it)
#   xephyr.sh shot  [:7] <out.png> [WxH+X+Y]
#   xephyr.sh stop  [:7]
set -euo pipefail
action=${1:?uso: xephyr.sh start|run|shot|stop [:N] ...}
shift
display=:7
if [[ ${1:-} == :* ]]; then display=$1; shift; fi
n=${display#:}
xvfb=$(command -v Xvfb)
scope() { systemd-run --user --scope --quiet --collect --unit="$1" -p MemoryMax=3G -p MemorySwapMax=0 nice -n 10 "${@:2}"; }

case $action in
  start)
    scope "claude-xephyr-$n" "$xvfb" "$display" -screen 0 "${1:-1400x920}x24" -ac -br -noreset -nolisten tcp >/dev/null 2>&1 &
    for _ in $(seq 50); do
      xwininfo -root -display "$display" >/dev/null 2>&1 && exit 0
      sleep 0.1
    done
    echo "Xvfb $display não respondeu" >&2
    exit 1
    ;;
  run)
    scope "claude-app-$n-$$" env DISPLAY="$display" GDK_BACKEND=x11 "$@"
    ;;
  shot)
    import -display "$display" -window root ${2:+-crop "$2"} "${1:?arquivo de saída}"
    ;;
  stop)
    systemctl --user stop "claude-app-$n-*.scope" "claude-xephyr-$n.scope" 2>/dev/null || true
    ;;
  *)
    echo "ação desconhecida: $action" >&2
    exit 2
    ;;
esac
