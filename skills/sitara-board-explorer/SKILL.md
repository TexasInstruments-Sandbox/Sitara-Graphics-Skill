---
name: sitara-board-explorer
description: Turn a Sitara or other embedded board photograph into an interactive component explorer, labeled board map or printable identification guide. Use for clickable hotspots, component close-ups, searchable connector directories and links to hardware documentation.
---

# Sitara Board Explorer

Use the actual board photograph and a revision-specific component list. Deliver a self-contained HTML explorer for interaction and a matching SVG guide for documentation unless the user wants only one format. Both use the same numbered points and image. Python 3.11+ and its standard library are sufficient.

## Try the supplied example

Run from this skill folder. Open the HTML locally in a browser. Click a marker or a row to see the part and its unmarked close-up. Search by name, category or alias. Use the arrow keys on a focused row or marker to step through the results. Zoom in to inspect the selected area and drag to pan. The print button produces a landscape identification sheet.

```sh
python3 scripts/render_explorer.py assets/bbbw2/board.json --output demo/explorer.html
python3 scripts/render_explorer.py assets/bbbw2/board.json --output demo/guide.svg
```

The [sample map](assets/bbbw2/board.json) covers a photographed BeagleBone Black Wireless 2. Read the [source notes](assets/bbbw2/SOURCES.md) before adapting its technical content.

## Map a new board

1. **Identify the hardware.** Record the exact model, PCB revision when known, visible face and orientation. Use a sharp, final PNG with enough resolution to read package markings. Keep it beside its JSON. An alternate angle or changed crop needs its own calibration.
2. **Establish what is known.** Verify printed labels against the photographed unit. Check technical statements against matching hardware documentation. Distinguish processor capabilities from features wired on the board. If a revision remains unknown, say so and omit unverified pinouts, electrical ratings, boot sequences and LED behavior.
3. **Place the markers.** Use the [coordinate picker and manifest guide](references/authoring.md) to locate each component and choose its close-up. Put the most useful component first. The photo and all close-ups must remain free of generated markings. Use concise names and link each item to relevant documentation when available.
4. **Render and inspect.** Check the manifest with `--check` and then export to new paths. Verify the numbered dots against the photograph and printed legend. Test search, arrow navigation, a component fragment link, zoom and marker visibility. Check a phone-sized view and print preview. If markers overlap or hide each other, use a separate detail map for that cluster.
5. **Hand off the files.** Provide the HTML and SVG plus the editable manifest and PNG when useful. Both rendered files contain the photograph. Publish only the intended image and public technical notes. The map works offline. Opening external documentation requires a connection.
