import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const digest = frame => createHash('sha256').update(frame.data).digest('hex');

// Isolated light or dark dots in an otherwise quiet patch. Keep candidates
// separate from approved repairs. A real pin-one mark can pass this test.
function candidates({ data, width, height }) {
  const value = new Uint8Array(width*height);
  for (let p = 0, i = 0; p < value.length; p++, i += 4)
    value[p] = (54*data[i] + 183*data[i+1] + 19*data[i+2]) >> 8;
  const spots = [];
  const skip = new Uint8Array(value.length);
  for (let y = 16; y < height-16; y++) {
    scan: for (let x = 16; x < width-16; x++) {
      const p = y*width+x;
      if (data[4*p+3] !== 255 || skip[p]) continue;
      const center = value[p];
      const sign = Math.sign(center - value[p+5]);
      for (const delta of [5,-5,5*width,-5*width])
        if ((center-value[p+delta])*sign < 34) continue scan;
      let low = 255, high = 0;
      for (let v = -16; v <= 16; v++) {
        for (let u = -16; u <= 16; u++) {
          const q = p+v*width+u;
          if (data[4*q+3] !== 255) continue scan;
          const d = u*u+v*v;
          if (d < 25 || d > 256) continue;
          low = Math.min(low, value[q]);
          high = Math.max(high, value[q]);
          if (high-low > 40) continue scan;
        }
      }
      if ((center-(high+low)/2)*sign < 36) continue;
      spots.push([x,y,5]);
      for (let j = -7; j <= 7; j++) skip.fill(1, p+j*width-7, p+j*width+8);
    }
  }
  return spots;
}

export async function review(frame) {
  const { data, width, height } = frame;
  const points = candidates(frame);
  const plan = { size: [width, height], sha256: digest(frame), candidates: points, spots: [] };
  const rings = points.map(([x,y,r]) => `<circle cx="${x}" cy="${y}" r="${r+8}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" fill="none">
    <g stroke="#111" stroke-width="4">${rings}</g><g stroke="#ffd444" stroke-width="2">${rings}</g></svg>`;
  const raw = { width, height, channels: 4 };
  const marked = await sharp(data, { raw }).composite([{ input: Buffer.from(svg) }]).png().toBuffer();
  const thumb = await sharp(data, { raw }).resize(900, 900, { fit: 'inside', withoutEnlargement: true })
    .png().toBuffer({ resolveWithObject: true });
  const w = thumb.info.width, h = thumb.info.height;
  const backing = await sharp({ create: { width: w, height: h, channels: 3, background: '#15191e' } })
    .png().toBuffer();
  const edges = await sharp({ create: { width: 2*w, height: h, channels: 3, background: '#fff' } })
    .composite([{ input: backing, left: w, top: 0 },
                ...[0,w].map(left => ({ input: thumb.data, left, top: 0 }))]).png().toBuffer();
  return { plan, marked, edges };
}

// Donors are chosen by the reviewer on the same physical surface.
// Read only from the unmodified frame, including for overlapping brushes.
export async function repair(frame, file) {
  const plan = JSON.parse(await readFile(file, 'utf8'));
  const { data, width, height } = frame;
  if (plan?.size?.[0] !== width || plan.size[1] !== height || plan.sha256 !== digest(frame)
      || !Array.isArray(plan.spots))
    throw Error('Spot plan does not match this photo and framing. Run --scan again.');
  const result = Buffer.from(data);
  for (const brush of plan.spots) {
    if (!Array.isArray(brush) || brush.length !== 5 || !brush.every(Number.isSafeInteger))
      throw Error('Each reviewed spot needs [x,y,radius,dx,dy] in whole pixels.');
    const [x,y,r,dx,dy] = brush;
    if (r < 1 || r > 64 || (!dx && !dy)) throw Error('Choose radius 1–64 and a different donor.');
    for (const [a,b] of [[x,y],[x+dx,y+dy]])
      if (a-r < 0 || b-r < 0 || a+r >= width || b+r >= height)
        throw Error('Keep the repair and donor within the frame.');
    for (let v = -r; v <= r; v++) {
      for (let u = -r; u <= r; u++) {
        const d = Math.hypot(u,v) / r;
        if (d >= 1) continue;
        const p = 4*((y+v)*width + x+u), q = p+4*(dy*width+dx);
        if (data[p+3] !== 255 || data[q+3] !== 255)
          throw Error('Repair and sample disks must stay on fully opaque surfaces.');
        const t = Math.min(1,(1-d)/0.4), weight = t*t*(3-2*t);
        for (let k = 0; k < 3; k++)
          result[p+k] = Math.round(result[p+k]*(1-weight) + data[q+k]*weight);
      }
    }
  }
  return result;
}
