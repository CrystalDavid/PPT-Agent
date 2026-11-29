const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { createSession, getSession, importSession, serializeSession, saveSessionFile } = require('../storage/sessions');
const { handleInterviewMessage, refineBrief } = require('../generation/interview');
const { generateOutline, refineOutline } = require('../generation/outline');
const { generatePlanning, refinePlanningPage, refinePlanningAll } = require('../generation/planning');
const { renderPage, renderAllPages, modifyPage } = require('../generation/render');
const { exportHtmlBundle } = require('../exports/html');
const { exportPdf } = require('../exports/pdf');
const { exportPptx } = require('../exports/pptx');

const { outputDir: OUTPUT_DIR } = require('../storage/outputPaths');

// ============================================================
// 统一对话入口
// ============================================================
router.post('/workflow/chat', async (req, res) => {
  try {
    const { sessionId, message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: '消息不能为空' });
    }

    let session;
    if (sessionId) session = getSession(sessionId);
    if (!session) {
      const id = uuidv4();
      session = createSession(id);
    }

    session.messages.push({ role: 'user', content: message.trim(), timestamp: Date.now() });

    let result;
    if (session.stage === 'interview') {
      result = await handleInterviewMessage(session, message.trim());
    } else {
      result = { reply: '请使用对应阶段的专用端点', action: 'pending' };
    }

    session.messages.push({ role: 'assistant', content: result.reply, timestamp: Date.now() });

    res.json({
      sessionId: session.id,
      stage: session.stage,
      interviewStep: session.interviewStep,
      reply: result.reply,
      action: result.action,
      brief: result.brief || null,
    });
  } catch (err) {
    console.error('Workflow chat error:', err);
    res.status(500).json({ error: err.message || '服务器内部错误' });
  }
});

// ============================================================
// Session import / export
// ============================================================
router.post('/workflow/session/export', (req, res) => {
  try {
    const { sessionId } = req.body;
    const session = getSession(sessionId);
    if (!session) return res.status(404).json({ error: '会话不存在' });

    const filename = saveSessionFile(session);
    res.json({ sessionId: session.id, filename, downloadUrl: `/api/export/download/${filename}` });
  } catch (err) {
    console.error('Session export error:', err);
    res.status(500).json({ error: err.message || '导出会话失败' });
  }
});

router.post('/workflow/session/import', (req, res) => {
  try {
    const payload = req.body?.payload || req.body;
    const snapshot = payload?.format === 'ppt-agent-session' ? payload.session : payload?.session || payload;
    if (!snapshot || typeof snapshot !== 'object') {
      return res.status(400).json({ error: '无效的会话文件' });
    }

    const session = importSession(uuidv4(), snapshot);
    res.json({
      sessionId: session.id,
      stage: session.stage,
      session: serializeSession(session),
    });
  } catch (err) {
    console.error('Session import error:', err);
    res.status(500).json({ error: err.message || '导入会话失败' });
  }
});

// ============================================================
// Step 1.5: 获取调研底稿
// ============================================================
router.get('/workflow/brief/:sessionId', (req, res) => {
  const session = getSession(req.params.sessionId);
  if (!session) return res.status(404).json({ error: '会话不存在' });
  if (!session.brief) return res.status(404).json({ error: '底稿尚未生成' });
  res.json({ brief: session.brief });
});

// 修改调研底稿
router.post('/workflow/brief/refine', async (req, res) => {
  try {
    const { sessionId, feedback } = req.body;
    const session = getSession(sessionId);
    if (!session) return res.status(404).json({ error: '会话不存在' });
    if (!session.brief) return res.status(400).json({ error: '底稿尚未生成' });

    const brief = await refineBrief(session, feedback);
    res.json({ sessionId: session.id, brief });
  } catch (err) {
    console.error('Brief refine error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// Step 2: 生成大纲
// ============================================================
router.post('/workflow/outline', async (req, res) => {
  try {
    const { sessionId } = req.body;
    const session = getSession(sessionId);
    if (!session) return res.status(404).json({ error: '会话不存在' });
    if (!session.brief) return res.status(400).json({ error: '请先完成访谈生成底稿' });

    const outline = await generateOutline(session);
    res.json({ sessionId: session.id, stage: session.stage, outline });
  } catch (err) {
    console.error('Outline error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.post('/workflow/outline/refine', async (req, res) => {
  try {
    const { sessionId, feedback } = req.body;
    const session = getSession(sessionId);
    if (!session) return res.status(404).json({ error: '会话不存在' });
    if (!session.outline) return res.status(400).json({ error: '请先生成大纲' });

    const outline = await refineOutline(session, feedback);
    res.json({ sessionId: session.id, stage: session.stage, outline });
  } catch (err) {
    console.error('Outline refine error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// Step 3: 生成策划稿
// ============================================================
router.post('/workflow/planning', async (req, res) => {
  try {
    const { sessionId } = req.body;
    const session = getSession(sessionId);
    if (!session) return res.status(404).json({ error: '会话不存在' });
    if (!session.outline) return res.status(400).json({ error: '请先生成大纲' });

    const planning = await generatePlanning(session);
    res.json({ sessionId: session.id, stage: session.stage, planning });
  } catch (err) {
    console.error('Planning error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.post('/workflow/planning/refine', async (req, res) => {
  try {
    const { sessionId, pageNumber, feedback } = req.body;
    const session = getSession(sessionId);
    if (!session) return res.status(404).json({ error: '会话不存在' });
    if (!session.planning) return res.status(400).json({ error: '请先生成策划稿' });

    const planning = await refinePlanningPage(session, pageNumber, feedback);
    res.json({ sessionId: session.id, stage: session.stage, planning });
  } catch (err) {
    console.error('Planning refine error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.post('/workflow/planning/refine-all', async (req, res) => {
  try {
    const { sessionId, feedback } = req.body;
    const session = getSession(sessionId);
    if (!session) return res.status(404).json({ error: '会话不存在' });
    if (!session.planning) return res.status(400).json({ error: '请先生成策划稿' });

    const planning = await refinePlanningAll(session, feedback);
    res.json({ sessionId: session.id, stage: session.stage, planning });
  } catch (err) {
    console.error('Planning refine-all error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// Step 4: 渲染 SVG 页面
// ============================================================
router.post('/workflow/render', async (req, res) => {
  try {
    const { sessionId } = req.body;
    const session = getSession(sessionId);
    if (!session) return res.status(404).json({ error: '会话不存在' });
    if (!session.planning) return res.status(400).json({ error: '请先生成策划稿' });

    const pages = await renderAllPages(session);
    res.json({ sessionId: session.id, stage: session.stage, pages });
  } catch (err) {
    console.error('Render error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 渲染单页
router.post('/workflow/render/page', async (req, res) => {
  try {
    const { sessionId, pageNumber } = req.body;
    const session = getSession(sessionId);
    if (!session) return res.status(404).json({ error: '会话不存在' });

    const result = await renderPage(session, pageNumber);

    // 存储到 session 以便导出使用
    if (!session.renderedPages) session.renderedPages = [];
    const existing = session.renderedPages.find(p => p.page_number === pageNumber);
    if (existing) {
      existing.svg = result.svg;
      existing.html = result.html;
    } else {
      const pages = session.planning?.planning_draft?.pages || session.planning?.pages || [];
      const pageData = pages.find(p => p.page_number === pageNumber);
      session.renderedPages.push({
        page_number: pageNumber,
        title: pageData?.title || `第${pageNumber}页`,
        svg: result.svg,
        html: result.html,
      });
    }

    res.json({ sessionId: session.id, pageNumber, svg: result.svg, html: result.html });
  } catch (err) {
    console.error('Render page error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 修改已渲染的页面
router.post('/workflow/render/modify', async (req, res) => {
  try {
    const { sessionId, pageNumber, instruction } = req.body;
    const session = getSession(sessionId);
    if (!session) return res.status(404).json({ error: '会话不存在' });

    const result = await modifyPage(session, pageNumber, instruction);
    res.json({ sessionId: session.id, pageNumber, svg: result.svg, html: result.html });
  } catch (err) {
    console.error('Render modify error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// Step 5: 导出
// ============================================================
for (const [format, generate] of Object.entries({ html: exportHtmlBundle, pdf: exportPdf, pptx: exportPptx })) {
  router.post(`/workflow/export/${format}`, async (req, res) => {
    try {
      const { sessionId } = req.body;
      const session = getSession(sessionId);
      if (!session) return res.status(404).json({ error: '会话不存在' });
      if (!session.renderedPages) return res.status(400).json({ error: '请先渲染页面' });

      const { filename } = await generate(session);
      res.json({ sessionId, filename, downloadUrl: `/api/export/download/${filename}` });
    } catch (err) {
      console.error(`Export ${format.toUpperCase()} error:`, err);
      res.status(500).json({ error: err.message });
    }
  });
}

// 文件下载
router.get('/export/download/:filename', (req, res) => {
  const { filename } = req.params;

  // 安全检查：防止路径遍历
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return res.status(400).json({ error: '无效的文件名' });
  }

  const filepath = path.join(OUTPUT_DIR, filename);
  if (!fs.existsSync(filepath)) {
    return res.status(404).json({ error: '文件不存在' });
  }

  const ext = path.extname(filename).toLowerCase();
  const mimeTypes = {
    '.html': 'text/html',
    '.json': 'application/json',
    '.pdf': 'application/pdf',
    '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  };

  res.setHeader('Content-Type', mimeTypes[ext] || 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
  fs.createReadStream(filepath).pipe(res);
});

module.exports = router;
