# Software examples

## Terminal screens

Save the prompts and output in `transcript.txt`. Run this from the repository root with Python 3.11 or later to create an editable SVG.

```sh
python3 skills/terminal-graphics/scripts/render_terminal.py transcript.txt \
  --title 'Serial console' --output rendered/console.svg
```

Add `--animate --cursor blink` for typed commands, or use `--format commands` if you have only command lines. For paired consoles, supply a title and rows for each pane. [Input formats and options](../../skills/terminal-graphics/references/terminal.md)

![Simulated TMDS62LEVM Linux serial console and Zephyr log side by side](tmds62levm-terminal.svg)

[Play the typing animation](tmds62levm-terminal-typing.gif) · [Animated SVG](tmds62levm-terminal-typing.svg) · [Editable session](../../skills/terminal-graphics/assets/tmds62levm/terminal-session.json)

## Desktop styles

The default Linux title bar has right-aligned controls. Choose a desktop for a single terminal, paired consoles, or an animation. You can save the style in a JSON session using the optional `desktop` field.

| KDE Plasma | GNOME | Xfce |
| --- | --- | --- |
| [![Plasma-style console pair with blue accents and chevrons](terminal-kde.svg)](terminal-kde.svg) | [![GNOME-style consoles with a search button, menu and close button](terminal-gnome.svg)](terminal-gnome.svg) | [![Xfce-style consoles with beveled controls](terminal-xfce.svg)](terminal-xfce.svg) |

```sh
skill=skills/terminal-graphics
python3 "$skill/scripts/render_terminal.py" "$skill/assets/tmds62levm/terminal-session.json" \
  --desktop gnome --animate --cursor blink --output rendered/gnome-typing.svg
```

[Compare title bars](../../skills/sitara-web-banners/examples/desktop-styles.png) · [Terminal options](../../skills/terminal-graphics/references/terminal.md#desktop-style)
