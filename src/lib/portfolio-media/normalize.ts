import sharp from 'sharp';
import {fileLimit, type MediaKind} from './model';

async function cleanVideo(bytes: Buffer) {
  const {Input, MP4, BufferSource, BufferTarget, Output, Mp4OutputFormat, EncodedVideoPacketSource, EncodedAudioPacketSource, EncodedPacketSink} = await import('mediabunny');
  const input = new Input({formats:[MP4], source:new BufferSource(bytes)});
  try {
    const videos = await input.getVideoTracks();
    const audio = await input.getAudioTracks();
    if (videos.length !== 1 || audio.length > 1 || await videos[0].getCodec() !== 'avc' ||
        (audio[0] && await audio[0].getCodec() !== 'aac')) throw new Error('Use vídeo MP4 H.264 e áudio AAC.');
    const duration = await input.computeDuration();
    const width = await videos[0].getDisplayWidth(), height = await videos[0].getDisplayHeight();
    if (!(duration > 0 && duration <= 30 && width > 0 && height > 0 && width * height <= 1920 * 1080)) {
      throw new Error('Use vídeo de até 30 segundos e resolução Full HD.');
    }
    const target = new BufferTarget();
    const output = new Output({format:new Mp4OutputFormat(), target});
    const videoSource = new EncodedVideoPacketSource('avc');
    const audioSource = audio[0] ? new EncodedAudioPacketSource('aac') : null;
    // Write fresh tracks without names, tags, attachments, location or creation time.
    output.addVideoTrack(videoSource,{rotation:await videos[0].getRotation()});
    if (audioSource) output.addAudioTrack(audioSource);
    const videoConfig=await videos[0].getDecoderConfig();
    const audioConfig=audio[0] ? await audio[0].getDecoderConfig() : null;
    if (!videoConfig || (audioSource && !audioConfig)) throw new Error('Trilha inválida.');
    await output.start();
    const copyVideo=async () => {
      let first=true;
      for await (const packet of new EncodedPacketSink(videos[0]).packets()) {
        await videoSource.add(packet,first?{decoderConfig:videoConfig}:undefined);
        first=false;
      }
      videoSource.close();
    };
    const copyAudio=async () => {
      if (!audioSource || !audioConfig) return;
      let first=true;
      for await (const packet of new EncodedPacketSink(audio[0]).packets()) {
        await audioSource.add(packet,first?{decoderConfig:audioConfig}:undefined);
        first=false;
      }
      audioSource.close();
    };
    await Promise.all([copyVideo(),copyAudio()]);
    await output.finalize();
    if (!target.buffer || target.buffer.byteLength > fileLimit) throw new Error('Vídeo acima do limite.');
    return Buffer.from(target.buffer);
  } finally {
    input.dispose();
  }
}
export async function normalizeMedia(bytes: Buffer, kind: MediaKind) {
  if (!bytes.length || bytes.length > fileLimit) throw new Error('Arquivo acima do limite.');
  if (kind === 'video') return cleanVideo(bytes);
  // Check the signature before invoking an image decoder (SVG is not accepted).
  const raster = bytes.subarray(0,3).equals(Buffer.from([255,216,255])) ||
    bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ||
    (bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP');
  if (!raster) throw new Error('Use uma fotografia JPEG, PNG ou WebP.');
  const size = kind === 'retrato' ? 640 : 1600;
  const result = await sharp(bytes,{limitInputPixels:24_000_000})
    .rotate().resize(size,size,{fit:'inside',withoutEnlargement:true}).webp({quality:80}).toBuffer();
  if (result.length > fileLimit) throw new Error('Imagem acima do limite.');
  return result;
}
