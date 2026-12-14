# Author a board map

## Calibrate the photograph

Place the final, correctly oriented PNG in a new folder. The file is embedded intact, including any metadata, so prepare a shareable copy first. The full canvas, including transparent margins, defines the coordinate system.

```sh
python3 scripts/render_explorer.py my-board/top.png --locate --output my-board/measure.html
```

Open the measurement page in a browser. Click the component center and adjust with the arrow keys. Shift moves ten pixels. The slider sets the width of the detail photograph. Select the text fields to copy the image properties and each measured point into the JSON. The picker writes nothing back to the source.

## Edit a manifest

Start from [board.json](../assets/bbbw2/board.json). For a new model, replace the entire component list and the image object. The following fields are required unless marked optional.

| Field | Meaning |
| --- | --- |
| `name`, `revision` | Board name and revision or a short note that the revision is unknown. Maximum 46 and 56 characters respectively. |
| `image` | Use the picker's `file`, `width`, `height` and `sha256`. Add `alt` with the orientation and physical landmarks. The file must be a neighboring PNG. |
| `components` | An ordered list of 1–16 items. Its order sets the marker numbers in both outputs. Use separate maps for different faces or dense areas. |
| `id` | Stable unique ID starting with a lowercase letter, followed by lowercase letters, digits or hyphens. A link such as `explorer.html#usb-host` selects that part. |
| `name`, `category`, `description` | Short display label, role and a factual description. Maximum 28, 26 and 420 characters respectively. The first two appear in print. |
| `x`, `y`, `detailWidth` | Whole source pixels. The origin is the top left. Choose a width that shows the component with its identifying mark. The detail has a 1.32 to 1 aspect ratio. |
| `detailX`, `detailY` | Optional pair. Center a detail on another part of the same component, such as the printed name at the end of a long connector. |
| `keywords` | Optional search aliases, such as a chip marking, UART or RJ45. Up to 160 characters. |
| `links` | Optional list of up to four documentation entries with `label` and an absolute HTTPS `url`. Check that each destination supports the claim. |
| `related` | Optional ID of a second component on this map, such as an Ethernet jack's PHY. |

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
```

The checker validates photo identity, dimensions, coordinates, required fields, links and references. It cannot establish that a marker points to the right device. Compare every marker and close-up with the source. After a photo replacement, measure again before recording the new hash.

For the HTML, check that filtering the list filters the map and that each selected part stays visible when zoomed. The selected number stays consistent with the printed guide. A static guide appears if JavaScript is unavailable. For a PDF, use **Print guide**, select landscape and turn off browser headers and footers. Printed output includes all entries even if the interactive map is filtered.

In a GitHub README, link to the standalone HTML for download and show a PNG preview or the static guide. To embed the interactive map on a documentation site, serve the HTML with the correct MIME type and link to a component by its ID. Check the site's content policy for inline scripts and embedded PNGs.
