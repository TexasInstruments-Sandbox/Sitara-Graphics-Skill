#!/usr/bin/env python3
"""Lay out literal terminal text on a local 7:3 PNG. Export HTML or a Chromium still."""
import argparse
import base64
from html import escape
import json
from math import cos, isfinite, radians, sin, tan
from pathlib import Path
import re
import struct
import sys


# Shared angle in degrees, then back and front windows in 1960 × 840 design units.
LAYOUTS = {
    "htop": (8.2, (977, 44, 865, 357), (560, 235, 439, 299)),
    "closeup": (-12, (318, 171, 637, 444), (658, 531, 521, 286)),
    "python": (10, (648, 44, 599, 392), (524, 404, 412, 310)),
    "socketcan": (10, (613, 46, 656, 350), (439, 350, 519, 328)),
}

# A single desktop applies to every window. The icons are inert vector paths,
# so no installed symbol font or network resource can change the controls.
DESKTOPS = {
    "linux": ("terminal", "minimize", "maximize", "close"),
    "kde": ("terminal", "down", "up", "close"),
    "gnome": ("new-tab", "search", "menu", "close"),
    "xfce": ("terminal", "minimize", "maximize", "close"),
}
ICONS = {
    "terminal": "M5 6l6 6-6 6m8 0h6",
    "minimize": "M5 18h14",
    "maximize": "M5 5h14v14H5z",
    "close": "M5 5l14 14M19 5L5 19",
    "down": "M4 8l8 8 8-8",
    "up": "M4 16l8-8 8 8",
    "new-tab": "M3 4h18v16H3zM8 12h8m-4-4v8",
    "search": "M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0zm-2 4 6 6",
    "menu": "M4 6h16M4 12h16M4 18h16",
}


def header(title, desktop):
    def icon(name):
        return (f'<svg class="{name}" aria-hidden="true" viewBox="0 0 24 24">'
                f'<path d="{ICONS[name]}"/></svg>')

    app, *buttons = DESKTOPS[desktop]
    return (f'<header>{icon(app)}<span class="caption">{escape(title)}</span>'
            f'<span class="controls">{"".join(map(icon, buttons))}</span></header>')


def projection(layout, angle):
    """Rotate with a top-down PCB, or keep the sides upright on oblique shots."""
    if type(angle) not in (int, float) or not isfinite(angle):
        raise ValueError("use a numeric angle in degrees")
    a = radians(angle)
    if layout == "closeup":
        return cos(a), sin(a), -sin(a), cos(a)
    return 1, tan(a), -0.045, 1


def line(value):
    if not isinstance(value, str) or not value.expandtabs().isprintable():
        raise ValueError("use one printable string per row without ANSI control codes")
    return value


def output_html(text):
    """Color only recognized fields, preserving every character of the transcript."""
    meter = re.fullmatch(r"(\d+ \[)(\|+)(.*)", text)
    frame = re.fullmatch(r"(\s*v?can\d+\s+)([0-9A-Fa-f]{3,8})(\s+\[.*)", text)
    if meter:
        return f'{meter[1]}<span class="meter">{meter[2]}</span>{escape(meter[3])}'
    if frame:
        return (f'<span class="label">{frame[1]}</span>'
                f'<span class="value">{frame[2]}</span>{escape(frame[3])}')
    if text.startswith(("Model name:", "CPU CORE ")):
        return f'<span class="label">{escape(text)}</span>'
    return escape(text)


def row(item):
    if not isinstance(item, dict):
        raise ValueError("each row needs output or a prompt and command")
    if item.keys() == {"output"}:
        text = line(item["output"])
        markup = output_html(text)
        style = "columns" if text.lstrip().startswith("PID USER ") else ""
    elif item.keys() == {"prompt", "command"}:
        prompt, command = line(item["prompt"]), line(item["command"])
        text = prompt + command
        color = "label" if prompt.startswith(">>>") else "prompt"
        markup = f'<span class="{color}">{escape(prompt)}</span>{escape(command)}'
        style = "cursor" if not command else ""
    else:
        raise ValueError("each row needs output or a prompt and command")
    return len(text.expandtabs()) + (style == "cursor"), f'<div class="{style}">{markup}</div>'


def window(panel, box, matrix, desktop):
    if not isinstance(panel, dict) or not isinstance(panel.get("lines"), list) or not panel["lines"]:
        raise ValueError("each window needs a nonempty lines list")
    title = line(panel.get("title", ""))
    x, y = panel.get("x", box[0]), panel.get("y", box[1])
    if type(x) is not int or type(y) is not int:
        raise ValueError("supply integer window coordinates")
    width, height = box[2:]
    a, b, c, d = matrix
    for u in (0, width):
        for v in (0, height):
            if not (0 <= x + a*u + c*v <= 1960 and 0 <= y + b*u + d*v <= 840):
                raise ValueError(f"window {title!r} falls outside the banner at this angle")
    rows = [row(item) for item in panel["lines"]]
    columns = max(1, max(size for size, _ in rows))
    size = min(25.5, (width - 63) / (columns * .62), (height - 94) / (len(rows) * 1.17))
    if size < 16 or len(title.expandtabs()) * 12 > width - 246:
        raise ValueError(f"too much text in {title!r}, use a shorter excerpt or a larger window")
    content = "".join(html for _, html in rows)
    return (f'<section style="left:{x}rem;top:{y}rem;width:{width}rem;height:{height}rem">'
            f'{header(title, desktop)}'
            f'<div class="rows" style="font-size:{size:.3f}rem">{content}</div></section>')


def document(scene, photo, layout, angle, clean, desktop):
    default_angle, *boxes = LAYOUTS[layout]
    matrix = projection(layout, scene.get("angle", default_angle) if angle is None else angle)
    windows = ""
    if not clean:
        panels = scene.get("panels")
        if not isinstance(panels, list) or not 1 <= len(panels) <= 2:
            raise ValueError("supply one or two panels, or use --clean")
        windows = "".join(window(p, box, matrix, desktop) for p, box in zip(panels, boxes))
    title = "Board photograph" if clean else line(scene.get("description", "Board and terminal"))
    css = Path(__file__).with_name("banner.css").read_text(encoding="utf-8")
    data = base64.b64encode(photo).decode("ascii")
    transform = ",".join(map(str, matrix))
    return ('<!doctype html><html lang="en"><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>{escape(title)}</title><style>{css}</style>'
            f'<body><main class="{layout}" data-desktop="{desktop}" '
            f'style="--projection:matrix({transform},0,0)">'
            f'<img alt="" src="data:image/png;base64,{data}">{windows}</main></body></html>')


def screenshot(html, width, chrome):
    from playwright.sync_api import sync_playwright

    with sync_playwright() as playwright:
        with playwright.chromium.launch(executable_path=chrome) as browser:
            page = browser.new_page(viewport={"width": width, "height": width // 7 * 3})
            page.set_content(html)
            page.evaluate("document.images[0].decode()")
            page.evaluate("document.fonts.ready")
            overflow = page.evaluate("""() => [...document.querySelectorAll('.rows,.caption')].some(
                el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1
            )""")
            if overflow:
                raise ValueError("text overflow, shorten the transcript or select a wider layout")
            # Hit-test glyphs individually. A rotated line's bounding box includes
            # the empty triangles above and below it, plus any leading spaces.
            obscured = page.evaluate("""() => {
                const back = document.querySelector('section');
                if (!back?.nextElementSibling) return false;
                const nodes = document.createTreeWalker(back, NodeFilter.SHOW_TEXT);
                const range = document.createRange();
                while (nodes.nextNode()) {
                    const node = nodes.currentNode;
                    for (let i = 0; i < node.length; i++) {
                        if (!node.data[i].trim()) continue;
                        range.setStart(node, i);
                        range.setEnd(node, i + 1);
                        const r = range.getBoundingClientRect();
                        const top = document.elementFromPoint(r.x + r.width/2, r.y + r.height/2);
                        if (top?.closest('section') !== back) return true;
                    }
                }
                return false;
            }""")
            if obscured:
                raise ValueError("front window covers text, adjust panel x and y in the scene")
            return page.screenshot(type="png")


def render(args):
    scene = json.loads(args.scene.read_text(encoding="utf-8"))
    if not isinstance(scene, dict):
        raise ValueError("expected a JSON scene object")
    layout = args.layout or scene.get("layout")
    if not isinstance(layout, str) or layout not in LAYOUTS:
        raise ValueError("choose a layout in the scene or with --layout")
    desktop = args.desktop or scene.get("desktop", "linux")
    if not isinstance(desktop, str) or desktop not in DESKTOPS:
        raise ValueError("choose a desktop from " + ", ".join(DESKTOPS))
    background = args.background
    if background is None:
        name = scene.get("background")
        if not isinstance(name, str) or Path(name).name != name:
            raise ValueError("place a background PNG beside the scene or supply --background")
        background = args.scene.parent / name
    if args.output.resolve() in (args.scene.resolve(), background.resolve()):
        raise ValueError("choose an output path separate from the inputs")
    photo = background.read_bytes()
    if len(photo) < 33 or not photo.startswith(b"\x89PNG\r\n\x1a\n\0\0\0\rIHDR"):
        raise ValueError("expected a PNG background")
    w, h = struct.unpack(">II", photo[16:24])
    if not w or 3 * w != 7 * h:
        raise ValueError("prepare a 7:3 background to keep the board proportions intact")
    width = w if args.width is None else args.width
    if width <= 0 or width % 7:
        raise ValueError("width must be a positive multiple of 7")
    ext = args.output.suffix.lower()
    if ext == ".png" and args.clean and width == w:
        content = photo
    else:
        html = document(scene, photo, layout, args.angle, args.clean, desktop)
        if ext == ".html":
            content = html.encode("utf-8")
        elif ext == ".png":
            if width > w:
                print("Background will be upscaled. Use a larger source for more detail.", file=sys.stderr)
            content = screenshot(html, width, args.chrome)
        else:
            raise ValueError("use a .png or .html output file")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_bytes(content)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scene", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--background", type=Path, help="override the local 7:3 board PNG")
    parser.add_argument("--layout", choices=LAYOUTS)
    parser.add_argument("--desktop", choices=DESKTOPS,
                        help="override the scene's window controls (default: linux)")
    parser.add_argument("--angle", type=float, help="shared clockwise window angle in degrees")
    parser.add_argument("--clean", action="store_true", help="hide both terminals")
    parser.add_argument("--width", type=int, help="PNG width, defaults to the background width")
    parser.add_argument("--chrome", help="local Chrome or Chromium executable")
    args = parser.parse_args()
    try:
        render(args)
    except ModuleNotFoundError:
        parser.error("install scripts/requirements.txt and Chromium for PNG, or use .html")
    except (OSError, ValueError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
