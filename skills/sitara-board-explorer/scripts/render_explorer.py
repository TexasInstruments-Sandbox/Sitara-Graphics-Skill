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


def load_board(source):
    board = json.loads(source.read_text(encoding="utf-8"))
    if not isinstance(board, dict) or not isinstance(board.get("image"), dict):
        raise ValueError("A board needs an image object")
    text(board, "name", 46)
    text(board, "revision", 56)
    image = board["image"]
    name = text(image, "file", 160)
    text(image, "alt", 400)
    if Path(name).name != name or not name.lower().endswith(".png") or "\\" in name:
        raise ValueError("Keep the PNG beside the manifest and use its filename only")
    path = source.parent / name
    if path.resolve().parent != source.parent.resolve():
        raise ValueError("Keep the PNG inside the board folder")
    actual, data = photo(path)
    if any(image.get(k) != v for k, v in actual.items()):
        raise ValueError("Image dimensions or SHA-256 changed. Measure this PNG again with --locate.")
    parts = board.get("components")
    if not isinstance(parts, list) or not 1 <= len(parts) <= 16:
        raise ValueError("Supply 1–16 components per map")
    ids, positions = set(), set()
    for part in parts:
        if not isinstance(part, dict):
            raise ValueError("Expected a component object")
        key = text(part, "id", 64)
        if not re.fullmatch("[a-z][a-z0-9-]*", key) or key in ids:
            raise ValueError("Use unique lowercase component IDs such as usb-host")
        ids.add(key)
        text(part, "name", 28)
        text(part, "category", 26)
        text(part, "description", 420)
        if "keywords" in part:
            text(part, "keywords", 160)
        pos = (integer(part, "x", 0, actual["width"] - 1),
               integer(part, "y", 0, actual["height"] - 1))
        if pos in positions:
            raise ValueError("Two markers share the same point")
        positions.add(pos)
        integer(part, "detailWidth", 1, actual["width"])
        if "detailX" in part or "detailY" in part:
            integer(part, "detailX", 0, actual["width"] - 1)
            integer(part, "detailY", 0, actual["height"] - 1)
        links = part.get("links", [])
        if not isinstance(links, list) or len(links) > 4:
            raise ValueError("Use up to four links per component")
        for link in links:
            if not isinstance(link, dict):
                raise ValueError("Each link needs a label and URL")
            text(link, "label", 60)
            url = text(link, "url", 512)
            dest = urlsplit(url)
            if (not url.startswith("https://") or not dest.hostname or dest.username is not None
                    or "\\" in url or any(c.isspace() for c in url)):
                raise ValueError("Use an absolute HTTPS documentation link")
    for part in parts:
        if "related" in part and (text(part, "related", 64) not in ids or part["related"] == part["id"]):
            raise ValueError("A related component must refer to another component ID")
    return board, data


def safe_json(value):
    # An HTML parser recognizes the end of a script even inside JSON strings.
    return json.dumps(value).replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")


def template(name, **fields):
    source = (HERE / name).read_text(encoding="utf-8")
    return re.sub(r"@@([A-Z]+)@@", lambda m: fields[m[1]], source)


def render(args):
    if args.locate:
        info, data = photo(args.source)
    else:
        board, data = load_board(args.source)
        if args.check:
            print(board["name"], len(board["components"]), "components verified against PNG dimensions and digest")
            return
    ext = args.output.suffix.lower()
    if ext not in (".html", ".svg") or (args.locate and ext != ".html"):
        raise ValueError("Choose an .html explorer or locator, or a .svg guide")
    uri = "data:image/png;base64," + b64encode(data).decode("ascii")
    if args.locate:
        result = template("locate.html", IMAGE=uri, INFO=safe_json(info))
    else:
        guide = guide_svg(board, uri)
        if ext == ".svg":
            result = guide
        else:
            result = template("explorer.html", NAME=escape(board["name"]), DATA=safe_json(board),
                              GUIDE=guide, CSS=(HERE / "explorer.css").read_text(encoding="utf-8"),
                              JS=(HERE / "explorer.js").read_text(encoding="utf-8"))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open("x", encoding="utf-8") as out:
        out.write(result)
    print(args.output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Board JSON or a PNG with --locate")
    parser.add_argument("--locate", action="store_true", help="Measure points on a new PNG")
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--check", action="store_true", help="Validate the manifest and photo without exporting")
    action.add_argument("--output", type=Path, help="A new .html or .svg file")
    args = parser.parse_args()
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
