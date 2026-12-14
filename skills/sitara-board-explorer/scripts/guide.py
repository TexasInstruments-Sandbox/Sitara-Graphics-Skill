"""Printable, self-contained SVG companion for the interactive board map."""

from html import escape
from math import dist


def _font_size(text, width, preferred):
    # Leave room for wide labels even if the viewer substitutes its own font.
    units = sum(1 if ord(c) > 255 or c in "MW@%" else
                .76 if c.isupper() else .6 for c in text)
    return min(preferred, width / max(units, 1))


def guide_svg(board, photo_uri, side=None, offset=0):
    """Draw one landscape page. All points refer to the full source PNG."""
    image, items = board["image"], board["components"]
    prefix = "guide-bottom-" if side == "bottom" else "guide-"
    revision = board["revision"] + (f" · {side.capitalize()} side" if side else "")
    frame = image.get("frame", image)
    scale = min(682 / frame["width"], 796 / frame["height"])
    w, h = frame["width"] * scale, frame["height"] * scale
    left, top = 404 - w / 2, 544 - h / 2
    clip = clip_attr = ""
    if "frame" in image:
        # Clip only the photo. Its origin and scale also project the native markers.
        clip = (f'<clipPath id="{prefix}frame"><rect x="{left:.4f}" y="{top:.4f}" '
                f'width="{w:.4f}" height="{h:.4f}"/></clipPath>')
        clip_attr = f'clip-path="url(#{prefix}frame)" '
        left -= frame["x"] * scale
        top -= frame["y"] * scale
        w, h = image["width"] * scale, image["height"] * scale
    points = [(left + item["x"] * scale, top + item["y"] * scale) for item in items]
    labels = [f'{item["designator"]} · {item["name"]}' if item.get("designator")
              else item["name"] for item in items]
    title_size = _font_size(board["name"], 935, 45)
    step = min(86, 758 / max(1, len(items)))
    svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="990" '
        'viewBox="0 0 1400 990" font-family="Arial, Helvetica, sans-serif" '
        f'fill="#141518" role="img" aria-labelledby="{prefix}title {prefix}description">',
        f'<title id="{prefix}title">{escape(board["name"])} component guide</title>',
        f'<desc id="{prefix}description">{escape(image["alt"])} '
        + " ".join(f'{i:02d} {escape(label)}.' for i, label in enumerate(labels, offset + 1))
        + '</desc>',
        '<rect width="1400" height="990" fill="#fff"/>',
        f'<text x="44" y="67" font-size="{title_size:.2f}" font-weight="700">'
        f'{escape(board["name"])}</text>',
        f'<text x="46" y="100" font-size="19" fill="#51565c">{escape(revision)}</text>',
        '<g transform="translate(1022 46)" fill="none" stroke="#c00" stroke-width="3" '
        'stroke-linecap="round"><rect x="5" y="5" width="24" height="24" rx="3"/>'
        '<path d="M10 0v5m7-5v5m7-5v5M10 29v5m7-5v5m7-5v5'
        'M0 10h5m-5 7h5m-5 7h5M29 10h5m-5 7h5m-5 7h5"/></g>',
        '<text x="1068" y="73" font-size="31" font-weight="700">Sitara</text>',
        '<path d="M1176 43v40" stroke="#b6b9be"/>',
        '<text x="1195" y="71" font-size="24">Board explorer</text>',
        '<path d="M44 125H1356" stroke="#c6c9cc"/>',
        f'<defs><pattern id="{prefix}dots" width="18" height="18" patternUnits="userSpaceOnUse">'
        f'<circle cx="9" cy="9" r=".85" fill="#c9cdd2"/></pattern>{clip}</defs>',
        '<rect x="44" y="144" width="720" height="800" fill="#f7f8f9"/>',
        f'<rect x="44" y="144" width="720" height="800" fill="url(#{prefix}dots)"/>',
        f'<image id="{prefix}photo" x="{left:.4f}" y="{top:.4f}" width="{w:.4f}" height="{h:.4f}" '
        f'{clip_attr}href="{escape(photo_uri, quote=True)}"/>',
        '<text x="810" y="177" font-size="29" font-weight="700">Components'
        f'<tspan dx="12" font-size="22" fill="#686d74">{len(items)}</tspan></text>',
    ]
    if not items:
        svg[-1] = '<text x="810" y="177" font-size="29" font-weight="700">Bottom view</text>'
    for i, (item, (x, y)) in enumerate(zip(items, points)):
        number = f"{offset+i+1:02d}"
        separation = min((dist((x, y), pt) for j, pt in enumerate(points) if j != i), default=100)
        r = min(19, .42 * separation)
        row = 191 + i * step
        center = row + step / 2
        label = labels[i]
        subtitle = item.get("spec") or item["category"]
        name_size = _font_size(label, 480, min(22, step * (.44 if side else .4)))
        sub_size = _font_size(subtitle, 480, min(17, step * (.35 if side else .31)))
        svg.extend([
            f'<g transform="translate({x:.4f} {y:.4f})">',
            f'<circle r="{r:.2f}" stroke="#fff" stroke-width="{min(2.5, r*.14):.2f}" fill="#c00"/>',
            f'<text y="{r*.34:.2f}" text-anchor="middle" font-size="{r*.96:.2f}" '
            f'font-weight="700" fill="#fff">{number}</text></g>',
            f'<path d="M810 {row:.2f}H1356" stroke="#dadde1"/>',
            f'<text x="814" y="{center+7:.2f}" fill="#c00" font-size="21" font-weight="700">{number}</text>',
            f'<text x="865" y="{center-2:.2f}" font-size="{name_size:.2f}" font-weight="700">'
            f'{escape(label)}</text>',
            f'<text x="865" y="{center+sub_size+3:.2f}" font-size="{sub_size:.2f}" fill="#545960">'
            f'{escape(subtitle)}</text>',
        ])
    # Put short setup notes on the last sheet only when the whole checklist fits.
    steps = board.get("start", [])
    y = 191 + step * len(items) + 64
    if (side != "top" and steps and all("brief" in s for s in steps)
            and y + len(steps) * 78 <= 944):
        svg.append(f'<text x="810" y="{y}" font-size="29" font-weight="700">Get started</text>')
        for i, item in enumerate(steps, 1):
            title = item["title"]
            heading = (f'<text x="865" y="{y+43}" font-size="{_font_size(title, 480, 21):.2f}" '
                       f'font-weight="700">{escape(title)}</text>')
            if item.get("links"):
                url = escape(item["links"][0]["url"], quote=True)
                heading = f'<a href="{url}" target="_blank" rel="noopener noreferrer" fill="#b00">{heading}</a>'
            svg.extend([
                f'<path d="M810 {y+13}H1356" stroke="#dadde1"/>',
                f'<text x="814" y="{y+43}" font-size="21" font-weight="700">{i}.</text>',
                heading,
                f'<text x="865" y="{y+69}" font-size="{_font_size(item["brief"], 480, 18):.2f}" '
                f'fill="#454b52">{escape(item["brief"])}</text>',
            ])
            y += 78
    svg.append('</svg>')
    return ''.join(svg)
