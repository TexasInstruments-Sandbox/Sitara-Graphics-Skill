import { execFile } from 'node:child_process';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';

async function decode(path) {
  const { data, info } = await sharp(path, { failOn: 'error' })
    .autoOrient().toColourspace('srgb').ensureAlpha()
    .raw({ depth: 'uchar' }).toBuffer({ resolveWithObject: true });
  if (info.channels !== 4 || info.premultiplied) throw Error('Expected straight RGBA pixels.');
  return { data, width: info.width, height: info.height };
}

// Some Sharp builds can read HEIF metadata but cannot decompress HEVC pixels.
// Use the native decoder only for those files. PNG retains alpha, ICC and EXIF.
async function decodeWithSips(source) {
  const dir = await mkdtemp(join(tmpdir(), 'sitara-photo-'));
  try {
    const png = join(dir, 'source.png');
    await promisify(execFile)('/usr/bin/sips', ['-s', 'format', 'png', source, '--out', png]);
    return await decode(png);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function readPhoto(path) {
  const source = resolve(path);
  if (!(await stat(source)).isFile()) throw Error(`Expected a photo file at ${source}`);
  try {
    return await decode(source);
  } catch (error) {
    let cause = error;
    if (process.platform === 'darwin' && /\.(?:hif|heic|heif)$/i.test(source)) {
      try {
        return await decodeWithSips(source);
      } catch (nativeError) {
        cause = nativeError;
      }
    }
    throw Error(`Could not decode ${source}. Export a full-resolution lossless sRGB PNG with the camera software and retry. ${cause.message}`, { cause });
  }
}
