# Preparing board photographs

Run the commands from the skill folder after `npm ci`. Each scan or export creates a new folder. Use an existing parent and a fresh folder name. The renderer works locally with Sharp and writes 8-bit sRGB PNGs without camera metadata.

## Choose a source and a mask

Use a full-size JPEG, PNG, TIFF or supported camera file. The renderer applies camera orientation first. On macOS it tries the system decoder for HIF, HEIC and HEIF if Sharp cannot decode the image. If neither decoder works, export a full-resolution sRGB PNG from the camera software. Check dimensions against the original to catch embedded thumbnails.

Use one of these methods for a whole board.

| Input | How to isolate it |
| --- | --- |
| Transparent cutout | Use the PNG directly. The existing alpha channel defines the shape. |
| Studio photo with a uniform backdrop | Sample a backdrop pixel and try `--key '#f2f2f2' --tolerance 18`. The tolerance is the maximum difference per RGB channel, from 1 to 100. Only matching areas connected to a border are removed. Switch to a mask for cast shadows, enclosed holes, or pale metal blending into the background. |
| Complex background or fine pins | Use `--mask board-mask.png` at the exact oriented source dimensions. In a grayscale mask white keeps the board, black clears it and gray gives partial coverage. A transparent PNG supplies its alpha instead. The mask can only reduce existing opacity. |
| Precisely measured contour | Use `--outline board.path` for antialiased edges and holes. Give each angle its own outline. |

For a new matte, start with a selection in an image editor or trace the silhouette on the full-size photo. Use a transparent cutout from a generation tool only as a selection guide. Align several independent landmarks and trace again where the mask drifts. A header socket, the black inside an RJ45 connector or a recessed screw can look like background. Clear only openings where the backdrop is actually visible. Correct fringes in the matte while checking the photo at full size.

A `.path` is plain text with absolute SVG path commands, separated by spaces. Use `M` to start a contour, `L` for a line, `Q` or `C` for curves and `Z` to close it. Each nested contour toggles transparency. Coordinates start at the top left of the oriented source. For example, a rectangular test target with a square hole could use these two contours.

```text
M 10 10 L 190 10 L 190 110 L 10 110 Z
M 25 25 L 35 25 L 35 35 L 25 35 Z
```

The [overhead outline](../assets/overhead.path) illustrates a real contour with four mounting holes, two smaller openings and projecting connectors. It fits only the original 9504 × 6336 overhead frame `AR506602.HIF`, which stays with the photographer. Trace a new path for any other exposure, even at the same resolution.

For whole boards the renderer crops to visible pixels and adds a transparent margin of 5% of the longer side on all four edges. Use `--padding 0` to trim flush or set a percentage up to 25. Check the edges if the subject reaches the source boundary. Extra padding cannot recover a clipped part.

For a sideways board, use `--rotate 90`, `180` or `270` clockwise after framing. A quarter turn preserves the captured pixels. Use the same rotation for inspection and export. Masks, paths and detail coordinates always refer to the source before this additional rotation.

## Review and repair

```sh
node scripts/render_product.mjs board.HIF --mask board-mask.png --scan review
```

- Open `review/edges.png` for the white and charcoal comparison. Inspect the full-size `review/inspection.png` for dust and look beyond the rings for lint and broad fingerprints. The rings are possible specks, including occasional real hardware features.
- Copy `review/spots.json` to `review/approved.json`. Leave its size and digest intact. The `candidates` list is informational. Populate only `spots` with confirmed repairs. Each entry is `[x,y,radius,dx,dy]` in the **framed inspection image**. For example, `[310,215,4,0,-16]` samples the same surface 16 pixels above a speck. Use integer radii from 1 to 64. The repair and donor disks must be fully opaque. Re-scan after a source, mask or framing change.
- Pick a clean sample with matching illumination and grain. Follow brushed metal along its grain. Use several small overlapping brushes along a fiber. For a broad smudge, prefer a second exposure or a carefully masked local adjustment. Preserve seams, contact edges, stamped details and natural highlights. Recheck the result at native size.

```sh
node scripts/render_product.mjs board.HIF --mask board-mask.png \
  --spots review/approved.json --look all --output board-photos
```

Omit `--spots` if nothing needs repair. The renderer never applies unreviewed detections. A different photograph with the same dimensions cannot reuse the plan.

## Export views and details

| Option | Result |
| --- | --- |
| `--look natural` | Original exposure after color conversion, masking and approved repairs. The default. |
| `--look even` | Gentle fill for dark areas while retaining relief and bright metal. Hard shadows and clipped highlights may require another exposure. |
| `--look marketing` | Deeper blacks and brighter highlights, with the same framing and alpha. Check that dark package boundaries remain distinct. |
| `--look all` | All three versions from the same source, each with a filename suffix. |

For a processor detail, use `--detail x,y,width,height` in oriented source pixels. This returns the exact rectangle without trimming, padding or enlargement. An interior crop can be completely opaque. To inherit a reviewed repair, crop the finished natural PNG using coordinates measured on that PNG.

```sh
node scripts/render_product.mjs assets/usb.png --detail 305,315,210,155 --output detail
```

For a set, keep a view label and the source identifier in each basename. Use a common margin percentage. Keep every angle's mask and repair list with its own input. For already reviewed cutouts, this example creates a separate output folder per view.

```sh
mkdir -p products
for photo in cutouts/*.png; do
  name=$(basename "$photo" .png)
  node scripts/render_product.mjs "$photo" --look all --output "products/$name" || exit 1
done
```

Check the set together at page size, then at 100%. Verify the color of the PCB against the original, look for repeated patches on metal, and check each black connector edge on both backgrounds. Keep inspection files out of the final PNG set.
