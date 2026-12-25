// Runs in headless Chrome (see record.mjs): records one lap of a live illustration and returns it as a
// small silent MP4. Black lines on white, so the site can tint it to any colour and theme with CSS
// (components/LockedPreview.tsx). A video holds no paths, so a Pro illustration can move for everyone.
import { paint } from '../../apps/web/lib/live-export';
import { recordLap } from '../../apps/web/lib/live-record';
import type { LiveStyle } from '../../apps/web/lib/hairline';

const WIDTH = 480, HEIGHT = 384, FPS = 20;

/* ---- a minimal MP4 file: one H.264 track, every frame the same length. (H.264 rather than VP9: some
   graphics drivers fail on VP9 half way, and Safari plays this one everywhere.) */
const enc = new TextEncoder();
const join = (parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) out.set(p, at), (at += p.length);
  return out;
};
const u16 = (...n: number[]) => new Uint8Array(n.flatMap((v) => [(v >>> 8) & 255, v & 255]));
const u32 = (...n: number[]) => new Uint8Array(n.flatMap((v) => [v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]));
const box = (type: string, ...body: Uint8Array[]) => join([u32(8 + body.reduce((n, p) => n + p.length, 0)), enc.encode(type), ...body]);
const MATRIX = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);

function mp4(frames: { data: Uint8Array; key: boolean }[], avcC: Uint8Array): Uint8Array {
  const n = frames.length, scale = FPS * 512, length = n * 512;
  const ftyp = box('ftyp', enc.encode('isom'), u32(512), enc.encode('isomiso2avc1mp41'));
  const avc1 = box('avc1', u32(0), u16(0, 1), u32(0, 0, 0, 0), u16(WIDTH, HEIGHT), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 0xffff), box('avcC', avcC));
  const keys = frames.flatMap((x, i) => (x.key ? [i + 1] : []));
  const moov = (at: number) =>
    box('moov',
      box('mvhd', u32(0, 0, 0, scale, length, 0x10000), u16(0x100, 0), u32(0, 0), MATRIX, u32(0, 0, 0, 0, 0, 0, 2)),
      box('trak',
        box('tkhd', u32(3, 0, 0, 1, 0, length, 0, 0), u16(0, 0, 0, 0), MATRIX, u32(WIDTH << 16, HEIGHT << 16)),
        box('mdia',
          box('mdhd', u32(0, 0, 0, scale, length), u16(0x55c4, 0)),
          box('hdlr', u32(0, 0), enc.encode('vide'), u32(0, 0, 0), enc.encode('ollo\0')),
          box('minf',
            box('vmhd', u32(1, 0, 0)),
            box('dinf', box('dref', u32(0, 1), box('url ', u32(1)))),
            box('stbl',
              box('stsd', u32(0, 1), avc1),
              box('stts', u32(0, 1, n, 512)),
              box('stss', u32(0, keys.length, ...keys)),
              box('stsc', u32(0, 1, 1, n, 1)),
              box('stsz', u32(0, 0, n, ...frames.map((x) => x.data.length))),
              box('stco', u32(0, 1, at)))))));
  const head = ftyp.length + moov(0).length + 8;
  return join([ftyp, moov(head), box('mdat', ...frames.map((x) => x.data))]);
}

async function record(name: string, style: LiveStyle): Promise<Uint8Array> {
  const film = await recordLap(name, { style, theme: 'light', colour: '#000000' }, FPS);
  const c = new OffscreenCanvas(WIDTH, HEIGHT);
  const ctx = c.getContext('2d', { willReadFrequently: true }) as unknown as CanvasRenderingContext2D;
  const frames: { data: Uint8Array; key: boolean }[] = [];
  let avcC: Uint8Array | null = null;
  let failed: Error | null = null;
  const encoder = new VideoEncoder({
    output: (k, meta) => {
      const d = meta?.decoderConfig?.description;
      if (d) avcC ??= new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : (d as ArrayBuffer).slice(0));
      const data = new Uint8Array(k.byteLength);
      k.copyTo(data);
      frames.push({ data, key: k.type === 'key' });
    },
    error: (e) => (failed = e),
  });
  encoder.configure({ codec: 'avc1.42001e', width: WIDTH, height: HEIGHT, bitrate: 200_000, framerate: FPS, latencyMode: 'quality', hardwareAcceleration: 'prefer-software', avc: { format: 'avc' } });
  for (let f = 0; f < film.frames; f++) {
    paint(ctx, film, f, '#ffffff');
    const frame = new VideoFrame(c, { timestamp: Math.round((f * 1e6) / FPS), duration: 1e6 / FPS });
    encoder.encode(frame, { keyFrame: f === 0 });
    frame.close();
    if (encoder.encodeQueueSize > 8) await new Promise((r) => encoder.addEventListener('dequeue', r, { once: true }));
  }
  await encoder.flush();
  encoder.close();
  if (failed) throw failed;
  if (!avcC || frames.length !== film.frames) throw new Error(`${frames.length} of ${film.frames} frames`);
  return mp4(frames, avcC);
}

/** Takes jobs from record.mjs until there are none left. */
export async function work() {
  for (;;) {
    const job = (await (await fetch('/job')).json()) as { name: string; style: LiveStyle } | null;
    if (!job) return;
    const q = `name=${job.name}&style=${job.style}`;
    try {
      const file = await record(job.name, job.style);
      await fetch(`/done?${q}`, { method: 'POST', body: file as BodyInit });
    } catch (e) {
      await fetch(`/failed?${q}`, { method: 'POST', body: String(e) });
    }
  }
}
(window as unknown as { work: typeof work }).work = work;
