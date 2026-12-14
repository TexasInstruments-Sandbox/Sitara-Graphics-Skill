# Board photography and terminal layouts

Select one reference for the intended page. Each PNG opens at 2240 × 960. The corresponding scene contains editable text, including the spaces in command output.

| Reference | Scene | Composition |
| --- | --- | --- |
| [Linux monitor and Tux](../examples/htop.png) | [htop.json](../assets/am625/htop.json) | Set the wide process table above the board, with a smaller shell in front. Reserve the dark left edge for the page heading. |
| [Processor detail](../examples/closeup.png) | [closeup.json](../assets/am625/closeup.json) | Move both terminals left. Follow the package edge at −12° and keep the Sitara marking clear. |
| [Clean close-up](../assets/am625/clean.png) | Same scene with `--clean` | Use the uninterrupted red field for live copy or a tighter responsive crop. |
| [Linux and Python](../examples/python.png) | [python.json](../assets/am625/python.json) | Pair a shell and an interpreter beside a three-quarter board view. |
| [Industrial Linux](../examples/socketcan.png) | [socketcan.json](../assets/am625/socketcan.json) | Put the interface setup behind a short, aligned trace. Keep the Ethernet and power connectors visible. |

## Prepare a new photograph

Use the supplied hardware at its original aspect ratio. On a transparent cutout, check the header holes, metal edges and any fine pins over both dark and red backgrounds. Retain the dark solder mask while keeping separation between the board and black packages. If a marking is unclear, use another exposure of that board or leave it soft.

Place the board predominantly on the right. For an oblique view, use a soft contact shadow and restrained colored reflections on the hardware. For a top view, let a red studio background fill the left side. Keep any added texture, glow or defocused lights away from the type. If generating a backdrop, generate it separately, without hardware or lettering.

Keep the resulting clean board composition as a local PNG. The renderer expects a finished 7:3 image. Compose other aspect ratios separately with the same layer order to avoid stretching the PCB. Use [clean.png](../assets/am625/clean.png), [lab.png](../assets/am625/lab.png) or [bench.png](../assets/am625/bench.png) to try the layouts before preparing another board.

## Desktop controls

![Linux, KDE Plasma, GNOME and Xfce terminal title bars](../examples/desktop-styles.png)

The default Linux header has a terminal icon on the left and three monochrome window controls on the right. Use `--desktop kde` for a Plasma-style blue accent and chevrons, `--desktop gnome` for a header with new tab, search, menu and close actions, or `--desktop xfce` for compact beveled buttons. These are illustrative themes. The desktop choice changes only the window framing and applies to both panes.

Save the choice in the scene as a top-level `"desktop": "gnome"` alongside `layout`, or override it on the command line.

```sh
python3 scripts/render_banner.py assets/am625/socketcan.json --desktop kde --output rendered/kde.html
```

## Edit the session

Duplicate a scene JSON and its background into your work folder. Set `background` to the adjacent PNG filename, or override it with `--background`. Choose the `layout` from the table using its scene name without the extension. Change `description` to match the new content. Put the larger window first in `panels`. Omit the second panel for a single terminal.

```json
{
  "background": "clean.png",
  "layout": "closeup",
  "angle": -12,
  "description": "Illustrative Linux shell on the AM6254 board.",
  "panels": [{
    "title": "Linux",
    "lines": [
      {"prompt": "root@am625:~# ", "command": "uname -sm"},
      {"output": "Linux aarch64"},
      {"prompt": "root@am625:~# ", "command": ""}
    ]
  }]
}
```

- Each row contains either `output` or both `prompt` and `command`. Use an empty command for a cursor. Supply printable text without ANSI sequences. The renderer displays the transcript literally and runs no commands.
- Set `angle` in clockwise degrees, or pass `--angle` to override it for both windows. Set optional integer `x` and `y` on either panel to move its top-left corner on the 1960 × 840 design grid. Check overlaps again after moving windows.
- For an existing plain-text terminal scene containing only `panels`, pass both `--layout` and `--background`. Use a few relevant rows and keep table columns aligned. If a transcript is too long, split it across graphics or select an excerpt with the user's meaning intact.

The examples use simulated sessions. The pictured AM6254 is a quad Cortex-A53 variant of [TI's AM625 family](https://www.ti.com/product/AM625). Check the actual part and running system before reusing the core count. The [SocketCAN](https://docs.kernel.org/networking/can.html#the-virtual-can-driver-vcan) example uses a virtual interface, with four illustrative frames from a separate producer. It makes no claim about a physical CAN connection on this board.

## Render a PNG

Run from this skill folder with Python 3.11+ in a virtual environment. Install the PNG renderer once.

```sh
python3 -m pip install -r scripts/requirements.txt
python3 -m playwright install chromium
```

An existing Chrome or Chromium executable also works. Skip the browser download and pass `--chrome /path/to/chrome` on PNG renders. HTML previews and native-size clean copies use only the Python standard library.

```sh
python3 scripts/render_banner.py assets/am625/socketcan.json --output rendered/industrial.png
python3 scripts/render_banner.py assets/am625/closeup.json --clean --output rendered/clean.png
```

With your own 5880 × 2520 background and edited session, render the master at native size and the web copy at the smaller width.

```sh
python3 scripts/render_banner.py session.json --background board.png --output rendered/master.png
python3 scripts/render_banner.py session.json --background board.png --width 2240 --output rendered/web.png
```

Widths must be multiples of seven. The HTML preview embeds its background and scales to the viewport. The browser typesets new renders with local monospace fonts. The gallery PNGs retain the original art direction, so font metrics, projection and glow can differ slightly. A clean export at source size copies the background byte for byte, including any metadata.
