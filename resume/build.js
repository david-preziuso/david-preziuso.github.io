// Renders resume/resume.html to david-preziuso-resume.pdf and checks it fits on
// one Letter page. Usage: node resume/build.js   (needs Playwright with Chromium)
const path = require("path");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto("file://" + path.join(__dirname, "resume.html"));
  await page.emulateMedia({ media: "print" });
  // Lay the page out at Letter's printable width (8.5in x 11in minus the margins
  // in --page-margin-x / --page-margin-y) and compare its height to the room left
  const read = (name) =>
    page.evaluate((n) => parseFloat(getComputedStyle(document.body).getPropertyValue(n)), name);
  const marginX = await read("--page-margin-x");
  const marginY = await read("--page-margin-y");
  await page.setViewportSize({ width: Math.round((8.5 - marginX) * 96), height: 1056 });
  const used = await page.evaluate(() => document.body.scrollHeight);
  const room = (11 - marginY) * 96;
  const out = path.join(__dirname, "..", "david-preziuso-resume.pdf");
  await page.pdf({ path: out, format: "Letter", preferCSSPageSize: true, printBackground: true });
  await browser.close();
  const pt = (px) => Math.round(px * 0.75);
  console.log(`Wrote ${out}: content ${pt(used)}pt of ${pt(room)}pt available`);
  if (used > room) console.log(`Too long by ${pt(used - room)}pt: it will spill onto a second page`);
})();
