import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

// Read a plain, closed SVG path. Never load external SVG documents or resources.
async function outline(path, width, height) {
  const d = (await readFile(path, 'utf8')).trim();
  const tokens = d.split(/[\s,]+/);
  const counts = { M: 2, L: 2, Q: 4, C: 6, Z: 0 };
  let open = false;
  for (let i = 0; i < tokens.length;) {
    const cmd = tokens[i++];
    if (!Object.hasOwn(counts, cmd) || open === (cmd === 'M'))
      throw Error('Use closed M L Q C Z contours with spaces before and after each command.');
    open = cmd !== 'Z';
    for (let k = 0; k < counts[cmd]; k++) {
      const value = tokens[i++];
      if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(value) || Number(value) > (k % 2 ? height : width))
        throw Error('Outline coordinates must be in the oriented photo, in pixels.');
    }
  }
  if (open) throw Error('Close every contour with Z.');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <path fill="white" fill-rule="evenodd" d="${tokens.join(' ')}"/></svg>`;
  return sharp(Buffer.from(svg)).extractChannel('alpha').raw().toBuffer();
}

async function matte(path, width, height) {
  const photo = sharp(path);
  const info = await photo.metadata();
  if (info.format !== 'png' || info.width !== width || info.height !== height)
    throw Error(`Use an aligned ${width}x${height} PNG mask. Do not stretch a preview.`);
  if (info.hasAlpha) {
    const alpha = await photo.clone().extractChannel('alpha').raw().toBuffer();
    if (alpha.some(v => v !== 255)) return alpha;
  }
  // Accept a grayscale matte stored in an RGB file, but catch a full-color
  // background or unmasked reference passed accidentally.
  const rgb = await photo.toColourspace('srgb').removeAlpha().raw().toBuffer();
  const mask = Buffer.alloc(width * height);
  for (let p = 0; p < mask.length; p++) {
    const i = 3 * p;
    if (rgb[i] !== rgb[i+1] || rgb[i] !== rgb[i+2])
      throw Error('Use a grayscale PNG mask or a PNG with transparency.');
    mask[p] = rgb[i];
  }
  return mask;
}

// Only remove backdrop colors connected to the outside. A white label or
// reflection surrounded by board pixels stays intact. Use a mask for holes.
function backdrop({ data, width, height }, key, tolerance) {
  if (!/^#[0-9a-f]{6}$/i.test(key) || !Number.isInteger(tolerance) || tolerance < 1 || tolerance > 100)
    throw Error('Use a #RRGGBB key and an integer tolerance of 1–100.');
  const [r, g, b] = key.slice(1).match(/../g).map(v => parseInt(v, 16));
  const mask = Buffer.alloc(width * height, 255);
  const queue = new Uint32Array(width * height);
  let head = 0, end = 0;
  function visit(p) {
    if (mask[p] !== 255) return;
    const i = p * 4;
    const d = Math.max(Math.abs(data[i]-r), Math.abs(data[i+1]-g), Math.abs(data[i+2]-b));
    if (d > tolerance + 8) return;
    mask[p] = Math.min(254, Math.round(255 * Math.max(0, d-tolerance) / 8));
    if (!mask[p]) queue[end++] = p;
  }
  for (let x = 0; x < width; x++) {
    visit(x);
    visit((height-1)*width + x);
  }
  for (let y = 0; y < height; y++) {
    visit(y*width);
    visit((y+1)*width-1);
  }
  while (head < end) {
    const p = queue[head++];
    if (p % width) visit(p-1);
    if (p % width !== width-1) visit(p+1);
    if (p >= width) visit(p-width);
    if (p < (height-1)*width) visit(p+width);
  }
  if (!end) throw Error('No backdrop matched the edges. Check the key or supply a mask.');
  return mask;
}

export async function isolate(photo, options) {
  const { data, width, height } = photo;
  let mask;
  if (options.mask) mask = await matte(options.mask, width, height);
  if (options.outline) mask = await outline(options.outline, width, height);
  if (options.key) mask = backdrop(photo, options.key, Number(options.tolerance ?? 18));
  let left = width, right = -1, top = height, bottom = -1, clear = false;
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      if (mask) data[i+3] = Math.round(data[i+3] * mask[i/4] / 255);
      if (!data[i+3]) {
        // Keep original backdrop pixels out of the exported PNG, including
        // pixels that an editor could reveal by disabling transparency.
        data[i] = data[i+1] = data[i+2] = 0;
        clear = true;
        continue;
      }
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  }
  if (right < 0) throw Error('Nothing remains in the mask. Check polarity and alignment.');
  if (options.detail) {
    const rect = options.detail.split(',');
    const [x, y, w, h] = rect.map(Number);
    if (rect.length !== 4 || !rect.every(s => /^\d+$/.test(s)) ||
        !w || !h || x+w > width || y+h > height)
      throw Error('Use --detail x,y,width,height inside the oriented source.');
    const frame = extract(photo, x, y, w, h, 0);
    let visible = false;
    for (let i = 3; i < frame.data.length; i += 4) if (frame.data[i]) { visible = true; break; }
    if (!visible) throw Error('Detail is fully transparent.');
    return frame;
  }
  if (!clear) throw Error('Opaque photo. Supply --mask, --outline or --key for a cutout, or --detail for a rectangular crop.');
  if (left === 0 || top === 0 || right === width-1 || bottom === height-1)
    console.warn('Subject touches the source edge. Inspect for clipping or leftover backdrop.');
  const percent = Number(options.padding ?? 5);
  if (!Number.isFinite(percent) || percent < 0 || percent > 25)
    throw Error('Use 0–25 percent padding.');
  const w = right-left+1, h = bottom-top+1;
  return extract(photo, left, top, w, h, Math.round(Math.max(w, h) * percent / 100));
}

function extract({ data, width }, x, y, w, h, pad) {
  const outW = w+2*pad, outH = h+2*pad;
  const result = Buffer.alloc(outW * outH * 4);
  for (let j = 0; j < h; j++) {
    const from = 4*((y+j)*width+x);
    data.copy(result, 4*((j+pad)*outW+pad), from, from+4*w);
  }
  return { data: result, width: outW, height: outH };
}
