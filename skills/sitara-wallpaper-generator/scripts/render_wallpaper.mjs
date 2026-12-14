#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { dirname, extname, resolve } from 'node:path';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { detect, repair } from './dust.mjs';

const usage = `node scripts/render_wallpaper.mjs PHOTO --output FILE.png
  [--size 3840x2160] [--anchor left|center|right] [--fit cover|contain]
  [--background '#16191d'] [--scan candidates.json | --spots reviewed.json]
  [--marks inspection.png]`;

async function save(path, bytes) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, bytes, { flag: 'wx' });
}

// Show the original pixels inside each ring, even on a retouched export.
async function markSource(frame, raw, spots) {
  const rings = spots.map(([x, y, r]) =>
    `<circle cx="${x}" cy="${y}" r="${r + 8}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${raw.width}" height="${raw.height}"
    fill="none"><g stroke="black" stroke-width="4">${rings}</g>
    <g stroke="#ffcc44" stroke-width="2">${rings}</g></svg>`;
  return sharp(frame, { raw }).composite([{ input: Buffer.from(svg) }]).png().toBuffer();
}

async function main() {
  const string = { type: 'string' };
  const { values: opts, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      size: { ...string, default: '3840x2160' },
      anchor: { ...string, default: 'right' },
      fit: { ...string, default: 'cover' },
      background: { ...string, default: '#16191d' },
      scan: string, spots: string, marks: string, output: string, help: { type: 'boolean' }
    }
  });
  if (opts.help) return console.log(usage);
  if (positionals.length !== 1 || !opts.output || extname(opts.output).toLowerCase() !== '.png')
    throw Error(usage);
  if (opts.scan && (opts.spots || extname(opts.scan).toLowerCase() !== '.json'))
    throw Error('Use either --scan candidates.json or --spots reviewed.json.');
  if (opts.marks && (extname(opts.marks).toLowerCase() !== '.png' ||
      resolve(opts.marks) === resolve(opts.output))) throw Error('Use a separate PNG for --marks.');
  if (!/^\d+x\d+$/.test(opts.size)) throw Error('Use WIDTHxHEIGHT.');
  const [width, height] = opts.size.split('x').map(Number);
  if (!width || !height || width * height > 64_000_000)
    throw Error('Choose a positive resolution up to 64 megapixels.');
  if (!['cover', 'contain'].includes(opts.fit) || !['left', 'center', 'right'].includes(opts.anchor))
    throw Error(usage);
  if (!/^#[0-9a-f]{6}$/i.test(opts.background)) throw Error('Use a #RRGGBB background.');
  for (const path of [opts.output, opts.scan, opts.marks].filter(Boolean)) {
    if (resolve(path) === resolve(positionals[0])) throw Error('Keep the original image separate.');
    try {
      await stat(path);
      throw Error('Choose a new path. File already exists: ' + path);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  const photo = sharp(positionals[0], { failOn: 'error' });
  const source = await photo.metadata();
  const scale = opts.fit === 'cover' ? Math.max : Math.min;
  if (scale(width / source.autoOrient.width, height / source.autoOrient.height) > 1)
    console.warn('This export enlarges the source. A larger photograph will retain more detail.');

  const frame = await photo.autoOrient().toColourspace('srgb').flatten({ background: opts.background })
    .resize(width, height, { fit: opts.fit, position: opts.anchor, background: opts.background,
                            kernel: sharp.kernel.lanczos3 })
    .removeAlpha().raw().toBuffer();
  if (frame.length !== width * height * 3) throw Error('Expected an RGB photo.');
  let spots;
  if (opts.spots) {
    const plan = JSON.parse(await readFile(opts.spots, 'utf8'));
    if (plan?.size?.[0] !== width || plan.size[1] !== height || !Array.isArray(plan.spots))
      throw Error('Spot list must match the output dimensions.');
    spots = plan.spots;
  } else {
    spots = detect(frame, width, height, Boolean(opts.scan));
  }
  const pixels = opts.scan ? frame : repair(frame, width, height, spots);
  const raw = { width, height, channels: 3 };
  const png = await sharp(pixels, { raw }).png({ adaptiveFiltering: true }).toBuffer();
  if (opts.marks) await save(opts.marks, await markSource(frame, raw, spots));
  if (opts.scan) await save(opts.scan, JSON.stringify({ size: [width, height], spots }, null, 2) + '\n');
  await save(opts.output, png);
  console.log(opts.output, opts.size, spots.length, opts.scan ? 'candidates, no repairs' : 'spot repairs');
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
