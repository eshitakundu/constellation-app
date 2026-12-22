/* Makes the PDF that a shop such as Etsy gives each buyer.
   Usage: node tools/make-buyer-pdf.cjs ETSY-8F3K-22QP
   The code must also be listed in UNLOCK_CODES in Cloudflare. Do not commit the PDF.
   With no code, a random one is made for you. Needs Playwright. */
const { chromium } = require("playwright");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const letters = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const block = () =>
  Array.from(
    { length: 5 },
    () => letters[crypto.randomInt(letters.length)],
  ).join("");
const code = (
  process.argv[2] || `STAR-${block()}-${block()}-${block()}`
).toUpperCase();
if (!/^[\w-]{8,100}$/.test(code)) {
  console.error("Use 8 to 100 letters, digits, and dashes.");
  process.exit(1);
}
const font = fs
  .readFileSync(path.join(__dirname, "../frontend/fonts/cormorant-latin.woff2"))
  .toString("base64");
const link = `https://constellation.eshita.dev/star-map#key=${code}`;
const html = `<!doctype html><html lang="en"><title>Your star map print pack</title><style>
@font-face{font-family:C;src:url(data:font/woff2;base64,${font});font-weight:300 700}
body{margin:0;padding:22mm;color:#1e2747;font:13pt/1.55 system-ui,sans-serif}
h1{font:500 38pt/1.1 C,serif;margin:0 0 6mm}h2{font:600 18pt C,serif;margin:9mm 0 2mm}
a.b{display:block;background:#1e2747;color:#fff;text-align:center;text-decoration:none;padding:5mm;font-weight:600;border-radius:2mm;margin:7mm 0}
code{font-size:15pt;font-weight:700;letter-spacing:.05em}ol{padding-left:6mm}</style>
<h1>Thank you. Your print pack is ready.</h1>
<p>Open this link on the device you want to design on. It unlocks every design and print size.</p>
<a class="b" href="${link}">Open the star map maker</a>
<p>If the link does not work, go to <b>constellation.eshita.dev/star-map</b>, open “I have a key”, and enter:<br><code>${code}</code></p>
<h2>Make your poster</h2>
<ol><li>Choose a design and colours.</li><li>Enter your dates, local times, and cities.</li><li>Add names and a message.</li><li>Choose your frame size and download the PDF.</li></ol>
<h2>Print it well</h2>
<p>Use matte photo paper or a print shop. Print at “Actual size”, not “Fit to page”.</p>
<h2>Good to know</h2>
<p>Keep this file: the key works again on another device. It is for your own use and for gifts you make. Please do not publish it. If anything goes wrong, message us through the shop where you bought this.</p></html>`;
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  const file = path.join(__dirname, "../listing/buyer-download.pdf");
  await page.pdf({ path: file, format: "A4", printBackground: true });
  await browser.close();
  console.log(
    `Saved ${file}\nAdd this code to UNLOCK_CODES in Cloudflare: ${code}`,
  );
})();
