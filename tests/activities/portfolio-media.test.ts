import { expect, it } from 'vitest';
import sharp from 'sharp';
import { normalizeMedia } from '../../src/lib/portfolio-media/normalize';

it('saves a resized WebP without EXIF, including input with a misleading filename', async () => {
  const input = await sharp({create:{width:1200,height:300,channels:3,background:'green'}})
    .withExif({IFD0:{Artist:'private example'}}).jpeg().toBuffer();
  const result = await normalizeMedia(input, 'retrato');
  const metadata = await sharp(result).metadata();
  expect(metadata.format).toBe('webp');
  expect(metadata.width).toBeLessThanOrEqual(640);
  expect(metadata.exif).toBeUndefined();
});

it.each(['retrato','video'] as const)('rejects foreign content in a %s upload', async kind => {
  await expect(normalizeMedia(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), kind)).rejects.toThrow();
});

it('keeps a synthetic H.264 clip playable and rewrites the MP4 container without original metadata', async () => {
  const {readFile} = await import('node:fs/promises');
  const {Input,BufferSource,MP4,BufferTarget,Output,Mp4OutputFormat,Conversion} = await import('mediabunny');
  // Two plain gray frames generated locally. Insert tagged metadata to exercise the sanitizer.
  const original = new Input({formats:[MP4],source:new BufferSource(await readFile('tests/assets/portfolio-gray.mp4'))});
  const target = new BufferTarget(), output = new Output({format:new Mp4OutputFormat(),target});
  await (await Conversion.init({input:original,output,tags:{artist:'Pessoa QA',title:'Local QA'}})).execute();
  const cleaned = await normalizeMedia(Buffer.from(target.buffer!), 'video');
  const result = new Input({formats:[MP4],source:new BufferSource(cleaned)});
  try {
    expect((await result.getMetadataTags()).artist).toBeUndefined();
    expect((await result.getMetadataTags()).title).toBeUndefined();
    expect(await (await result.getPrimaryVideoTrack())?.getCodec()).toBe('avc');
    expect(await result.computeDuration()).toBeCloseTo(await original.computeDuration());
  } finally { original.dispose();result.dispose(); }
});
