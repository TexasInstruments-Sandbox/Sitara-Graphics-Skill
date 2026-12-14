#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { basename, extname, join } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { readPhoto } from './import_photo.mjs';
import { isolate } from './matte.mjs';
import { repair, review } from './retouch.mjs';
import { grade } from './lighting.mjs';

const usage = `node scripts/render_product.mjs PHOTO
  [--mask mask.png | --outline board.path | --key '#RRGGBB' [--tolerance 18]]
  [--padding 5 | --detail x,y,width,height] [--rotate 90|180|270]
  (--scan NEW_FOLDER | --output NEW_FOLDER [--spots reviewed.json] [--look natural|even|marketing|all])

Use a transparent PNG or supply a mask, outline or flat backdrop key for a whole board.
Padding is a percentage of the long edge. A detail is an exact rectangle in the
oriented source. Scan first for a review sheet and an empty repair list.
The default natural finish preserves the original exposure. No upscaling.`;

async function main() {
  const fields = ['mask','outline','key','tolerance','padding','detail','rotate','scan','output','spots','look'];
  const options = Object.fromEntries(fields.map(key => [key, { type: 'string' }]));
  const { values: opts, positionals } = parseArgs({
    allowPositionals: true, options: { ...options, help: { type: 'boolean' } }
  });
  if (opts.help) return console.log(usage);
  const looks = ['natural','even','marketing'];
  const look = opts.look ?? 'natural';
  if (positionals.length !== 1 || Object.values(opts).includes('') ||
      Boolean(opts.output) === Boolean(opts.scan) || (opts.scan && (opts.spots || opts.look)) ||
      (opts.detail && opts.padding) || (opts.tolerance && !opts.key) ||
      (opts.rotate && !['90','180','270'].includes(opts.rotate)) ||
      [opts.mask,opts.outline,opts.key].filter(Boolean).length > 1 ||
      (look !== 'all' && !looks.includes(look))) throw Error(usage);
  const source = positionals[0];
  const dir = opts.output ?? opts.scan;
  const name = basename(source, extname(source));
  let frame = await isolate(await readPhoto(source), opts);
  if (opts.rotate) {
    const raw = { width: frame.width, height: frame.height, channels: 4 };
    const { data, info } = await sharp(frame.data, { raw }).rotate(Number(opts.rotate))
      .raw().toBuffer({ resolveWithObject: true });
    frame = { data, width: info.width, height: info.height };
  }
  const { width, height } = frame;
  if (opts.spots) frame.data = await repair(frame, opts.spots);
  // Reserve a new folder so a rerun cannot mix angles or overwrite prior work.
  try {
    await mkdir(dir);
  } catch (error) {
    if (error.code === 'EEXIST') throw Error('Choose a new output directory. Already exists: ' + dir);
    if (error.code === 'ENOENT') throw Error('Create the parent directory first: ' + dir);
    throw error;
  }
  const save = (file, contents) => writeFile(join(dir,file), contents, { flag: 'wx' });
  if (opts.scan) {
    const { plan, marked, edges } = await review(frame);
    await save('spots.json', JSON.stringify(plan,null,2)+'\n');
    await save('inspection.png', marked);
    await save('edges.png', edges);
    console.log(dir, width+'x'+height, plan.candidates.length, 'candidates, no repairs');
    return;
  }
  for (const finish of look === 'all' ? looks : [look]) {
    const pixels = finish === 'natural' ? frame.data : grade(frame.data,width,height,finish);
    const suffix = opts.detail ? (finish === 'natural' ? 'detail' : 'detail-'+finish) : finish;
    const file = name+'-'+suffix+'.png';
    const png = await sharp(pixels, { raw: { width, height, channels: 4 } })
      .png({ adaptiveFiltering: true }).toBuffer();
    await save(file, png);
    console.log(join(dir,file), width+'x'+height);
  }
}
main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
