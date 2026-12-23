"""XTest input and window control on an X display (the Xvfb one), with no window manager needed.

    python3 -I x.py :7 'list' 'focuswin Ganymede' 'click 200 300' 'type hello' 'key ctrl+e' \
        'drag 100 100 400 300 600' 'glide 500 400 300' 'wait 500' 'sizewin Ganymede 0 0 1920 1080'

Commands: move x y · glide x y ms · click x y · down · up · drag x1 y1 x2 y2 ms · key combo (ctrl+shift+e, Escape)
· type ascii-text · wait ms · list · focuswin title · movewin title x y · sizewin title x y w h
Without a window manager nothing gets focus on its own: `focuswin` before typing.
"""

import ctypes
import sys
import time

x11 = ctypes.cdll.LoadLibrary("libX11.so.6")
xt = ctypes.cdll.LoadLibrary("libXtst.so.6")
c_dpy, c_win = ctypes.c_void_p, ctypes.c_ulong
x11.XOpenDisplay.restype = c_dpy
x11.XDefaultRootWindow.argtypes = [c_dpy]
x11.XDefaultRootWindow.restype = c_win
x11.XStringToKeysym.restype = ctypes.c_ulong
x11.XKeysymToKeycode.argtypes = [c_dpy, ctypes.c_ulong]
x11.XKeycodeToKeysym.argtypes = [c_dpy, ctypes.c_ubyte, ctypes.c_int]
x11.XKeycodeToKeysym.restype = ctypes.c_ulong
x11.XQueryTree.argtypes = [c_dpy, c_win, ctypes.POINTER(c_win), ctypes.POINTER(c_win), ctypes.POINTER(ctypes.POINTER(c_win)), ctypes.POINTER(ctypes.c_uint)]
x11.XFetchName.argtypes = [c_dpy, c_win, ctypes.POINTER(ctypes.c_char_p)]
x11.XSetInputFocus.argtypes = [c_dpy, c_win, ctypes.c_int, ctypes.c_ulong]
x11.XRaiseWindow.argtypes = [c_dpy, c_win]
x11.XMoveWindow.argtypes = [c_dpy, c_win, ctypes.c_int, ctypes.c_int]
x11.XMoveResizeWindow.argtypes = [c_dpy, c_win, ctypes.c_int, ctypes.c_int, ctypes.c_uint, ctypes.c_uint]
x11.XFlush.argtypes = [c_dpy]
xt.XTestFakeMotionEvent.argtypes = [c_dpy, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_ulong]
xt.XTestFakeButtonEvent.argtypes = [c_dpy, ctypes.c_uint, ctypes.c_int, ctypes.c_ulong]
xt.XTestFakeKeyEvent.argtypes = [c_dpy, ctypes.c_uint, ctypes.c_int, ctypes.c_ulong]

dpy = x11.XOpenDisplay(sys.argv[1].encode())
if not dpy:
    sys.exit(f"não abri o display {sys.argv[1]}")
pos = [0.0, 0.0]
ALIASES = {"ctrl": "Control_L", "shift": "Shift_L", "alt": "Alt_L", "super": "Super_L", "enter": "Return", "esc": "Escape"}


def move(x, y):
    pos[:] = [x, y]
    xt.XTestFakeMotionEvent(dpy, -1, int(x), int(y), 0)
    x11.XFlush(dpy)


def glide(x, y, ms):
    (x0, y0), steps = pos, max(1, int(ms / 16))
    for i in range(1, steps + 1):
        t = i / steps
        t = t * t * (3 - 2 * t)
        move(x0 + (x - x0) * t, y0 + (y - y0) * t)
        time.sleep(ms / 1000 / steps)


def button(down):
    xt.XTestFakeButtonEvent(dpy, 1, down, 0)
    x11.XFlush(dpy)


def press(codes):
    for code in codes:
        xt.XTestFakeKeyEvent(dpy, code, True, 0)
    x11.XFlush(dpy)
    time.sleep(0.03)
    for code in reversed(codes):
        xt.XTestFakeKeyEvent(dpy, code, False, 0)
    x11.XFlush(dpy)


def keycode(name):
    return x11.XKeysymToKeycode(dpy, x11.XStringToKeysym(ALIASES.get(name.lower(), name).encode()))


def type_text(text):
    shift = keycode("shift")
    for char in text:
        # Latin-1 keysyms equal their code points; characters outside the keymap (ç, ã) cannot be typed this way.
        code = x11.XKeysymToKeycode(dpy, ord(char)) if char != " " else keycode("space")
        if not code:
            sys.exit(f"'{char}' não existe no teclado do display; digite pelo DOM")
        press([shift, code] if x11.XKeycodeToKeysym(dpy, code, 0) != ord(char) and char != " " else [code])


def windows():
    found = []

    def walk(window):
        root, parent, children, count = c_win(), c_win(), ctypes.POINTER(c_win)(), ctypes.c_uint()
        name = ctypes.c_char_p()
        if x11.XFetchName(dpy, window, ctypes.byref(name)) and name.value:
            found.append((window, name.value.decode(errors="replace")))
        if x11.XQueryTree(dpy, window, ctypes.byref(root), ctypes.byref(parent), ctypes.byref(children), ctypes.byref(count)):
            for i in range(count.value):
                walk(children[i])

    walk(x11.XDefaultRootWindow(dpy))
    return found


def window(title):
    for handle, name in windows():
        if name == title:
            return handle
    sys.exit(f"nenhuma janela chamada {title!r}; use 'list'")


for command in sys.argv[2:]:
    name, _, rest = command.partition(" ")
    args = rest.split()
    if name == "move":
        move(*map(float, args))
    elif name == "glide":
        glide(*map(float, args))
    elif name == "click":
        move(*map(float, args))
        time.sleep(0.05)
        button(True)
        time.sleep(0.06)
        button(False)
    elif name == "down":
        button(True)
    elif name == "up":
        button(False)
    elif name == "drag":
        x1, y1, x2, y2, ms = map(float, args)
        move(x1, y1)
        button(True)
        glide(x2, y2, ms)
        button(False)
    elif name == "key":
        press([keycode(k) for k in args[0].split("+")])
    elif name == "type":
        type_text(rest)
    elif name == "wait":
        time.sleep(float(args[0]) / 1000)
    elif name == "list":
        for handle, title in windows():
            print(f"{handle:#x}\t{title}")
    elif name == "focuswin":
        handle = window(rest)
        x11.XRaiseWindow(dpy, handle)
        x11.XSetInputFocus(dpy, handle, 1, 0)
        x11.XFlush(dpy)
        # GTK needs a moment to handle FocusIn; keys sent right away can be dropped.
        time.sleep(0.2)
    elif name == "movewin":
        *title, x, y = args
        x11.XMoveWindow(dpy, window(" ".join(title)), int(x), int(y))
        x11.XFlush(dpy)
    elif name == "sizewin":
        *title, x, y, w, h = args
        x11.XMoveResizeWindow(dpy, window(" ".join(title)), int(x), int(y), int(w), int(h))
        x11.XFlush(dpy)
    else:
        sys.exit(f"comando desconhecido: {name}")
    time.sleep(0.05)
