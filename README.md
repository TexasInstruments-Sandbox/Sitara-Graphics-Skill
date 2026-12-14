# Sitara Graphics Skills

Create graphics for Texas Instruments Sitara board guides, software demos, web pages, desktop wallpapers, and videos. Each skill comes with its own instructions and reference assets.

<a name="boot-mode-dip-switch-instructions"></a>

| Hardware | Software | Web |
| --- | --- | --- |
| [![USB-C power and LED sequence on the TMDS62LEVM](examples/tmds62levm-led-check.gif)](examples/hardware/README.md#apply-power-and-check-the-leds)<br>[![TMDS62LEVM boot switches to enable UART backup](examples/tmds62levm-add-uart-backup.svg)](examples/hardware/README.md#boot-mode-dip-switch-instructions) | [![Linux and Zephyr consoles](examples/software/tmds62levm-terminal.svg)](examples/software/) | [![Sitara demo thumbnail](skills/sitara-thumbnail-generator/assets/reference.png)](examples/web/README.md#sitara-demo-thumbnails) |
| **[EVM graphics](skills/evm-graphics/SKILL.md)** draws boot switches, connectors, and LED states for a specific board revision. | **[Terminal graphics](skills/terminal-graphics/SKILL.md)** turns a transcript into a still or a typing animation, with one or two consoles. | The **[Web banners](skills/sitara-web-banners/SKILL.md)** skill pairs board photos with projected terminals. **[Sitara Thumbnail Generator](skills/sitara-thumbnail-generator/SKILL.md)** creates branded 1280 × 720 YouTube thumbnails. |
| [Boot switches](examples/hardware/README.md#boot-mode-dip-switch-instructions) · [Setup animations](examples/hardware/README.md#tmds62levm-setup-animations) | [Terminal examples](examples/software/) · [Play the animation](examples/software/tmds62levm-terminal-typing.gif) | [Banner gallery](examples/web/README.md#sitara-web-banners) · [Thumbnail gallery](examples/web/README.md#sitara-demo-thumbnails) · [Thumbnail prompt](skills/sitara-thumbnail-generator/references/prompt-template.txt) |

## Use a skill

```sh
git clone https://github.com/TexasInstruments-Sandbox/Sitara-Graphics-Skill.git
```

Copy the individual folder from `skills/` into your agent’s skills directory, or point your agent to the folder’s `SKILL.md`. Keep the scripts, assets, and references together. The hardware, terminal, and web banner galleries include commands you can run yourself. The thumbnail generator uses an image editor or generator that accepts reference images.

## Board explorer

The [Sitara Board Explorer skill](skills/sitara-board-explorer/SKILL.md) builds an offline HTML map of the main chips, connectors and controls. Switch between top and bottom photographs, search by designator or memory size and follow **Get started** to boot Linux. Printed guides use the same marker numbers on both sides.

[![AM62L Evaluation Module with U28 selected and the top and bottom controls visible](examples/hardware/tmds62levm-explorer.png)](examples/hardware/README.md#am62l-evaluation-module)

[Download the AM62L explorer](examples/hardware/tmds62levm-explorer.html?raw=1) · [Top guide](examples/hardware/tmds62levm-guide-top.svg) · [Bottom and setup guide](examples/hardware/tmds62levm-guide-bottom.svg)

[![BeagleBone Black Wireless 2 explorer with the AM6254 processor selected and its actual package marking visible](examples/hardware/bbbw2-explorer.png)](examples/hardware/README.md#board-explorer)

[Download the BeagleBone explorer](examples/hardware/bbbw2-explorer.html?raw=1) · [Printable SVG guide](examples/hardware/bbbw2-guide.svg) · [Map another board](skills/sitara-board-explorer/references/authoring.md)

## Product photography

Turn board photographs into transparent PNGs with the [Sitara Product Photography skill](skills/sitara-product-photography/SKILL.md). These three finishes use the same BeagleBone Black Wireless 2 photograph, crop and transparency.

| Natural | Even lighting | Marketing contrast |
| :---: | :---: | :---: |
| [![USB-side view with the original exposure](skills/sitara-product-photography/assets/usb.png)](skills/sitara-product-photography/assets/usb.png) | [![Gentle fill on dark areas of the board](examples/hardware/photos/usb-even.png)](examples/hardware/photos/usb-even.png) | [![Deeper blacks and brighter connector highlights](examples/hardware/photos/usb-marketing.png)](examples/hardware/photos/usb-marketing.png) |

[View the other angles](examples/hardware/README.md#product-photography) · [Prepare a mask](skills/sitara-product-photography/references/photography.md#choose-a-source-and-a-mask) · [Inspect and remove dust](skills/sitara-product-photography/references/photography.md#review-and-repair)

## Sitara web banners

[![Two simulated Linux terminals tilted to match the Sitara AM6254 processor on the BeagleBone Black Wireless 2](skills/sitara-web-banners/examples/closeup.png)](examples/web/README.md#sitara-web-banners)

[Browse five banner designs](examples/web/README.md#sitara-web-banners) · [Open the clean background](skills/sitara-web-banners/assets/am625/clean.png) · [Render your own session](skills/sitara-web-banners/references/banners.md)

### Linux terminal styles

The [terminal graphics](skills/terminal-graphics/SKILL.md) and [web banner](skills/sitara-web-banners/SKILL.md) skills share a Linux default with window controls on the right. Keep the transcript and switch desktops with `--desktop kde`, `--desktop gnome`, or `--desktop xfce`.

[![Linux, KDE Plasma, GNOME and Xfce window controls](skills/sitara-web-banners/examples/desktop-styles.png)](examples/software/README.md#desktop-styles)

## Desktop wallpapers

The [Sitara Wallpaper Generator](skills/sitara-wallpaper-generator/SKILL.md) crops a board photo to a desktop resolution and removes isolated dust. Review candidate spots before retouching fine lettering, solder joints and traces. The default output is a 3840 × 2160 PNG.

[![A clean Sitara AM6254 close-up with space for desktop icons on the left](skills/sitara-wallpaper-generator/assets/am625-wallpaper.png)](examples/web/README.md#desktop-wallpapers)

## Animated examples

### Connect Ethernet and power

[![An Ethernet cable seats in the lower RJ45 socket on the TMDS62LEVM, followed by USB-C power.](examples/tmds62levm-connections.gif)](examples/tmds62levm-connections.gif?raw=1)

### Connect an HDMI display and keyboard

[![HDMI and USB keyboard cables connect to the TMDS62LEVM before power is applied.](examples/tmds62levm-hdmi-keyboard.gif)](examples/tmds62levm-hdmi-keyboard.gif?raw=1)

### Follow a Linux and Zephyr console session

[![Commands are typed in a simulated Linux terminal beside a Zephyr console showing heartbeat messages.](examples/software/tmds62levm-terminal-typing.gif)](examples/software/tmds62levm-terminal-typing.gif?raw=1)
