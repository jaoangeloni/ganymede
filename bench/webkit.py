"""A bare WebKitGTK window, the engine Tauri uses on Linux, for bugs Chrome does not reproduce
(view transitions, native drag and drop, blur/focus, compositing). Run it on the Xvfb display:

    xephyr.sh run :7 python3 -I webkit.py <url> [--size 1400x900] [--js 'return document.title'] [--js-file f.js] [--keep]

Each --js/--js-file body runs as an async function after the page loads (`await` works); each result is printed
as one JSON line. --keep leaves the window open to film or drive with x.py; otherwise it closes after the last one.
The window title follows the page title, so `x.py focuswin` can find it.
"""

import argparse
import json
import sys

import gi

gi.require_version("Gtk", "3.0")
gi.require_version("WebKit2", "4.1")
from gi.repository import Gtk, WebKit2  # noqa: E402

parser = argparse.ArgumentParser()
parser.add_argument("url")
parser.add_argument("--size", default="1400x900")
parser.add_argument("--js", action="append", default=[])
parser.add_argument("--js-file", action="append", default=[])
parser.add_argument("--keep", action="store_true")
args = parser.parse_args()
scripts = args.js + [open(path).read() for path in args.js_file]

view = WebKit2.WebView.new_with_context(WebKit2.WebContext.new_ephemeral())
view.get_settings().set_hardware_acceleration_policy(WebKit2.HardwareAccelerationPolicy.ALWAYS)
window = Gtk.Window(title="webkit")
window.set_default_size(*map(int, args.size.split("x")))
window.move(0, 0)
window.add(view)
window.connect("destroy", Gtk.main_quit)
view.connect("notify::title", lambda v, _: window.set_title(v.get_title() or "webkit"))
window.show_all()


def out(payload):
    sys.stdout.write(json.dumps(payload, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def run(index):
    if index == len(scripts):
        if not args.keep:
            Gtk.main_quit()
        return

    def done(webview, result):
        try:
            value = webview.call_async_javascript_function_finish(result)
            out({"ok": json.loads(value.to_json(0) or "null")})
        except Exception as error:  # noqa: BLE001 - the JS error message is the result
            out({"error": str(error)})
        run(index + 1)

    view.call_async_javascript_function(scripts[index], -1, None, None, None, None, done)


def on_load(_view, event):
    if event == WebKit2.LoadEvent.FINISHED and not getattr(on_load, "started", False):
        on_load.started = True
        run(0)


view.connect("load-changed", on_load)
view.load_uri(args.url)
Gtk.main()
