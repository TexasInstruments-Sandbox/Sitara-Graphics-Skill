---
name: sitara-web-banners
description: Create wide TI Sitara web hero banners and landing-page graphics from board photography. Use for clean product backgrounds or projected Linux terminal windows with readable commands, including industrial embedded Linux examples.
---

# Sitara web banners

Start with the page placement, the actual board photo and the technical story. Choose a [composition and rendering recipe](references/banners.md) to match the camera angle. The bundled examples show a BeagleBone Black Wireless 2 with a Sitara AM6254. Use the target board and its own software details for new work.

1. **Keep the hardware photographic.** Preserve connector shapes, silkscreen, processor markings and orientation. Composite the supplied cutout over a red or charcoal background. Keep the processor in focus and leave space for live page copy. Save the clean composition before adding overlays.
2. **Typeset the session.** Keep the user's commands, output, spacing and case. Use a short excerpt if the page needs larger type. When illustrating a session, check the specific processor, core count, architecture and interface names. Identify simulated output in the caption. Use version-independent commands such as `uname -sm` unless a specific release matters.
3. **Show sustained operation.** Whenever a simulated industrial board session displays uptime, use tens or preferably hundreds of days, as in `Uptime: 128 days, 02:17:05`. Keep the same uptime across desktop variants. Preserve measured values in real captures.
4. **Match the projection.** Align both title bars with one board edge. On an overhead view, rotate both panels with the PCB. On a three-quarter view, keep the sides nearly vertical. Offset the smaller window so its overlap clears the text behind it. Leave the chip marking and relevant connectors visible. Use the default Linux controls or [choose KDE Plasma, GNOME or Xfce](references/banners.md#desktop-controls) for both terminals.
5. **Review the exported PNGs.** Check every row at page width, including the last prompt, plus board lettering at full resolution. Check the intended crop with the page headline in place. For narrow screens, consider the clean variant with separate live copy.

Preview an editable example from this skill folder with Python 3.11+.

```sh
python3 scripts/render_banner.py assets/am625/closeup.json --output rendered/preview.html
```

The [rendering guide](references/banners.md#render-a-png) covers PNG export, alternate backgrounds and editable sessions. The examples use 7:3 framing with 2240 × 960 web PNGs. Use a full-resolution source for a 5880 × 2520 master. Match the requested page dimensions when they differ.
