const path = require('node:path');
const fs = require('node:fs');

const outputDir = path.resolve(__dirname, '../../output');

function ensureOutputDir() {
  fs.mkdirSync(outputDir, { recursive: true });
}

function exportPath(session, extension) {
  ensureOutputDir();
  const filename = `ppt-agent-${session.id.slice(0, 8)}-${Date.now()}.${extension}`;
  return { filename, filepath: path.join(outputDir, filename) };
}

module.exports = { outputDir, ensureOutputDir, exportPath };
