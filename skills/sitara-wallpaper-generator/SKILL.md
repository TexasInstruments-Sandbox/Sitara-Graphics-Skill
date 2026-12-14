---
name: sitara-wallpaper-generator
description: Turn Sitara board photographs, transparent product cutouts or clean banner backgrounds into desktop wallpapers. Use for 4K and custom-resolution PNGs, careful desktop framing, and selective dust or lint removal that preserves chip markings and circuitry.
---

# Sitara Wallpaper Generator

Use the user's board photo at the highest available resolution. The [AM6254 example](assets/am625-wallpaper.png) shows a 16:9 crop with the processor on the right and space for icons on the left. It is a 1920 × 1080 preview. Use the actual target hardware for new images.

## Frame the photograph

From this skill directory, install the local renderer with `npm ci` using Node.js 22 or later. It reads PNG and JPEG photos and other formats supported by the installed Sharp build. For an unsupported camera format, export a full-resolution sRGB PNG first.

- Default to 3840 × 2160, an opaque PNG and a right-aligned crop. Use `--size WIDTHxHEIGHT` for a different display and `--anchor left` or `--anchor center` to move the crop. Check the menu bar and dock areas as well as the icon field.
- Keep the original proportions and orientation of the board lettering. The default `--fit cover` fills the screen and crops the excess. For a full board or transparent cutout use `--fit contain --background '#16191d'` to keep the whole board against a solid background.
- Prefer the clean composition before terminals, headlines or desktop controls were added. If starting with the 5880 × 2520 AM625 banner, a right-aligned 16:9 crop retains the rightmost 4480 × 2520 pixels before resizing.

## Check and remove dust

For a detailed PCB, do a review pass. Use the final framing in both commands. Keep the original, the inspection files and the finished wallpaper separate.

```sh
node scripts/render_wallpaper.mjs board.png --scan work/candidates.json \
  --marks work/marked.png --output work/framed.png
```

1. Inspect the original at 100% alongside the marked copy. The rings locate isolated bright or dark specks on relatively uniform surfaces. Inspect long fibers, connector edges and the unprinted areas of packages separately. Fine dust near edges can escape detection.
2. Save a reviewed copy of the JSON as `work/repairs.json`. Retain confident dust marks and add missed ones. Exclude punctuation, pin-one marks, solder, vias, exposed pads, etched logos, silkscreen and traces. Leave ambiguous details intact. Inspect another exposure if available.
3. Each brush is `[x, y, radius]` in pixels of the **framed** image, starting at the top left. Use a radius from 1 to 64. The renderer matches a nearby patch of surface texture and feathers the brush edge. For a thin fiber use several small overlapping brushes with the same sample offset, for example `[100, 120, 4, 0, -12]` to sample 12 pixels above the spot. Keep samples on the same surface. Re-scan after any crop, size or source change.
4. Apply only the reviewed marks. Compare the result against the framed image at full size and verify the package lettering, printed artwork and grain. If a sample introduced an edge or another speck, adjust the offset and render to a fresh path.

```sh
node scripts/render_wallpaper.mjs board.png --spots work/repairs.json --output wallpaper.png
```

For a simple photo, omit both `--scan` and `--spots` to apply automatic detection and repair. Check the result for false positives. An empty plan such as `{"size":[3840,2160],"spots":[]}` disables retouching. A scan leaves the framed image untouched. The tool refuses to overwrite existing files.

Report the final dimensions, framing and any material reconstruction. Keep inspection copies out of the delivered wallpaper folder unless requested.
