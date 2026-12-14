# Web examples

[Web banners](#sitara-web-banners) · [Desktop wallpapers](#desktop-wallpapers) · [Demo thumbnails](#sitara-demo-thumbnails)

## Sitara web banners

These 2240 × 960 PNGs combine photographs of a BeagleBone Black Wireless 2 with separately generated studio backgrounds and Tux artwork. Each pair of terminals follows the angle of the board. The typeset sessions illustrate Linux on the Sitara AM6254 using simulated output. Open a PNG to see the lettering at full size, or edit the linked session to change the content.

### Processor detail

[![Two Linux terminals on the left with the AM6254 processor marking visible on the right](../../skills/sitara-web-banners/examples/closeup.png)](../../skills/sitara-web-banners/examples/closeup.png?raw=1)

[Edit the Linux session](../../skills/sitara-web-banners/assets/am625/closeup.json) · [Download the clean version](../../skills/sitara-web-banners/assets/am625/clean.png?raw=1)

[![The same processor close-up with an open red field for page copy](../../skills/sitara-web-banners/assets/am625/clean.png)](../../skills/sitara-web-banners/assets/am625/clean.png?raw=1)

### Industrial Linux

[![SocketCAN setup and four illustrative frames on the virtual vcan0 interface](../../skills/sitara-web-banners/examples/socketcan.png)](../../skills/sitara-web-banners/examples/socketcan.png?raw=1)

[Edit the SocketCAN session](../../skills/sitara-web-banners/assets/am625/socketcan.json) · [Open the board background](../../skills/sitara-web-banners/assets/am625/bench.png)

| Linux monitor and Tux | Linux and Python |
| --- | --- |
| [![A four-core htop monitor and shell above the board](../../skills/sitara-web-banners/examples/htop.png)](../../skills/sitara-web-banners/examples/htop.png?raw=1) | [![Linux and Python report CPU architecture and core count](../../skills/sitara-web-banners/examples/python.png)](../../skills/sitara-web-banners/examples/python.png?raw=1) |
| [Edit the htop session](../../skills/sitara-web-banners/assets/am625/htop.json) | [Edit the Python session](../../skills/sitara-web-banners/assets/am625/python.json) |

### Try a layout

From the repository root, use Python 3.11+ to create a self-contained HTML preview. Open `rendered/industrial.html` in a browser.

```sh
python3 skills/sitara-web-banners/scripts/render_banner.py \
  skills/sitara-web-banners/assets/am625/socketcan.json --output rendered/industrial.html
```

Both windows use the Linux style by default. Add `--desktop kde`, `--desktop gnome` or `--desktop xfce` to change the controls without changing the commands or angle.

![Four Linux desktop title bars with the same terminal command](../../skills/sitara-web-banners/examples/desktop-styles.png)

[Web banner skill](../../skills/sitara-web-banners/SKILL.md) · [Prepare a photo and edit the session](../../skills/sitara-web-banners/references/banners.md) · [Export a PNG](../../skills/sitara-web-banners/references/banners.md#render-a-png)

## Desktop wallpapers

[![A 16:9 desktop crop of the AM6254 with the chip lettering preserved](../../skills/sitara-wallpaper-generator/assets/am625-wallpaper.png)](../../skills/sitara-wallpaper-generator/assets/am625-wallpaper.png?raw=1)

The example shows a 1920 × 1080 preview. The 4K original uses a right-aligned crop of the clean composition. Repairs target isolated particles, a fine fiber and a small dusty area on the memory package. The chip markings remain in the photograph.

To try the [wallpaper skill](../../skills/sitara-wallpaper-generator/SKILL.md), start in the repository root with Node.js 22 or later. Use a full-resolution photo for 4K output.

```sh
skill=skills/sitara-wallpaper-generator
npm ci --prefix "$skill"
node "$skill/scripts/render_wallpaper.mjs" board.png \
  --scan rendered/spots.json --marks rendered/inspection.png --output rendered/framed.png
```

Review the marked photo and keep only confirmed particles in `rendered/spots.json`. Use the same source and crop to apply those repairs.

```sh
node "$skill/scripts/render_wallpaper.mjs" board.png \
  --spots rendered/spots.json --output rendered/wallpaper.png
```

## Sitara demo thumbnails

Give the generator a still from your video, the exact headline, and the topic. It uses the supplied presenter and equipment in the TI demo layout and exports a 1280 × 720 PNG and JPEG. [Thumbnail skill](../../skills/sitara-thumbnail-generator/SKILL.md) · [Prompt template](../../skills/sitara-thumbnail-generator/references/prompt-template.txt)

| Zephyr wireless connectivity | Secure boot |
| --- | --- |
| ![Zephyr wireless connectivity thumbnail](../../skills/sitara-thumbnail-generator/assets/reference.png) | ![Secure boot thumbnail](../../skills/sitara-thumbnail-generator/examples/secure-boot.png) |
| **TDA4 single SoC** | **Linux audio** |
| ![TDA4 single SoC thumbnail](../../skills/sitara-thumbnail-generator/examples/tda4-single-soc.png) | ![Linux audio thumbnail](../../skills/sitara-thumbnail-generator/examples/linux-audio.png) |
| **UI Toppings** | **EV charging** |
| ![UI Toppings thumbnail](../../skills/sitara-thumbnail-generator/examples/ui-toppings.png) | ![EV charging thumbnail](../../skills/sitara-thumbnail-generator/examples/ev-charging.png) |

The package includes the sources and layout notes for each example, plus the original Codex template. [Asset guide](../../skills/sitara-thumbnail-generator/references/asset-guide.md) · [Codex template](../../skills/sitara-thumbnail-generator/codex-template/artifact-template-ti-youtube-thumbnails/)
