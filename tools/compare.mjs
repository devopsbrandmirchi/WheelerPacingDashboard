// Visual comparison helper: captures the running dashboard at reference scale and stacks it with a reference screenshot.
// usage: node tools/compare.mjs <tab> <scroll: top|bottom|N> <refIndex|-> <out> [viewportWidth=1536] [viewportHeight=766] [crop=x,y,w,h]
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("@playwright/test");
const jpeg = require("jpeg-js");
const { PNG } = require("pngjs");

const [tab = "pacing", scroll = "top", refIdx = "-", out = "tools/out/cmp.png", vw = "1536", vh = "766", crop] = process.argv.slice(2);
const REF_DIR = "C:/Users/abdul/.cursor/projects/d-PROJECTS-WheelerPacingDashboard/assets/";
const TAB_LABEL = { pacing: "Pacing", category: "By Category", location: "By Location", campaign: "By Campaign" };

const width = Number(vw);
const height = Number(vh);
const dsf = 1.25; // reference: Windows 125% display scaling (1920px wide capture downscaled to 1024)
const browser = await chromium.launch({ args: ["--lang=en-GB"], executablePath: process.env.CHROME_PATH || "C:/Users/abdul/AppData/Local/ms-playwright/chromium-1255/chrome-win64/chrome.exe" });
const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dsf, locale: "en-GB" });
const page = await ctx.newPage();
await page.goto("http://localhost:3000/pacing", { waitUntil: "networkidle" });
if (tab !== "pacing") await page.getByRole("tab", { name: TAB_LABEL[tab], exact: true }).click();
await page.waitForSelector("table.wd-table");
if (scroll === "bottom") await page.evaluate(() => { window.scrollTo(0, document.body.scrollHeight); const c = document.querySelector(".wd-tablecard"); if (c) c.scrollTop = c.scrollHeight; });
else if (scroll !== "top") await page.evaluate((y) => window.scrollTo(0, y), Number(scroll));
await page.waitForTimeout(300);
fs.mkdirSync("tools/out", { recursive: true });
const buf = await page.screenshot();
await browser.close();

// area-average downscale to the reference scale (1024 px wide)
function downscale(src, outW) {
  const outH = Math.round((src.height * outW) / src.width);
  const sx = src.width / outW;
  const sy = src.height / outH;
  const o = new PNG({ width: outW, height: outH });
  for (let y = 0; y < outH; y++) {
    const y0 = y * sy;
    const y1 = (y + 1) * sy;
    for (let x = 0; x < outW; x++) {
      const x0 = x * sx;
      const x1 = (x + 1) * sx;
      let r = 0, g = 0, b = 0, wsum = 0;
      for (let yy = Math.floor(y0); yy < Math.ceil(y1); yy++) {
        const wy = Math.min(yy + 1, y1) - Math.max(yy, y0);
        for (let xx = Math.floor(x0); xx < Math.ceil(x1); xx++) {
          const wx = Math.min(xx + 1, x1) - Math.max(xx, x0);
          const w = wx * wy;
          const i = (Math.min(yy, src.height - 1) * src.width + Math.min(xx, src.width - 1)) * 4;
          r += src.data[i] * w; g += src.data[i + 1] * w; b += src.data[i + 2] * w; wsum += w;
        }
      }
      const d = (y * outW + x) * 4;
      o.data[d] = r / wsum; o.data[d + 1] = g / wsum; o.data[d + 2] = b / wsum; o.data[d + 3] = 255;
    }
  }
  return o;
}
const mine = downscale(PNG.sync.read(buf), 1024);
let cropRect = crop ? crop.split(",").map(Number) : null;
const sub = (img, r) => {
  const [x, y, w, h] = r;
  const o = new PNG({ width: w, height: h });
  PNG.bitblt(img, o, x, y, w, h, 0, 0);
  return o;
};
let a = mine;
let b = null;
if (refIdx !== "-") {
  const files = fs.readdirSync(REF_DIR);
  const j = jpeg.decode(fs.readFileSync(REF_DIR + files[Number(refIdx)]), { useTArray: true });
  b = new PNG({ width: j.width, height: j.height });
  b.data = Buffer.from(j.data);
  // the reference screenshots carry a 3px browser-frame strip at the top: drop it and align the implementation
  b = sub(b, [0, 3, j.width, j.height - 3]);
  a = sub(a, [0, 0, Math.min(a.width, j.width), j.height - 3]);
}
if (cropRect) {
  a = sub(a, cropRect);
  if (b) b = sub(b, cropRect);
}
const zoom = cropRect ? (cropRect[2] < 300 ? 5 : cropRect[2] < 600 ? 2 : 1) : 1;
const scale = (img) => {
  if (zoom === 1) return img;
  const o = new PNG({ width: img.width * zoom, height: img.height * zoom });
  for (let y = 0; y < o.height; y++)
    for (let x = 0; x < o.width; x++) {
      const s = (Math.floor(y / zoom) * img.width + Math.floor(x / zoom)) * 4;
      const d = (y * o.width + x) * 4;
      o.data[d] = img.data[s];
      o.data[d + 1] = img.data[s + 1];
      o.data[d + 2] = img.data[s + 2];
      o.data[d + 3] = 255;
    }
  return o;
};
a = scale(a);
if (b) b = scale(b);
const total = b ? new PNG({ width: Math.max(a.width, b.width), height: a.height + b.height + 4 }) : a;
if (b) {
  total.data.fill(255);
  PNG.bitblt(b, total, 0, 0, b.width, b.height, 0, 0);
  for (let x = 0; x < total.width; x++) {
    const i = ((b.height + 1) * total.width + x) * 4;
    total.data[i] = 255;
    total.data[i + 1] = 0;
    total.data[i + 2] = 0;
  }
  PNG.bitblt(a, total, 0, 0, a.width, a.height, 0, b.height + 4);
}
fs.writeFileSync(out, PNG.sync.write(total));
console.log("wrote", out, total.width + "x" + total.height, "(top = reference, bottom = implementation)");



