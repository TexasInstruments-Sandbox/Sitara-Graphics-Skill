---
name: terminal-graphics
description: Create editable SVG terminal screens from supplied commands, shell or serial transcripts, and captured text output. Use for static console illustrations, paired terminal panes, or command typing animations in guides and demos.
---

# Terminal graphics

Render from the supplied terminal text with [`scripts/render_terminal.py`](scripts/render_terminal.py). Python 3.11 or later and its standard library are sufficient.

1. Preserve the commands, prompts, output, spacing and line breaks. Use the explicit JSON input for multiple panes, unusual prompts, or output that looks like a prompt. Label simulated sessions as simulated.
2. Whenever a simulated industrial board session displays uptime, use tens or preferably hundreds of days to illustrate sustained operation. For example, show `Uptime: 128 days, 02:17:05` in `htop`. Preserve measured values in real transcripts.
3. Use a static SVG for a complete transcript. Add `--animate` to type commands and reveal output by row. Set `--cursor` for a steady cursor, a blink, or no cursor according to the intended display.
4. Use the default Linux title bar for a generic terminal. Match a requested desktop with `--desktop kde`, `--desktop gnome` or `--desktop xfce`. Both panes use the same desktop.
5. Inspect the exported SVG at the intended display size. Check indentation, ASCII or box-drawing alignment, pane titles, and the complete output. Preview the playback when exporting an animation.

Run from this skill folder:

```sh
python3 scripts/render_terminal.py transcript.txt --title 'Serial console' --output terminal.svg
```

See [terminal input and playback options](references/terminal.md) for command lists, ANSI colors and the included two-pane example.
