// Fails the build when a story's cover has the wrong shape. Runs before every build (npm "prebuild").
// The site crops covers from the center to 16:10, 4:3 and 3:2, and link previews to about 1.91:1.
// A cover shaped like the others (about 7:4) crops the same way on every page.
import { readdirSync, readFileSync, openSync, readSync, closeSync } from "node:fs";
import { join } from "node:path";

const BLOG = "src/blog";
const MIN_RATIO = 1.74; // 1600 x 914, the shape of most older covers
const MAX_RATIO = 1.8; // 1376 x 768, the standard size now
const MIN_WIDTH = 1366;
const FIX =
  "Export covers at 1376 x 768 (shaun-blogger skill). A drawn cover renders with the system-diagram skill's \"cover\" preset, which keeps the drawing inside the area every crop shows (diagrams/diagram.config.json).";

function head(path, bytes = 65536) {
  const fd = openSync(path, "r");
  const buf = Buffer.alloc(bytes);
  const n = readSync(fd, buf, 0, bytes, 0);
  closeSync(fd);
  return buf.subarray(0, n);
}

function size(path) {
  const b = head(path);
  if (b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    const kind = b.toString("ascii", 12, 16);
    if (kind === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    if (kind === "VP8L") {
      const v = b.readUInt32LE(21);
      return { w: 1 + (v & 0x3fff), h: 1 + ((v >> 14) & 0x3fff) };
    }
    return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc)
        return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

const problems = [];
for (const file of readdirSync(BLOG).filter((f) => /^post-\d+\.md$/.test(f))) {
  const front = readFileSync(join(BLOG, file), "utf8").split("---")[1] ?? "";
  const image = front.match(/^image:\s*"?([^"\n]*)"?/m)?.[1]?.trim();
  if (!image) continue;
  const path = join(BLOG, image.replace(/^\.\//, ""));
  let s;
  try {
    s = size(path);
  } catch {
    problems.push(`${file}: cover ${image} is missing.`);
    continue;
  }
  if (!s) {
    problems.push(`${file}: can't read the size of ${image}. Use a JPG, PNG or WebP.`);
    continue;
  }
  const r = s.w / s.h;
  if (r < MIN_RATIO || r > MAX_RATIO || s.w < MIN_WIDTH)
    problems.push(`${file}: cover ${image} is ${s.w} x ${s.h} (${r.toFixed(2)}:1), so the site's crops cut it off.`);
}

if (problems.length) {
  console.error(problems.join("\n") + "\n" + FIX);
  process.exit(1);
}
console.log("Every cover has the cover shape.");
