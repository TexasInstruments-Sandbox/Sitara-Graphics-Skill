#!/usr/bin/env python3
"""Build an offline interactive map, a static SVG guide or a coordinate picker."""
import argparse
from base64 import b64encode
import hashlib
from html import escape
import json
from pathlib import Path
import re
import struct
import sys
from urllib.parse import urlsplit

from guide import guide_svg

HERE = Path(__file__).resolve().parent


def text(obj, key, limit):
    value = obj.get(key)
    if (not isinstance(value, str) or not value.strip() or
            not value.isprintable() or len(value) > limit):
        raise ValueError(f"{key} requires 1–{limit} printable characters")
    return value


def integer(obj, key, low, high):
    value = obj.get(key)
    if type(value) is not int or not low <= value <= high:
        raise ValueError(f"{key} must be an integer from {low} to {high}")
    return value


def photo(path):
    data = path.read_bytes()
    if (data[:16] != b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR" or
            not data.endswith(b"\x00\x00\x00\x00IEND\xaeB`\x82")):
        raise ValueError("Use a complete PNG photograph")
    width, height = struct.unpack(">II", data[16:24])
    if not width or not height or width * height > 100_000_000:
        raise ValueError("Use a nonempty image of at most 100 megapixels")
    return {"file": path.name, "width": width, "height": height,
            "sha256": hashlib.sha256(data).hexdigest()}, data


def check_links(obj):
    links = obj.get("links", [])
    if not isinstance(links, list) or len(links) > 4:
        raise ValueError("Use up to four links per entry")
    for link in links:
        if not isinstance(link, dict):
            raise ValueError("Each link needs a label and URL")
        text(link, "label", 60)
        url = text(link, "url", 512)
        dest = urlsplit(url)
        if (not url.startswith("https://") or not dest.hostname or dest.username is not None
                or '\\' in url or any(c.isspace() for c in url)):
            raise ValueError("Use an absolute HTTPS documentation link")


def load_face(source, face, ids, *, bottom_view=False):
    if not isinstance(face, dict) or not isinstance(face.get("image"), dict):
        raise ValueError("Each side needs an image object")
    image = face["image"]
    name = text(image, "file", 160)
    text(image, "alt", 400)
    if Path(name).name != name or not name.lower().endswith(".png") or '\\' in name:
        raise ValueError("Keep the PNG beside the manifest and use its filename only")
    path = source.parent / name
    if path.resolve().parent != source.parent.resolve():
        raise ValueError("Keep the PNG inside the board folder")
    actual, data = photo(path)
    if any(image.get(k) != v for k, v in actual.items()):
        raise ValueError("Image dimensions or SHA-256 changed. Measure this PNG again with --locate.")
    width, height = actual["width"], actual["height"]
    frame = image.get("frame", dict(x=0, y=0, width=width, height=height))
    if not isinstance(frame, dict):
        raise ValueError("Expected an image frame")
    left, top = integer(frame, "x", 0, width-1), integer(frame, "y", 0, height-1)
    right = left + integer(frame, "width", 1, width-left)
    bottom = top + integer(frame, "height", 1, height-top)
    parts = face.get("components")
    minimum = 0 if bottom_view else 1
    if not isinstance(parts, list) or not minimum <= len(parts) <= 20:
        raise ValueError(f"Supply {minimum}–20 components on this side")
    positions = set()
    for part in parts:
        if not isinstance(part, dict):
            raise ValueError("Expected a component object")
        key = text(part, "id", 64)
        if not re.fullmatch("[a-z][a-z0-9-]*", key) or key in ids:
            raise ValueError("Use unique lowercase component IDs across both sides")
        ids.add(key)
        text(part, "name", 28)
        text(part, "category", 26)
        text(part, "description", 420)
        for field, limit in (("keywords", 160), ("designator", 30), ("spec", 62),
                             ("partNumber", 64), ("command", 120)):
            if field in part:
                text(part, field, limit)
        pos = (integer(part, "x", left, right-1), integer(part, "y", top, bottom-1))
        if pos in positions:
            raise ValueError("Two markers share the same point")
        positions.add(pos)
        integer(part, "detailWidth", 1, width)
        if "detailX" in part or "detailY" in part:
            integer(part, "detailX", 0, width-1)
            integer(part, "detailY", 0, height-1)
        check_links(part)
    return data


def load_board(source):
    board = json.loads(source.read_text(encoding="utf-8"))
    if not isinstance(board, dict):
        raise ValueError("Expected a board object")
    text(board, "name", 46)
    text(board, "revision", 56)
    faces = [board]
    if "bottom" in board:
        faces.append(board["bottom"])
    ids = set()
    photos = [load_face(source, face, ids, bottom_view=i == 1) for i, face in enumerate(faces)]
    if len(photos) == 2 and photos[0] == photos[1]:
        raise ValueError("Use a separate photograph for the bottom side")
    for face in faces:
        for part in face["components"]:
            if "related" in part and (text(part, "related", 64) not in ids or part["related"] == part["id"]):
                raise ValueError("A related component must refer to another component ID")
    if "start" in board:
        steps = board["start"]
        if not isinstance(steps, list) or not 1 <= len(steps) <= 8:
            raise ValueError("Supply 1–8 getting started steps")
        for step in steps:
            if not isinstance(step, dict):
                raise ValueError("Expected a getting started step")
            text(step, "title", 64)
            text(step, "description", 420)
            if "brief" in step:
                text(step, "brief", 72)
            if "component" in step and text(step, "component", 64) not in ids:
                raise ValueError("Each step must reference an existing component")
            check_links(step)
    return board, photos


def safe_json(value):
    # An HTML parser recognizes the end of a script even inside JSON strings.
    return json.dumps(value).replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")


def template(name, **fields):
    source = (HERE / name).read_text(encoding="utf-8")
    return re.sub(r"@@([A-Z]+)@@", lambda m: fields[m[1]], source)


def image_uri(data):
    return "data:image/png;base64," + b64encode(data).decode("ascii")


def render(args):
    if args.locate:
        info, data = photo(args.source)
    else:
        board, photos = load_board(args.source)
        if args.side == "bottom" and len(photos) < 2:
            raise ValueError("This board has no bottom map")
        count = len(board["components"])
        if args.check:
            total = count + len(board.get("bottom", {}).get("components", []))
            print(board["name"], total, "components verified against", len(photos), "PNG file(s)")
            return
    ext = args.output.suffix.lower()
    if ext not in (".html", ".svg") or (args.locate and ext != ".html"):
        raise ValueError("Choose an .html explorer or locator, or a .svg guide")
    if args.locate:
        result = template("locate.html", IMAGE=image_uri(data), INFO=safe_json(info))
    else:
        dual = len(photos) == 2
        pages = []
        if args.side != "bottom":
            pages.append(guide_svg(board, image_uri(photos[0]), "top" if dual else None))
        if dual and (ext == ".html" or args.side == "bottom"):
            bottom = dict(board["bottom"], name=board["name"], revision=board["revision"],
                          start=board.get("start", []))
            pages.append(guide_svg(bottom, image_uri(photos[1]), "bottom", count))
        if ext == ".svg":
            result = pages[0]
        else:
            result = template("explorer.html", NAME=escape(board["name"]), DATA=safe_json(board),
                              GUIDE="".join(pages), CSS=(HERE / "explorer.css").read_text(encoding="utf-8"),
                              JS=(HERE / "explorer.js").read_text(encoding="utf-8"))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open("x", encoding="utf-8") as out:
        out.write(result)
    print(args.output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Board JSON or a PNG with --locate")
    parser.add_argument("--locate", action="store_true", help="Measure points on a new PNG")
    parser.add_argument("--side", choices=["top", "bottom"], help="SVG side to export (default top)")
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--check", action="store_true", help="Validate the manifest and photo without exporting")
    action.add_argument("--output", type=Path, help="A new .html or .svg file")
    args = parser.parse_args()
    if args.side and (not args.output or args.output.suffix.lower() != ".svg" or args.locate):
        parser.error("--side applies only to SVG guides. HTML includes every available side.")
    if args.locate and args.check:
        parser.error("Use --output with --locate")
    try:
        render(args)
    except FileExistsError:
        parser.error("Choose a new output path. The existing file was left intact.")
    except (OSError, ValueError) as err:
        parser.error(str(err))


if __name__ == "__main__":
    main()
