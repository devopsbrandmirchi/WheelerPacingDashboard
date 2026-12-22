// Report page visual comparison: renders /report at a reference's capture geometry, downsamples to the reference's 1024 px
// width, aligns it with the reference JPEG (small dx/dy search: the screenshots were cropped by hand) and writes
// a stacked image (reference / implementation / amplified diff) plus per-band difference numbers.
//
// usage: node tools/compare-report.mjs <p1|p2|p3|p4> [--scroll N | --anchor "#css" --at shotY] [--out file.png]
//                                        [--base http://localhost:3100] [--tab "Manager Rollup"]
// Reference capture geometry (physical px at Windows DSF 1.2 => CSS viewport): r1 1840x956, r2 1849x977, r3 1861x964.
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("@playwright/test");
const jpeg = require("jpeg-js");
const { PNG } = require("pngjs");

const REF_DIR = "C:/Users/abdul/.cursor/projects/d-PROJECTS-WheelerPacingDashboard/assets/";
const REFS = {
  p1: { file: "image-6e992039-d6df-46b5-91d9-8faaf1e2157d.png", phys: [1840, 956] },
  p2: { file: "image-7e2b05f6-5cf4-48eb-bf50-94531f8a144b.png", phys: [1840, 965] },
  p3: { file: "image-cf6f1c3b-583c-4bb7-9d59-1e5e9ae48452.png", phys: [1840, 978] },
  p4: { file: "image-d1c44d7b-566e-4dee-b207-da6bff0d6463.png", phys: [1840, 949] },
};
const DSF = 1.2;

const args = process.argv.slice(2);
const key = args[0];
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : dflt;
};
const ref = REFS[key];
if (!ref) throw new Error("first argument must be p1..p4");
const base = opt("base", "http://localhost:3100");
const out = opt("out", `tools/out/rpt-${key}.png`);
const [pw, ph] = ref.phys;
// All three snips come from one browser window (~1533 CSS px wide); only the crop differs, so render at that width.
const vw = Number(opt("vw", "1540"));
const vh = Math.round(ph / DSF);

const browser = await chromium.launch({
  args: ["--lang=en-GB"],
  executablePath: process.env.CHROME_PATH || "C:/Users/abdul/AppData/Local/ms-playwright/chromium-1255/chrome-win64/chrome.exe",
});
const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: DSF, locale: "en-GB" });
const page = await ctx.newPage();
await page.goto(`${base}/report`, { waitUntil: "networkidle" });
await page.waitForSelector("text=No-Budget Report (");
if (opt("tab")) await page.getByRole("tab", { name: opt("tab"), exact: true }).click();
const anchor = opt("anchor");
let scrollY = Number(opt("scroll", "0"));
if (anchor) {
  const at = Number(opt("at", "100")); // wanted vertical centre of the element, in reference (1024 px wide) pixels
  const scale = pw / 1024 / DSF; // CSS px per reference px
  scrollY = await page.evaluate(
    ([sel, wanted]) => {
      const r = document.querySelector(sel).getBoundingClientRect();
      return Math.round(window.scrollY + r.top + r.height / 2 - wanted);
    },
    [anchor, at * scale],
  );
}
await page.evaluate((y) => window.scrollTo(0, y), scrollY);
await page.waitForTimeout(300);
const buf = await page.screenshot();
const metrics = await page.evaluate(() => ({ scrollY: window.scrollY, docW: document.documentElement.scrollWidth, winW: window.innerWidth }));
await browser.close();

function downscale(src, outW) {
  const outH = Math.round((src.height * outW) / src.width);
  const sx = src.width / outW;
  const sy = src.height / outH;
  const o = new PNG({ width: outW, height: outH });
  for (let y = 0; y < outH; y++) {
    const y0 = y * sy, y1 = (y + 1) * sy;
    for (let x = 0; x < outW; x++) {
      const x0 = x * sx, x1 = (x + 1) * sx;
      let r = 0, g = 0, b = 0, ws = 0;
      for (let yy = Math.floor(y0); yy < Math.ceil(y1); yy++) {
        const wy = Math.min(yy + 1, y1) - Math.max(yy, y0);
        for (let xx = Math.floor(x0); xx < Math.ceil(x1); xx++) {
          const wx = Math.min(xx + 1, x1) - Math.max(xx, x0);
          const w = wx * wy;
          const i = (Math.min(yy, src.height - 1) * src.width + Math.min(xx, src.width - 1)) * 4;
          r += src.data[i] * w; g += src.data[i + 1] * w; b += src.data[i + 2] * w; ws += w;
        }
      }
      const d = (y * outW + x) * 4;
      o.data[d] = r / ws; o.data[d + 1] = g / ws; o.data[d + 2] = b / ws; o.data[d + 3] = 255;
    }
  }
  return o;
}

const mine = downscale(PNG.sync.read(buf), 1024);
const refBuf = fs.readFileSync(REF_DIR + ref.file);
const r = refBuf[0] === 0x89 ? PNG.sync.read(refBuf) : jpeg.decode(refBuf, { useTArray: true });
const lum = (img, x, y) => {
  const i = (y * img.width + x) * 4;
  return 0.299 * img.data[i] + 0.587 * img.data[i + 1] + 0.114 * img.data[i + 2];
};
const H = Math.min(r.height, mine.height);

// best (dx, dy): shift applied to the implementation image so that it lines up with the reference
function score(dx, dy, y0 = 0, y1 = H) {
  let sum = 0, n = 0;
  for (let y = Math.max(y0, 8); y < Math.min(y1, H) - 8; y += 2) {
    for (let x = 12; x < 1012; x += 2) {
      const xm = x - dx, ym = y - dy;
      if (xm < 0 || xm >= mine.width || ym < 0 || ym >= mine.height) continue;
      sum += Math.abs(lum(r, x, y) - lum(mine, xm, ym));
      n++;
    }
  }
  return sum / n;
}
let best = { dx: 0, dy: 0, s: Infinity };
for (let dy = -10; dy <= 10; dy++) for (let dx = -8; dx <= 8; dx++) {
  const s = score(dx, dy);
  if (s < best.s) best = { dx, dy, s };
}

const diff = new PNG({ width: 1024, height: H });
const bands = [];
const BAND = 40;
for (let y = 0; y < H; y++) {
  for (let x = 0; x < 1024; x++) {
    const xm = x - best.dx, ym = y - best.dy;
    const d = (y * 1024 + x) * 4;
    let v = 255;
    if (xm >= 0 && xm < 1024 && ym >= 0 && ym < mine.height) v = Math.min(255, Math.abs(lum(r, x, y) - lum(mine, xm, ym)) * 3);
    diff.data[d] = diff.data[d + 1] = diff.data[d + 2] = 255 - v;
    diff.data[d + 3] = 255;
  }
}
for (let y0 = 0; y0 < H; y0 += BAND) bands.push([y0, score(best.dx, best.dy, y0, y0 + BAND).toFixed(1)]);

// stacked: reference, implementation (shifted), diff
const stack = new PNG({ width: 1024, height: H * 3 + 8 });
stack.data.fill(255);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < 1024; x++) {
    const ri = (y * r.width + x) * 4;
    const si = (y * 1024 + x) * 4;
    const d1 = (y * 1024 + x) * 4;
    stack.data[d1] = r.data[ri]; stack.data[d1 + 1] = r.data[ri + 1]; stack.data[d1 + 2] = r.data[ri + 2]; stack.data[d1 + 3] = 255;
    const xm = x - best.dx, ym = y - best.dy;
    const d2 = ((y + H + 4) * 1024 + x) * 4;
    if (xm >= 0 && xm < 1024 && ym >= 0 && ym < mine.height) {
      const mi = (ym * 1024 + xm) * 4;
      stack.data[d2] = mine.data[mi]; stack.data[d2 + 1] = mine.data[mi + 1]; stack.data[d2 + 2] = mine.data[mi + 2]; stack.data[d2 + 3] = 255;
    }
    const d3 = ((y + 2 * H + 8) * 1024 + x) * 4;
    stack.data[d3] = diff.data[si]; stack.data[d3 + 1] = diff.data[si + 1]; stack.data[d3 + 2] = diff.data[si + 2]; stack.data[d3 + 3] = 255;
  }
}
fs.mkdirSync("tools/out", { recursive: true });
const cropArg = opt("crop");
if (cropArg) {
  const [cx, cy, cw, ch] = cropArg.split(",").map(Number);
  const z = Number(opt("zoom", "2"));
  const o = new PNG({ width: cw * z, height: (ch * z + 4) * 2 });
  o.data.fill(255);
  [0, H + 4].forEach((rowOff, s) => {
    for (let y = 0; y < ch * z; y++) {
      for (let x = 0; x < cw * z; x++) {
        const si = ((rowOff + cy + Math.floor(y / z)) * 1024 + cx + Math.floor(x / z)) * 4;
        const di = ((y + s * (ch * z + 4)) * o.width + x) * 4;
        for (let k = 0; k < 4; k++) o.data[di + k] = stack.data[si + k];
      }
    }
  });
  fs.writeFileSync(out, PNG.sync.write(o));
} else fs.writeFileSync(out, PNG.sync.write(stack));
console.log(JSON.stringify({ ref: key, viewport: `${vw}x${vh}@${DSF}`, scrollY, ...metrics, align: { dx: best.dx, dy: best.dy }, meanAbsLum: +best.s.toFixed(2) }));
console.log("band(y: meanAbsDiff): " + bands.map(([y, s]) => `${y}:${s}`).join("  "));
console.log("wrote " + out);
