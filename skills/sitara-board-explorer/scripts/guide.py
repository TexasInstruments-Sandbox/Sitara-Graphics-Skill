"""Printable, self-contained SVG companion for the interactive board map."""

from html import escape
from math import dist


def _font_size(text, width, preferred):
    # Leave room for wide labels even if the viewer substitutes its own font.
    units = sum(1 if ord(c) > 255 or c in "MW@%" else
                .76 if c.isupper() else .6 for c in text)
    return min(preferred, width / max(units, 1))


def guide_svg(board, photo_uri):
    """Draw one landscape page. Coordinates include the source PNG's margins."""
    image, items = board["image"], board["components"]
    scale = min(682 / image["width"], 796 / image["height"])
    w, h = image["width"] * scale, image["height"] * scale
    left, top = 404 - w / 2, 544 - h / 2
    points = [(left + item["x"] * scale, top + item["y"] * scale) for item in items]
    title_size = _font_size(board["name"], 935, 45)
    step = min(86, 758 / len(items))
    svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="990" '
        'viewBox="0 0 1400 990" font-family="Arial, Helvetica, sans-serif" '
        'fill="#141518" role="img" aria-labelledby="guide-title guide-description">',
        f'<title id="guide-title">{escape(board["name"])} component guide</title>',
        f'<desc id="guide-description">{escape(image["alt"])} '
        + " ".join(f'{i:02d} {escape(item["name"])}.' for i, item in enumerate(items, 1))
        + '</desc>',
        '<rect width="1400" height="990" fill="#fff"/>',
        f'<text x="44" y="67" font-size="{title_size:.2f}" font-weight="700">'
        f'{escape(board["name"])}</text>',
        f'<text x="46" y="100" font-size="19" fill="#51565c">{escape(board["revision"])}</text>',
        '<g transform="translate(1022 46)" fill="none" stroke="#c00" stroke-width="3" '
        'stroke-linecap="round"><rect x="5" y="5" width="24" height="24" rx="3"/>'
        '<path d="M10 0v5m7-5v5m7-5v5M10 29v5m7-5v5m7-5v5'
        'M0 10h5m-5 7h5m-5 7h5M29 10h5m-5 7h5m-5 7h5"/></g>',
        '<text x="1068" y="73" font-size="31" font-weight="700">Sitara</text>',
        '<path d="M1176 43v40" stroke="#b6b9be"/>',
        '<text x="1195" y="71" font-size="24">Board explorer</text>',
        '<path d="M44 125H1356" stroke="#c6c9cc"/>',
        '<defs><pattern id="guide-dots" width="18" height="18" patternUnits="userSpaceOnUse">'
        '<circle cx="9" cy="9" r=".85" fill="#c9cdd2"/></pattern></defs>',
        '<rect x="44" y="144" width="720" height="800" fill="#f7f8f9"/>',
        '<rect x="44" y="144" width="720" height="800" fill="url(#guide-dots)"/>',
        f'<image id="guide-photo" x="{left:.4f}" y="{top:.4f}" width="{w:.4f}" height="{h:.4f}" '
        f'href="{escape(photo_uri, quote=True)}"/>',
        '<text x="810" y="177" font-size="29" font-weight="700">Components'
        f'<tspan dx="12" font-size="22" fill="#686d74">{len(items)}</tspan></text>',
    ]
    for i, (item, (x, y)) in enumerate(zip(items, points)):
        number = f"{i+1:02d}"
        separation = min((dist((x, y), pt) for j, pt in enumerate(points) if j != i), default=100)
        r = min(19, .42 * separation)
        row = 191 + i * step
        center = row + step / 2
        name_size = _font_size(item["name"], 480, min(22, step * .4))
        sub_size = _font_size(item["category"], 480, min(17, step * .31))
        svg.extend([
            f'<g transform="translate({x:.4f} {y:.4f})">',
            f'<circle r="{r:.2f}" stroke="#fff" stroke-width="{min(2.5, r*.14):.2f}" fill="#c00"/>',
            f'<text y="{r*.34:.2f}" text-anchor="middle" font-size="{r*.96:.2f}" '
            f'font-weight="700" fill="#fff">{number}</text></g>',
            f'<path d="M810 {row:.2f}H1356" stroke="#dadde1"/>',
            f'<text x="814" y="{center+7:.2f}" fill="#c00" font-size="21" font-weight="700">{number}</text>',
            f'<text x="865" y="{center-2:.2f}" font-size="{name_size:.2f}" font-weight="700">'
            f'{escape(item["name"])}</text>',
            f'<text x="865" y="{center+sub_size+3:.2f}" font-size="{sub_size:.2f}" fill="#545960">'
            f'{escape(item["category"])}</text>',
        ])
    svg.append('</svg>')
    return ''.join(svg)
