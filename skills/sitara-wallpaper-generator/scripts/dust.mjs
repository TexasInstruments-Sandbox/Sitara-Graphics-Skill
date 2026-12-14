// Coordinates refer to the final desktop crop. Detect compact outliers only on
// low-contrast surfaces. A via or punctuation can look like dust, so a reviewed
// spot list can replace detection entirely.
export function detect(rgb, width, height, review = false) {
  const gray = new Uint8Array(width * height);
  for (let p = 0; p < gray.length; p++) {
    const i = p * 3;
    gray[p] = (rgb[i] * 54 + rgb[i + 1] * 183 + rgb[i + 2] * 19) >> 8;
  }

  const spots = [];
  const used = new Uint8Array(gray.length);
  const offsets = [5, -5, width * 5, -width * 5, 4 + width * 4, 4 - width * 4,
                   -4 + width * 4, -4 - width * 4];
  for (let y = 16; y < height - 16; y++) {
    for (let x = 16; x < width - 16; x++) {
      const p = y * width + x;
      const delta = gray[p] - gray[p + 5];
      if (used[p] || Math.abs(delta) < 36) continue;
      const sign = Math.sign(delta);
      if (offsets.some(d => (gray[p] - gray[p + d]) * sign < 30)) continue;

      // Reject edges, connected strokes and busy texture in the entire ring.
      let low = 255, high = 0, sum = 0, n = 0;
      for (let j = -8; j <= 8; j++) {
        for (let i = -8; i <= 8; i++) {
          const distance = i*i + j*j;
          if (distance < 25 || distance > 64) continue;
          const value = gray[p + j * width + i];
          low = Math.min(low, value);
          high = Math.max(high, value);
          sum += value;
          n++;
        }
      }
      if (high - low > 28) continue;

      // A single lead can look isolated at five pixels. Look far enough to
      // see the rest of a row of pins, a nearby trace or another letter.
      for (let j = -16; j <= 16; j++) {
        for (let i = -16; i <= 16; i++) {
          const distance = i*i + j*j;
          if (distance <= 64 || distance > 256) continue;
          const value = gray[p + j * width + i];
          low = Math.min(low, value);
          high = Math.max(high, value);
        }
      }
      if (high - low > (review ? 48 : 30)) continue;

      const background = sum / n;
      let sx = 0, sy = 0, count = 0;
      for (let j = -4; j <= 4; j++) {
        for (let i = -4; i <= 4; i++) {
          if ((gray[p + j * width + i] - background) * sign < 20) continue;
          sx += i;
          sy += j;
          count++;
        }
      }
      if (count < 1 || count > 37) continue;
      const cx = x + Math.round(sx / count);
      const cy = y + Math.round(sy / count);
      if (!review && (count > 25 || Math.abs(gray[cy * width + cx] - background) < 50)) continue;
      spots.push([cx, cy, 5]);
      for (let j = -6; j <= 6; j++) used.fill(1, p + j * width - 6, p + j * width + 7);
    }
  }
  return spots;
}

// Copy real surface grain from a nearby patch. Pick the best match around the
// perimeter, ignoring outliers. Read only from the original photo, even where
// several small brushes overlap along a fiber.
function findSource(rgb, width, height, x, y, r) {
  const steps = 24;
  const ring = [];
  for (let i = 0; i < steps; i++) {
    const a = (2 * Math.PI * i) / steps;
    ring.push([Math.round((r + 1) * Math.cos(a)), Math.round((r + 1) * Math.sin(a))]);
  }
  let best = Infinity, match;
  for (const distance of [2.6, 4, 6]) {
    for (let i = 0; i < steps; i++) {
      const a = (2 * Math.PI * i) / steps;
      const dx = Math.round(distance * r * Math.cos(a));
      const dy = Math.round(distance * r * Math.sin(a));
      if (x + dx <= r || x + dx >= width - 1 - r ||
          y + dy <= r || y + dy >= height - 1 - r) continue;
      let score = distance;
      for (const [u, v] of ring) {
        const p = ((y + v) * width + x + u) * 3;
        const q = p + (dy * width + dx) * 3;
        for (let k = 0; k < 3; k++) score += Math.min(30, Math.abs(rgb[p+k] - rgb[q+k]));
      }
      // Penalize new bright or dark features that fall inside the donor disk.
      const center = ((y + dy) * width + x + dx) * 3;
      const limit = Math.max(1, Math.floor(r / 3));
      for (let v = -r; v <= r; v += limit) {
        for (let u = -r; u <= r; u += limit) {
          if (u*u + v*v > r*r) continue;
          const q = center + (v * width + u) * 3;
          score += Math.max(0, Math.abs(rgb[q+1] - rgb[center+1]) - 15);
        }
      }
      if (score < best) {
        best = score;
        match = [dx, dy];
      }
    }
  }
  if (!match) throw Error('No nearby source for this repair. Try a smaller brush.');
  return match;
}

export function repair(rgb, width, height, spots) {
  const result = Buffer.from(rgb);
  for (const spot of spots) {
    if (!Array.isArray(spot) || ![3, 5].includes(spot.length) || !spot.every(Number.isSafeInteger))
      throw Error('Each spot must be [x, y, radius] with an optional pair of donor offsets.');
    const [x, y, r] = spot;
    if (r < 1 || r > 64 || x <= r || y <= r || x + r + 1 >= width || y + r + 1 >= height)
      throw Error('Use a 1–64 pixel radius and keep the brush inside the photo.');
    const [dx, dy] = spot.length === 5 ? spot.slice(3) : findSource(rgb, width, height, x, y, r);
    if (x + dx < r || y + dy < r || x + dx + r >= width || y + dy + r >= height)
      throw Error('Sample patch extends outside the photo.');
    for (let j = -r; j <= r; j++) {
      for (let i = -r; i <= r; i++) {
        const d = Math.hypot(i, j) / r;
        if (d >= 1) continue;
        const t = Math.min(1, (1 - d) / 0.36);
        const weight = t * t * (3 - 2 * t);
        const p = ((y + j) * width + x + i) * 3;
        const q = p + (dy * width + dx) * 3;
        for (let k = 0; k < 3; k++)
          result[p+k] = Math.round(result[p+k] * (1 - weight) + rgb[q+k] * weight);
      }
    }
  }
  return result;
}
