const fs = require('node:fs');
const { exportPath } = require('../storage/outputPaths');

function exportHtmlBundle(session) {
  const { renderedPages } = session;
  if (!renderedPages || renderedPages.length === 0) {
    throw new Error('没有已渲染的页面');
  }

  const pagesHtml = renderedPages.map((p) => `
    <div class="slide-wrapper">
      <div class="slide-label">第 ${escapeHtml(String(p.page_number))} 页 — ${escapeHtml(String(p.title ?? ''))}</div>
      <div class="slide-frame">
        ${slideFrame(p)}
      </div>
    </div>
  `).join('\n');

  const bundleHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>PPT Agent - 演示文稿</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background: #f1f5f9; font-family: "PingFang SC", sans-serif; padding: 40px; max-width: 1100px; margin: 0 auto; }
    h1 { color: #1e293b; margin-bottom: 32px; font-size: 24px; }
    .slide-wrapper { margin-bottom: 48px; }
    .slide-label { color: #64748b; font-size: 14px; margin-bottom: 8px; }
    .slide-frame {
      position: relative;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 24px rgba(0,0,0,0.1);
      background: #fff;
      aspect-ratio: 16 / 9;
    }
    .slide-frame iframe {
      display: block;
      width: 1280px;
      height: 720px;
      border: none;
      transform-origin: top left;
    }
  </style>
</head>
<body>
  <h1>PPT Agent - 演示文稿预览</h1>
  ${pagesHtml}
  <script>
    function scaleFrames() {
      document.querySelectorAll('.slide-frame').forEach(function(frame) {
        var iframe = frame.querySelector('iframe');
        if (!iframe) return;
        var scale = frame.clientWidth / 1280;
        iframe.style.transform = 'scale(' + scale + ')';
      });
    }
    window.addEventListener('load', scaleFrames);
    window.addEventListener('resize', scaleFrames);
  </script>
</body>
</html>`;

  const { filename, filepath } = exportPath(session, 'html');
  fs.writeFileSync(filepath, bundleHtml, 'utf8');

  return { filename, filepath };
}

function slideFrame(page) {
  const html = page.html || (page.svg ? svgToHtml(page.svg) : '');
  return `<iframe sandbox="allow-scripts" srcdoc="${escapeHtml(html)}" width="1280" height="720" frameborder="0" scrolling="no"></iframe>`;
}

function svgToHtml(svg) {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  html, body { margin: 0; padding: 0; width: 1280px; height: 720px; overflow: hidden; background: #fff; }
  svg { display: block; width: 1280px; height: 720px; }
</style>
</head>
<body>
${svg}
</body>
</html>`;
}

function escapeHtml(html) {
  return html
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

module.exports = { exportHtmlBundle, slideFrame, svgToHtml };
