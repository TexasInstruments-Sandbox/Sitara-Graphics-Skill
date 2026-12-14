import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const skill = new URL('../skills/sitara-wallpaper-generator/', import.meta.url);
const sharp = createRequire(new URL('package.json', skill))('sharp');
const script = fileURLToPath(new URL('scripts/render_wallpaper.mjs', skill));
const width = 160, height = 90;
const flecks = [[37, 24, 240], [117, 62, 12]];
const offset = (x, y) => 3 * (y * width + x);

async function fixture(t, leftMargin = 0) {
  const dir = mkdtempSync(join(tmpdir(), 'sitara-wallpaper-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const source = join(dir, 'photo.png');
  const plan = join(dir, 'spots.json');
  const original = Buffer.alloc(width * height * 3, 120);
  for (const [x, y, shade] of flecks) {
    for (let row = y - 1; row <= y + 1; row++) {
      original.fill(shade, offset(x - 1, row), offset(x + 2, row));
    }
  }
  // A narrow copper trace must survive even though it also has high contrast.
  for (let y = 8; y < height - 8; y++) original.set([255, 196, 84], offset(80, y));
  // These solder pads resemble dust in a tight crop but form a row at 12 px pitch.
  for (const x of [25, 37, 49, 61]) {
    for (let y = 59; y <= 61; y++) original.fill(230, offset(x - 1, y), offset(x + 2, y));
  }
  const photo = sharp(original, { raw: { width, height, channels: 3 } });
  if (leftMargin) photo.extend({ left: leftMargin, background: '#a40000' });
  await photo.png().toFile(source);

  function render(name, ...args) {
    const path = join(dir, name);
    execFileSync(process.execPath, [script, source, '--output', path, '--size', '160x90', ...args],
                 { cwd: dir, stdio: 'pipe' });
    return sharp(path).removeAlpha().raw().toBuffer();
  }
  return { original, source, plan, render };
}

test('automatic cleanup removes isolated light and dark flecks but keeps a thin trace', async t => {
  const { original, render } = await fixture(t);
  const result = await render('clean.png');
  for (const [x, y] of flecks) assert.ok(Math.abs(result[offset(x, y)] - 120) < 10);
  for (let y = 8; y < height - 8; y++) {
    const i = offset(80, y);
    assert.deepEqual(result.subarray(i, i + 3), original.subarray(i, i + 3));
  }
  for (let y = 59; y <= 61; y++) {
    assert.deepEqual(result.subarray(offset(23, y), offset(64, y)),
                     original.subarray(offset(23, y), offset(64, y)));
  }
});

test('a scan leaves the photo untouched and a reviewed plan limits every edit', async t => {
  const { original, plan, render } = await fixture(t);
  const proof = await render('proof.png', '--scan', plan, '--marks', plan + '.png');
  const overlay = await sharp(plan + '.png').removeAlpha().raw().toBuffer();
  assert.ok(!overlay.equals(original));
  assert.ok(proof.equals(original));
  const { size, spots } = JSON.parse(readFileSync(plan, 'utf8'));
  assert.deepEqual(size, [width, height]);
  for (const [x, y] of flecks) {
    assert.ok(spots.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) <= r));
  }

  const [cx, cy] = flecks[0];
  const radius = 5;
  writeFileSync(plan, JSON.stringify({ size, spots: [[cx, cy, radius]] }));
  const result = await render('reviewed.png', '--spots', plan);
  assert.ok(Math.abs(result[offset(cx, cy)] - 120) < 10);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (Math.hypot(x - cx, y - cy) <= radius) continue;
      const i = offset(x, y);
      assert.equal(result.readUIntBE(i, 3), original.readUIntBE(i, 3), `changed (${x}, ${y})`);
    }
  }
});

test('right alignment crops the extra left margin without stretching or retouching', async t => {
  const { original, plan, render } = await fixture(t, 40);
  writeFileSync(plan, JSON.stringify({ size: [width, height], spots: [] }));
  const result = await render('crop.png', '--anchor', 'right', '--spots', plan);
  assert.ok(result.equals(original));
});

test('rejects a plan for different dimensions and refuses to overwrite the photo', async t => {
  const { source, plan, render } = await fixture(t);
  const bytes = readFileSync(source);
  writeFileSync(plan, JSON.stringify({ size: [320, 180], spots: [[37, 24, 5]] }));
  assert.throws(() => render('wrong-size.png', '--spots', plan));
  assert.throws(() => render('photo.png'));
  assert.ok(bytes.equals(readFileSync(source)));
});
