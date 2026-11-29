/**
 * In-memory session storage.
 * Production deployments can replace this with Redis or a database.
 */

const fs = require('node:fs');
const path = require('node:path');
const { outputDir, ensureOutputDir } = require('./outputPaths');

const SESSION_EXPORT_VERSION = '2026.6.1';
const sessions = new Map();

function createBaseSession(id) {
  return {
    id,
    stage: 'interview',
    interviewStep: 0,
    topic: '',
    messages: [],
    context: {
      topic: '',
      audience: '',
      purpose: '',
      scene: '',
      highlights: '',
      timeLimit: '',
      pageCount: '',
      materials: '',
      broadSearch: '',
      deepSearch: '',
    },
    brief: null,
    outline: null,
    planning: null,
    renderedPages: [],
    createdAt: Date.now(),
  };
}

function createSession(id) {
  const session = createBaseSession(id);
  sessions.set(id, session);
  return session;
}

function getSession(id) {
  return sessions.get(id);
}

function serializeSession(session) {
  return {
    id: session.id,
    stage: session.stage || 'interview',
    interviewStep: Number.isFinite(session.interviewStep) ? session.interviewStep : 0,
    topic: session.topic || '',
    messages: Array.isArray(session.messages) ? session.messages : [],
    context: session.context && typeof session.context === 'object' ? session.context : {},
    brief: session.brief || null,
    outline: session.outline || null,
    planning: session.planning || null,
    renderedPages: Array.isArray(session.renderedPages) ? session.renderedPages : [],
    createdAt: session.createdAt || Date.now(),
    importedAt: session.importedAt || null,
  };
}

function saveSessionFile(session) {
  ensureOutputDir();
  const shortId = session.id.slice(0, 8);
  const filename = `ppt-agent-session-${shortId}-${Date.now()}.pptagent.json`;
  const filepath = path.join(outputDir, filename);
  const payload = {
    format: 'ppt-agent-session',
    version: SESSION_EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    session: serializeSession(session),
  };

  fs.writeFileSync(filepath, JSON.stringify(payload, null, 2), 'utf8');
  return filename;
}

function importSession(id, snapshot) {
  const source = snapshot?.session || snapshot || {};
  const base = createBaseSession(id);
  const session = {
    ...base,
    stage: restoreStage(source),
    interviewStep: Number.isFinite(source.interviewStep) ? source.interviewStep : base.interviewStep,
    topic: typeof source.topic === 'string' ? source.topic : base.topic,
    messages: Array.isArray(source.messages) ? source.messages : base.messages,
    context: source.context && typeof source.context === 'object' ? source.context : base.context,
    brief: source.brief || null,
    outline: source.outline || null,
    planning: source.planning || null,
    renderedPages: Array.isArray(source.renderedPages) ? source.renderedPages : base.renderedPages,
    createdAt: source.createdAt || base.createdAt,
    importedAt: Date.now(),
  };

  sessions.set(id, session);
  return session;
}

function restoreStage(source) {
  const stages = ['interview', 'brief', 'outline', 'planning', 'render', 'export'];
  if (stages.includes(source.stage)) return source.stage;
  if (Array.isArray(source.renderedPages) && source.renderedPages.length) return 'export';
  if (source.planning) return 'planning';
  if (source.outline) return 'outline';
  if (source.brief) return 'brief';
  return 'interview';
}

// Older session files store the SVG inside the HTML preview.
function getPageSvg(page) {
  if (page.svg) return page.svg;
  const match = String(page.html || '').match(/(<svg[\s\S]*<\/svg>)/i);
  return match ? match[1] : '';
}

module.exports = {
  getPageSvg,
  createSession,
  getSession,
  serializeSession,
  saveSessionFile,
  importSession,
};
