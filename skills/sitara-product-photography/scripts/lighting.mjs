// Work in sRGB lightness. Estimate only broad light falloff on a coarse
// grid so neither the original texture nor the board lettering is blurred.
function illumination(src, width, height) {
  const step = Math.ceil(Math.max(width, height) / 96);
  const w = Math.ceil(width / step), h = Math.ceil(height / step);
  const light = new Float64Array(w * h), alpha = new Float64Array(w * h);
  for (let y = 0, i = 0; y < height; y++) {
    const row = Math.floor(y / step) * w;
    for (let x = 0; x < width; x++, i += 4) {
      const a = src[i + 3];
      if (!a) continue;
      const k = row + Math.floor(x / step);
      // Limit the influence of glints on metal and bright printing.
      light[k] += a * Math.min(145, luma(src, i));
      alpha[k] += a;
    }
  }

  // Blur coverage and light separately. This keeps transparent margins,
  // mounting holes and gaps between header pins out of the light estimate.
  const sigma = Math.max(1, Math.max(w, h) / 24);
  const weights = Array.from({ length: Math.ceil(sigma * 3) + 1 },
    (_, k) => Math.exp(-0.5 * (k / sigma) ** 2));
  function blur(grid, xStep, yStep) {
    const out = new Float64Array(grid.length);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        for (let d = 1 - weights.length; d < weights.length; d++) {
          const u = x + xStep * d, v = y + yStep * d;
          if (u >= 0 && u < w && v >= 0 && v < h)
            out[y * w + x] += grid[v * w + u] * weights[Math.abs(d)];
        }
      }
    }
    return out;
  }
  const sum = blur(blur(light, 1, 0), 0, 1);
  const coverage = blur(blur(alpha, 1, 0), 0, 1);
  for (let k = 0; k < sum.length; k++) {
    const mean = coverage[k] ? sum[k] / coverage[k] : 0;
    sum[k] = Math.min(34, Math.max(0, (97 - mean) * 0.45));
  }

  return (x, y) => {
    const u = Math.max(0, (x + 0.5) / step - 0.5);
    const v = Math.max(0, (y + 0.5) / step - 0.5);
    const a = Math.floor(u), b = Math.floor(v);
    const left = b * w + a, right = left + (a + 1 < w ? 1 : 0);
    const down = b + 1 < h ? w : 0;
    const top = sum[left] + (sum[right] - sum[left]) * (u - a);
    const bottom = sum[left + down] + (sum[right + down] - sum[left + down]) * (u - a);
    return top + (bottom - top) * (v - b);
  };
}

function luma(src, i) {
  return (54 * src[i] + 183 * src[i + 1] + 19 * src[i + 2]) / 256;
}

// Both finishes start from the same retouched, ungraded RGBA image.
export function grade(rgba, width, height, look) {
  if (look !== 'even' && look !== 'marketing') throw Error('Choose even or marketing.');
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
      width < 1 || height < 1 || rgba.length !== width * height * 4)
    throw Error('Expected one RGBA pixel per source coordinate.');
  const fill = illumination(rgba, width, height);
  const result = Buffer.from(rgba);
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      if (!rgba[i + 3]) continue;
      const v = luma(rgba, i);
      const lo = Math.min(rgba[i], rgba[i + 1], rgba[i + 2]);
      const hi = Math.max(rgba[i], rgba[i + 1], rgba[i + 2]);
      // Ease out of deep black, and taper the fill before specular whites.
      const t = Math.min(1, Math.max(0, (v - 64) / 146));
      const shade = v * v / (v * v + 26) * (1 - t * t * (3 - 2 * t));
      const even = v + fill(x, y) * shade;
      let target = even;
      if (look === 'marketing') {
        // A monotone S-curve with nonzero end slopes for sockets and metal.
        const s = even ** 2 / (even ** 2 + (255 - even) ** 2);
        target = 0.3 * even + 0.7 * 255 * s;
      }
      // Ease off saturated parts and use one common chroma scale to avoid
      // clipping channels independently and shifting component colors.
      const color = Math.min(1, Math.max(0, (hi - lo - 50) / 94));
      const level = target + (v - target) * color;
      const chroma = 1 - 0.75 * (1 - color) * Math.max(0, 1 - target / Math.max(1, even));
      const scale = Math.min(chroma,
        level / Math.max(0.001, v - lo), (255 - level) / Math.max(0.001, hi - v));
      for (let c = 0; c < 3; c++)
        result[i + c] = Math.round(level + (rgba[i + c] - v) * scale);
    }
  }
  return result;
}
