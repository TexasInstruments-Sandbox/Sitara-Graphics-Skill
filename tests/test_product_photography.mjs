import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const skill = new URL('../skills/sitara-product-photography/', import.meta.url);
const sharp = createRequire(new URL('package.json', skill))('sharp');
const script = fileURLToPath(new URL('scripts/render_product.mjs', skill));
const width = 120, height = 80;
const offset = (x,y,w = width) => 4*(y*w+x);
const at = (pixels,x,y,w) => Array.from(pixels.subarray(offset(x,y,w),offset(x,y,w)+4));

async function fixture(t, opaque = false) {
  const dir = mkdtempSync(join(tmpdir(), 'sitara-product-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = file => join(dir,file);
  const original = Buffer.alloc(width*height*4, 255);
  const raw = { width, height, channels: 4 };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = offset(x,y);
      if (x >= 10 && x < 110 && y >= 10 && y < 70)
        original.set([48,48,48,255],i);
      else if (!opaque) original[i+3] = 0;
    }
  }
  // A speck, a bright enclosed label and a partly transparent edge.
  original.set([226,226,226,255],offset(40,40));
  original.set([255,255,255,255],offset(82,40));
  if (!opaque) original[offset(10,30)+3] = 137;
  const save = () => sharp(original, { raw }).png().toFile(path('board.png'));
  await save();
  function run(...args) {
    execFileSync(process.execPath, [script,'board.png',...args], { cwd: dir, stdio: 'pipe' });
  }
  const read = file => sharp(path(file)).raw().toBuffer();
  return { path, original, save, run, read };
}

test('a transparent cutout keeps its scale, fine edges and original exposure across matching frames', async t => {
  const { run, read, path } = await fixture(t);
  run('--output','set','--look','all');
  const base = await read('set/board-natural.png');
  const even = await read('set/board-even.png');
  const marketing = await read('set/board-marketing.png');
  const meta = await sharp(path('set/board-even.png')).metadata();
  assert.deepEqual([meta.width,meta.height,meta.hasAlpha],[110,70,true]);
  assert.deepEqual(at(base,5,25,110),[48,48,48,137]);
  assert.deepEqual(at(base,0,0,110),[0,0,0,0]);
  const alpha = bytes => bytes.filter((_,i) => i%4 === 3);
  assert.deepEqual(alpha(even),alpha(base));
  assert.deepEqual(alpha(marketing),alpha(base));
  const sample = offset(20,20,110);
  assert.ok(even[sample] > base[sample] && marketing[sample] < even[sample]);
  assert.throws(() => run('--output','set'),/already exists/i);
  assert.deepEqual(await read('set/board-natural.png'),base);
});

test('a border key spares enclosed lettering, while an explicit outline cuts real holes', async t => {
  const { run, read, path } = await fixture(t,true);
  assert.throws(() => run('--output','bad'), /Opaque photo/);
  run('--key','#ffffff','--padding','0','--output','keyed');
  assert.deepEqual(at(await read('keyed/board-natural.png'),72,30,100),[255,255,255,255]);
  writeFileSync(path('test.path'),'M 10 10 L 110 10 L 110 70 L 10 70 Z M 80 38 L 85 38 L 85 42 L 80 42 Z');
  run('--outline','test.path','--padding','0','--output','cut');
  const cut = await read('cut/board-natural.png');
  assert.deepEqual(at(cut,72,30,100),[0,0,0,0]);
  assert.deepEqual(at(cut,70,28,100),[0,0,0,0]);
  assert.deepEqual(at(cut,69,28,100),[48,48,48,255]);
  writeFileSync(path('test.path'),'M 0 0 L 1 1 Z"><image href="bad"/>');
  assert.throws(() => run('--outline','test.path','--output','bad'), /closed/);
});

test('an aligned gray mask multiplies alpha and cannot restore an opening', async t => {
  const { run, read, path } = await fixture(t);
  const mask = Buffer.alloc(width*height,255);
  mask[30*width+10] = 128;
  const image = sharp(mask, { raw: { width,height,channels:1 } }).png();
  await image.clone().resize(12,8).toFile(path('small.png'));
  await image.toFile(path('mask.png'));
  assert.throws(() => run('--mask','small.png','--output','bad'), /120x80/);
  run('--mask','mask.png','--output','masked');
  const out = await read('masked/board-natural.png');
  assert.equal(at(out,5,25,110)[3],69);
  assert.equal(at(out,4,25,110)[3],0);
});

test('review keeps candidates separate and binds repairs to the exact source pixels', async t => {
  const { run, read, path, original, save } = await fixture(t);
  run('--scan','review');
  const plan = JSON.parse(readFileSync(path('review/spots.json')));
  assert.ok(plan.candidates.some(([x,y]) => x === 35 && y === 35));
  assert.deepEqual(plan.spots,[]);
  const apply = (folder, spots) => {
    writeFileSync(path('approved.json'), JSON.stringify({ ...plan,spots }));
    run('--spots','approved.json','--output',folder);
  };
  apply('before',[]);
  apply('after',[[35,35,3,10,0]]);
  const before = await read('before/board-natural.png');
  assert.equal(at(before,35,35,110)[0],226);
  before.set([48,48,48,255],offset(35,35,110));
  assert.deepEqual(await read('after/board-natural.png'),before);
  assert.throws(() => apply('bad',[[35,35,3,-32,0]]),/fully opaque/);
  original[offset(21,40)] = 7;
  await save();
  assert.throws(() => apply('bad',[]),/does not match/);
});

test('a macro is a pixel-exact source crop with optional clockwise rotation', async t => {
  const { run, read, path, original } = await fixture(t,true);
  run('--detail','39,39,6,4','--rotate','90','--output','macro');
  const meta = await sharp(path('macro/board-detail.png')).metadata();
  assert.deepEqual([meta.width,meta.height],[4,6]);
  const detail = await read('macro/board-detail.png');
  for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++)
    assert.deepEqual(at(detail,3-y,x,4),at(original,39+x,39+y));
  assert.throws(() => run('--detail','100,60,21,21','--output','bad'),/inside the oriented source/);
});
