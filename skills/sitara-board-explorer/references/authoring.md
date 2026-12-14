# Author a board map

## Calibrate the photograph

Place the final, correctly oriented PNG in a new folder. The file is embedded intact, including any metadata, so prepare a shareable copy first. The full canvas, including transparent margins, defines the coordinate system.

```sh
python3 scripts/render_explorer.py my-board/top.png --locate --output my-board/measure.html
```

Open the measurement page in a browser. Click the component center and adjust with the arrow keys. Shift moves ten pixels. The slider sets the width of the detail photograph. Select the text fields to copy the image properties and each measured point into the JSON. The picker writes nothing back to the source.

## Edit a manifest

Start from [the single-face example](../assets/bbbw2/board.json) or [the two-sided TMDS62LEVM](../assets/tmds62levm/board.json). Replace the images, lists and development instructions for a new model. Label key chips, user-facing connectors, headers, switches and buttons. Omit supporting circuitry such as ESD protection, signal routing switches and power regulation. A marker should help someone identify a major device or perform a task.

| Field | Meaning |
| --- | --- |
| `name`, `revision` | Board name and revision or a short note that the revision is unknown. Maximum 46 and 56 characters respectively. |
| `image` | Use the picker's `file`, `width`, `height` and `sha256`. Add `alt` with the orientation and physical landmarks. The file must be a neighboring PNG. |
| `image.frame` | Optional rectangle with integer `x`, `y`, `width` and `height`. Use it to omit blank margins. Keep all points in original image coordinates and inside the frame. |
| `components` | An ordered list of 1–20 items. Choose only useful locations. The order sets the marker numbers everywhere. |
| `bottom` | Optional object containing its own `image` and `components`. Calibrate the actual underside PNG separately. Use an empty array for a bare underside. Omit the object if no usable photo exists. |
| `start` | Optional list of 1–8 setup steps shared by both sides. See below. |
| `id` | Stable unique ID starting with a lowercase letter, followed by lowercase letters, digits or hyphens. A link such as `explorer.html#usb-host` selects that part. |
| `name`, `category`, `description` | Short display label, role and a factual description. Maximum 28, 26 and 420 characters respectively. The first two appear in print. |
| `x`, `y`, `detailWidth` | Whole source pixels. The origin is the top left. Choose a width that shows the component with its identifying mark. The detail has a 1.32 to 1 aspect ratio. |
| `detailX`, `detailY` | Optional pair. Center a detail on another part of the same component, such as the printed name at the end of a long connector. |
| `keywords` | Optional search aliases, such as a chip marking, UART or RJ45. Up to 160 characters. |
| `designator` | Optional reference printed on the board, up to 30 characters. Use `J7` or a group like `U34 / U35`. Enter all members of ranges in `keywords`. |
| `spec`, `partNumber` | Optional specification up to 62 characters and verified part number up to 64. The printed legend uses the specification in place of the category. |
| `command` | Optional read-only Linux check up to 120 characters. Rendered as text, never executed. Check the utility and device path against the intended image. |
| `links` | Optional list of up to four documentation entries with `label` and an absolute HTTPS `url`. Check that each destination supports the claim. |
| `related` | Optional ID of another component on either side. IDs must be unique across both sides. The explorer flips automatically when needed. |

## Help someone bring up the board

For each `start` step, supply a short `title` (64 characters) and `description` (420 characters). Optional `component` selects a marker by ID and `links` uses the same format as a component. Include the exact board SDK, image, boot settings, console parameters, power connector and a non-destructive way to verify success. Avoid unverified defaults. State when flashing will erase a card.

Give every step a `brief` of up to 72 characters to include a checklist on the last printed page when there is room. The first link becomes the clickable heading. Check that shortened instructions still preserve essential conditions such as powering off before changing switches.

One entry from the sample, shortened for clarity, looks like this.

```json
{
  "id": "ethernet-phy",
  "name": "Ethernet PHY",
  "category": "Networking",
  "description": "The DP83867IR sits immediately below the Ethernet jack.",
  "keywords": "DP83867IR",
  "x": 725, "y": 676, "detailWidth": 313,
  "links": [{"label": "DP83867IR product page", "url": "https://www.ti.com/product/DP83867IR"}]
}
```

## Verify and export

```sh
python3 scripts/render_explorer.py my-board/board.json --check
python3 scripts/render_explorer.py my-board/board.json --output my-board/explorer.html
python3 scripts/render_explorer.py my-board/board.json --output my-board/guide.svg
# For a two-sided map, also export the reverse.
python3 scripts/render_explorer.py my-board/board.json --side bottom --output my-board/bottom.svg
```

The checker validates photo identity, dimensions, coordinates, required fields, link syntax and references. Compare every marker and close-up with the source and open each link. After a photo replacement, measure again before recording the new hash. Keep the processor variant consistent with the photographed revision. Cross-check capacities against installed part numbers. A 1 Gbit flash device holds 128 MiB.

HTML always embeds all available sides. The SVG export defaults to the top and `--side` applies only to SVG. Check that search finds reference designators, part numbers and capacities across both sides. Test a direct fragment such as `#dsi` and follow a cross-side link back. Check that the selected part stays visible when zoomed. A static guide appears if JavaScript is unavailable. For a PDF, use **Print guide**, select landscape and turn off browser headers and footers. Print includes every side even when filtered. Bottom numbers continue from the top.

In a GitHub README, link to the standalone HTML for download and show a PNG preview or the static guide. To embed the interactive map on a documentation site, serve the HTML with the correct MIME type and link to a component by its ID. Check the site's content policy for inline scripts and embedded PNGs.
