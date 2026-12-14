# Hardware examples

## Board explorer

### AM62L Evaluation Module

[![Top of the TMDS62LEVM with the processor selected](tmds62levm-explorer.png)](tmds62levm-explorer.html?raw=1)

**[Download the two-sided AM62L explorer](tmds62levm-explorer.html?raw=1)** and open it in a browser. Choose **Get started** for a Linux microSD boot walkthrough. Search `U29` for LPDDR4 or `32 GB` for eMMC. Choose the J9 Ethernet jack and follow its link to the U87 PHY underneath. Search `J23` to locate the display connector. **Print guide** includes both faces and a setup checklist.

[Top SVG](tmds62levm-guide-top.svg) · [Bottom SVG](tmds62levm-guide-bottom.svg) · [Editable map](../../skills/sitara-board-explorer/assets/tmds62levm/board.json) · [TI photographs, design files and verification notes](../../skills/sitara-board-explorer/assets/tmds62levm/SOURCES.md)

To rebuild the example from the repository root, use Python 3.11 or later.

```sh
skill=skills/sitara-board-explorer
map="$skill/assets/tmds62levm/board.json"
python3 "$skill/scripts/render_explorer.py" "$map" --check
python3 "$skill/scripts/render_explorer.py" "$map" --output rendered/tmds62levm-explorer.html
python3 "$skill/scripts/render_explorer.py" "$map" --side top --output rendered/tmds62levm-guide-top.svg
python3 "$skill/scripts/render_explorer.py" "$map" --side bottom --output rendered/tmds62levm-guide-bottom.svg
```

### BeagleBone Black Wireless 2

The BeagleBone Black Wireless 2 example identifies 12 components in the [overhead photograph](../../skills/sitara-board-explorer/assets/bbbw2/board.png). The [source notes](../../skills/sitara-board-explorer/assets/bbbw2/SOURCES.md) distinguish visible features of this sample from manufacturer specifications. The PCB revision is unconfirmed.

[![Interactive map of the BeagleBone Black Wireless 2 with the Sitara processor selected](bbbw2-explorer.png)](bbbw2-explorer.html?raw=1)

**[Download the explorer](bbbw2-explorer.html?raw=1)** and open the saved HTML file in a browser. GitHub shows the source or download page. The map and close-ups work offline. Search for `UART` to find the serial header, or select the Ethernet jack and follow its link to the PHY. Use **Hide markers** for an unobstructed view. **Print guide** always includes the full legend.

[Printable SVG](bbbw2-guide.svg) · [Editable map](../../skills/sitara-board-explorer/assets/bbbw2/board.json) · [Calibrate a new photograph](../../skills/sitara-board-explorer/references/authoring.md)

To rebuild both files from the repository root, use Python 3.11 or later.

```sh
skill=skills/sitara-board-explorer
map="$skill/assets/bbbw2/board.json"
python3 "$skill/scripts/render_explorer.py" "$map" --check
python3 "$skill/scripts/render_explorer.py" "$map" --output rendered/explorer.html
python3 "$skill/scripts/render_explorer.py" "$map" --output rendered/guide.svg
```

## Product photography

These transparent PNGs show a BeagleBone Black Wireless 2 with a Sitara AM6254. Each angle comes from a different photograph. The examples are reduced previews of the retouched board. Keep the original full-resolution photographs for production.

| Overhead | Ethernet side | USB side | Low angle |
| :---: | :---: | :---: | :---: |
| [<img src="photos/overhead.png" alt="Overhead view with all four mounting holes" height="170">](photos/overhead.png) | [![Ethernet and power facing the camera](photos/ethernet.png)](photos/ethernet.png) | [![USB connector and processor in a three-quarter view](../../skills/sitara-product-photography/assets/usb.png)](../../skills/sitara-product-photography/assets/usb.png) | [![Low view of the USB shield and headers](photos/low.png)](photos/low.png) |

To compare finishes, start in the repository root with Node.js 22 or later. The example input is already isolated and retouched. The first command after installation creates a full-size dust inspection and a light and dark background check. The second exports all three finishes without changing any suspected specks.

```sh
cd skills/sitara-product-photography
npm ci
node scripts/render_product.mjs assets/usb.png --scan inspection
node scripts/render_product.mjs assets/usb.png --look all --output products
```

| Natural | Even lighting | Marketing contrast |
| :---: | :---: | :---: |
| [![Natural connector finish](../../skills/sitara-product-photography/assets/usb.png)](../../skills/sitara-product-photography/assets/usb.png) | [![More visible detail in the shadows](photos/usb-even.png)](photos/usb-even.png) | [![Black PCB with stronger contrast](photos/usb-marketing.png)](photos/usb-marketing.png) |

[Product photography skill](../../skills/sitara-product-photography/SKILL.md) · [Remove a backdrop, review dust and export details](../../skills/sitara-product-photography/references/photography.md)

## Boot-mode DIP switch instructions

Generate editable SVG diagrams and Markdown ON/OFF checklists. Each diagram preserves the board revision’s bank sizes, switch order, package orientation and printed `ON` markings.

On the TMDS62LEVM, microSD is the primary boot device. **SW3.1 OFF, SW2.4 ON and SW2.3 ON** encode `011`, which tells the boot ROM to try UART if microSD boot fails. [TI boot selection tables](https://www.ti.com/lit/ug/sprujg8b/sprujg8b.pdf#page=12)

| Full switch reference | Primary and backup switches |
| --- | --- |
| ![All 16 TMDS62LEVM switches and their functions](../tmds62levm-microsd-boot.svg) | ![Only SW2.3 and SW2.4 highlighted toward ON](../tmds62levm-add-uart-backup.svg) |
| Shows what each switch does and how to set it. | From [TI’s microSD preset with backup disabled](https://software-dl.ti.com/zephyr-sdk/esd/AM62L/01_00_00_02/exports/ti-zephyr/am62l/getting_started/am62l/board_setup.html#sd-card-boot-mode), power off and turn **SW2.3 and SW2.4 ON**. Gray switches stay in place. |

Run from the repository root with Python 3.11 or later. The first command renders the full reference and [all seven primary/backup selector positions](../tmds62levm-microsd-selectors.svg). The second shows only the selector positions that change from the named preset.

```sh
skill=skills/evm-graphics
board="$skill/assets/tmds62levm/boot-switches.json"
python3 "$skill/scripts/render_boot_switches.py" "$board" \
  --output rendered/boot-switches --only microsd-uart
python3 "$skill/scripts/render_boot_switches.py" "$board" \
  --output rendered/boot-switches --only microsd-uart --view selectors --from-mode microsd-no-backup
```

Use `--sheet` to stack presets in one diagram, as in the [SK-AM62 Rev E2 microSD and No Boot example](../sk-am62-e2-boot-modes.svg). The [boot-mode workflow](../../skills/evm-graphics/references/boot-switches.md) covers source verification and adding a board layout.

## TMDS62LEVM setup animations

These are the animations from the Texas Instruments Out of Box Installer board guide. The upper USB-C socket, J17, is the power input used in all four sequences. The gallery images play once. [TOBI project](https://github.com/TexasInstruments/TOBI) · [board artwork, dimensions and hardware references](../../skills/evm-graphics/assets/tmds62levm/SOURCES.md)

### Apply power and check the LEDs

The overview and enlarged socket show the same plug entering J17. LD8 lights as power arrives, followed by LD5 after negotiation and LD6 for board power good. LD9 blinks once Linux enables the heartbeat. Its cadence is illustrative.

![A powered cable seats in J17. LD8, LD5 and LD6 light in sequence and stay on while LD9 blinks.](../tmds62levm-led-check.gif)

### Connect Ethernet and power

Connect Ethernet to the lower RJ45 socket, J9, then plug the powered USB-C cable into J17.

![A blue Ethernet plug enters J9 on the right. A USB-C power lead enters J17 on the left and the board LEDs light.](../tmds62levm-connections.gif)

### Use an HDMI display and keyboard

Connect the display to HDMI J13 and the keyboard to USB-A J15, then power the board.

![An HDMI plug enters J13 on the left, a keyboard connects to J15 on the right, and a powered cable enters J17.](../tmds62levm-hdmi-keyboard.gif)

### Use a USB serial console

Connect a data cable to J7 UART. Open the first FTDI channel with 115200 baud, 8 data bits, no parity, one stop bit and flow control off. The powered J17 cable goes in last.

![The host data cable enters J7 UART, the serial settings appear, then J17 power is connected and the LEDs light.](../tmds62levm-usb-serial.gif)

## Reproduce the examples

From a clone of this repository, use Python 3.11 or later. The project bundles the original source photograph, indicator symbols and editable scenes. Installing the dependencies and Chromium requires network access. Rendering uses local assets.

```sh
python3 -m venv .venv
. .venv/bin/activate
skill=skills/evm-graphics
python -m pip install -r "$skill/scripts/requirements.txt"
python -m playwright install chromium
python "$skill/scripts/render.py" "$skill/assets/tmds62levm/scenes.json" --output rendered
```

The command writes four 1000 × 640 GIFs at 25 fps, their final-frame PNG posters and a static J19 power detail. To render only the troubleshooting animation, add `--only led-check`. For an existing Chromium installation, pass `--chrome /path/to/chromium`.

To inspect the encoded GIF before and after the powered plug seats, extract a filmstrip of the J17 close-up:

```sh
python "$skill/scripts/filmstrip.py" rendered/tmds62levm-led-check.gif \
  --at 0 1.4 2.64 2.8 3.8 --crop 500 75 785 245 --output rendered/j17-inspection.png
```

The [skill instructions](../../skills/evm-graphics/SKILL.md) explain how to calibrate a different photograph, prepare its manifest, register hardware callouts and validate a moving connector or small blinking LED.

## Credits

The board photograph is from the [Texas Instruments TMDS62LEVM product gallery](https://www.ti.com/tool/TMDS62LEVM). The example scenes, gallery GIFs and the basis for the renderer’s encoder come from [Texas Instruments TOBI](https://github.com/TexasInstruments/TOBI), with its [upstream license](../../skills/evm-graphics/assets/tmds62levm/TOBI-LICENSE) preserved alongside the imported material. See also the [repository license](../../LICENSE).
