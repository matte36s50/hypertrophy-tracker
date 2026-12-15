// Generates the PWA PNG icons with no external dependencies (uses Node's zlib).
// Draws a green gradient tile with a white dumbbell. Run: node scripts/generate-icons.mjs
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, "..", "public", "icons");
mkdirSync(OUT_DIR, { recursive: true });

// --- tiny PNG encoder (RGBA, 8-bit) ---
function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function chunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}
function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  // rest 0 (compression/filter/interlace)
  // add filter byte (0) at the start of each scanline
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// --- drawing ---
// The art is described with signed distance functions (rounded rectangles),
// so edges are anti-aliased at any size: a green gradient tile with a white,
// slightly tilted dumbbell. Everything is in unit coordinates (0..1).
function hex(c) {
  return [
    parseInt(c.slice(1, 3), 16),
    parseInt(c.slice(3, 5), 16),
    parseInt(c.slice(5, 7), 16),
  ];
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// Signed distance to a rounded rectangle centred at (cx, cy).
function roundRect(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - (hw - r);
  const qy = Math.abs(py - cy) - (hh - r);
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
}

// The dumbbell, mirrored left/right: bar, inner plates, outer plates, collars.
function dumbbell(px, py) {
  const ax = Math.abs(px);
  return Math.min(
    roundRect(ax, py, 0, 0, 0.3, 0.032, 0.032),
    roundRect(ax, py, 0.185, 0, 0.05, 0.2, 0.035),
    roundRect(ax, py, 0.287, 0, 0.034, 0.145, 0.028),
    roundRect(ax, py, 0.345, 0, 0.03, 0.05, 0.02),
  );
}

function draw(size) {
  const top = hex("#17b56a");
  const bottom = hex("#0a7a44");
  const white = [255, 255, 255];
  const shadow = hex("#06512d");
  const rgba = Buffer.alloc(size * size * 4);
  const angle = (28 * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const aa = 1.25 / size; // edge softness, about one pixel

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      // Diagonal gradient background.
      let color = mix(top, bottom, clamp01((u * 0.35 + v * 0.85) / 1.2));

      // Rotate into the dumbbell's frame (centred).
      const dx = u - 0.5;
      const dy = v - 0.5;
      const rx = dx * cos - dy * sin;
      const ry = dx * sin + dy * cos;

      // Soft shadow, offset down a touch.
      const sx = dx * cos - (dy - 0.018) * sin;
      const sy = dx * sin + (dy - 0.018) * cos;
      const ds = dumbbell(sx, sy);
      const shadowA = 0.28 * clamp01(1 - (ds + 0.004) / 0.03);
      color = mix(color, shadow, shadowA);

      // White dumbbell with anti-aliased edges.
      const d = dumbbell(rx, ry);
      const a = clamp01(0.5 - d / aa);
      color = mix(color, white, a);

      const i = (y * size + x) * 4;
      rgba[i] = Math.round(color[0]);
      rgba[i + 1] = Math.round(color[1]);
      rgba[i + 2] = Math.round(color[2]);
      rgba[i + 3] = 255;
    }
  }
  return encodePNG(size, size, rgba);
}

writeFileSync(join(OUT_DIR, "icon-192.png"), draw(192));
writeFileSync(join(OUT_DIR, "icon-512.png"), draw(512));
// Maskable: same art but the safe zone is smaller, so the dumbbell already
// sits well within the central 80%.
writeFileSync(join(OUT_DIR, "maskable-512.png"), draw(512));
// Apple touch icon (180x180).
writeFileSync(join(OUT_DIR, "apple-touch-icon.png"), draw(180));

console.log("Icons written to", OUT_DIR);
