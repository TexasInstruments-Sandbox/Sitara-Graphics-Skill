---
name: sitara-product-photography
description: Prepare product photos of Sitara evaluation boards and other embedded hardware from supplied images. Use for HIF or HEIF conversion, precise background removal, transparent PNG cutouts, dust and port cleanup, consistent multi-angle sets, even lighting, high-contrast marketing photos and macro crops.
---

# Sitara product photography

Start from the user's highest-resolution photographs. Use the [rendering guide](references/photography.md) for masks, inspection, repairs and exports. Work on one representative angle before processing a set.

1. **Identify the board and select views.** Check the exact model, revision and package markings against the supplied material. Select complementary angles by focus, legibility and glare. Typical views are overhead, USB side, Ethernet side and a low profile. Keep near-duplicates as alternates. Use only photographed angles. The [USB example](assets/usb.png) is a BeagleBone Black Wireless 2 with a Sitara AM6254. Never substitute it for another board.
2. **Isolate the photographed hardware.** Retain original geometry, small protrusions, socket mouths and visible mounting hardware. Use existing alpha, an aligned matte, a traced outline or an edge-connected color key on a uniform backdrop. Check transparent openings against the reference. When an image editor supplies a cutout, take only its verified mask and apply it to the original photo. Keep lettering, components and traces photographic.
3. **Inspect and retouch.** Scan for dust, fibers, fingerprints and smudges. Check the USB and Ethernet shells, processor, memory and blank PCB areas at 100%. Remove confirmed defects using nearby texture on the same surface. Protect contact pins, punched tabs, etching, silkscreen, pin-one dots and vias. For faint processor text, prefer a sharper exposure or restrained tonal adjustment. Leave unreadable characters unresolved.
4. **Choose the finish.** Use natural for faithful color, even for documentation and higher contrast for marketing. Derive all requested versions from one reviewed cutout. For a macro, crop actual source pixels. Keep the whole-board master separately.
5. **Check and deliver.** Inspect edges on white and charcoal and compare the smallest text with the source. Verify that the views and finishes share consistent margins and orientation. Deliver full-resolution transparent sRGB PNGs by default. Keep originals, review sheets and alternate takes separate. Report dimensions, any unresolved marks and any material reconstruction.

Try the renderer from this folder with Node.js 22+.

```sh
npm ci
node scripts/render_product.mjs assets/usb.png --scan inspection
node scripts/render_product.mjs assets/usb.png --look all --output products
```

The example uses a previously retouched cutout. The scan flags possible defects only. To make repairs, follow the [spot review steps](references/photography.md#review-and-repair) before export.
