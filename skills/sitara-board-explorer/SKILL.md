---
name: sitara-board-explorer
description: Build an interactive Sitara or embedded board explorer from top and optional bottom photographs. Use for clickable component maps, searchable reference designators, hardware close-ups, first-boot instructions with developer links, and printable identification guides.
---

# Sitara Board Explorer

Make it easy to find a connector, identify a key device and start developing. Use the actual board photographs and revision-specific evidence. Deliver a single offline HTML explorer plus a printable SVG for each available side unless the user asks for a different format. Python 3.11+ and its standard library are sufficient.

## Choose what to label

- Include the processor, main memory, storage, important interface chips and hardware the developer plugs into, sets or presses. Prioritize the serial console, power input, boot controls, display, network jacks, expansion headers and debug connections. Group adjacent switch banks and paired flash devices when separate markers would collide.
- Leave out ESD protection, level shifters, multiplexers, rail monitors, auxiliary EEPROMs, regulators, passives, test pads and unpopulated footprints. Include a supporting chip only when the user specifically needs it. A board explorer is a selective guide. A schematic or BOM link covers the rest.
- Show the printed designator, part number when confirmed, useful capacity or bus information and a practical next step. For example, connect each Ethernet jack to its corresponding PHY on the other side. Link to the relevant SDK, pin table, device-tree node or example. Use read-only Linux checks when useful.
- Use both faces whenever matching photos are available. Calibrate each independently. Never mirror a top image to invent an underside. With only one usable face, omit the other side and its controls. If a face has no developer-facing devices, keep its photograph available without inventing markers.

## Try the supplied examples

Run from this skill folder. Choose new output paths for each build.

```sh
map=assets/tmds62levm/board.json
python3 scripts/render_explorer.py "$map" --check
python3 scripts/render_explorer.py "$map" --output demo/evm.html
python3 scripts/render_explorer.py "$map" --side top --output demo/top.svg
python3 scripts/render_explorer.py "$map" --side bottom --output demo/bottom.svg
python3 scripts/render_explorer.py assets/bbbw2/board.json --output demo/bbbw2.html
```

The [AM62L evaluation module](assets/tmds62levm/SOURCES.md) has two sides. Try `J23`, `U29`, `32 GB` or **Get started**. On the [BeagleBone Black Wireless 2](assets/bbbw2/SOURCES.md) the one available photograph opens directly. Select a marker or row to see a close-up. Use arrow keys on a focused marker or row to step through results. Zoom and drag to pan. **Print guide** includes all available sides.

## Map a new board

1. Identify the model, PCB revision, visible faces and orientation. Compare silkscreen with the matching schematic, assembly drawings, placement data and BOM. Distinguish installed devices from processor capabilities. Record evidence, conflicting references and any uncertainty in a source note. Omit claims about unverified wiring, ratings or boot sequences.
2. Follow the [coordinate picker and manifest guide](references/authoring.md) on each final PNG. Put the most useful device first on each face. Use original pixels for every close-up and keep all overlays separate. Record memory sizes with correct units, including the distinction between bits and bytes.
3. Add board-specific setup steps when verified. Include the image or SDK, boot medium, switch settings, console port, power sequence and a first success check. Link directly to the relevant instructions. Avoid hard-coded Linux interface names and kernel versions.
4. Run `--check`, render and inspect. Verify each point and close-up against its photograph. Check designator search, cross-side links, direct component URLs, keyboard navigation, zoom, marker visibility and phone layouts. Verify the print legend and numbering for each side. Simplify crowded areas.
5. Hand off the HTML, one SVG per side and any requested PDF or editable sources. HTML and SVG embed the photographs. The map works offline. External documentation needs a connection.
