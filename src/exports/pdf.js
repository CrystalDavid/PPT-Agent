const { exportPath } = require('../storage/outputPaths');
const { slideFrame } = require('./html');

let browserPromise = null;

async function getBrowser() {
  if (browserPromise) return browserPromise;
  browserPromise = (async () => {
    const { launch } = await import('puppeteer');
    const browser = await launch({ headless: true });
    browser.once('disconnected', () => { browserPromise = null; });
    return browser;
  })().catch(error => {
    browserPromise = null;
    throw error;
  });
  return browserPromise;
}

async function exportPdf(session) {
  const { renderedPages } = session;
  if (!renderedPages || renderedPages.length === 0) {
    throw new Error('没有已渲染的页面');
  }

  const browser = await getBrowser();

  const slidesHtml = renderedPages.map((p) => {
    return `<div class="page-break">
      ${slideFrame(p)}
    </div>`;
  }).join('\n');

  const wrapperHtml = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  * { margin: 0; padding: 0; }
  body { width: 1280px; }
  .page-break { width: 1280px; height: 720px; overflow: hidden; page-break-after: always; }
  .page-break iframe { display: block; width: 1280px; height: 720px; border: none; }
</style>
</head>
<body>${slidesHtml}</body>
</html>`;

  const page = await browser.newPage();
  try {
    await page.setViewport({ width: 1280, height: 720 });
    await page.setContent(wrapperHtml, { waitUntil: 'networkidle0', timeout: 30000 });
    await page.evaluate(() => new Promise(r => setTimeout(r, 500)));

    const { filename, filepath } = exportPath(session, 'pdf');

    await page.pdf({
      path: filepath,
      width: '1280px',
      height: '720px',
      printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });

    return { filename, filepath };
  } finally {
    await page.close();
  }
}

module.exports = { exportPdf };
