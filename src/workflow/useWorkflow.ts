'use client';

import { useCallback, useRef, useState, type ChangeEvent } from 'react';
import {
  downloadExport,
  exportHtml,
  exportPdf,
  exportPptx,
  exportSession,
  generateOutline,
  generatePlanningDraft,
  importSessionFile,
  refineBrief,
  refineOutline,
  refinePlanningAll,
  refinePlanningPage,
  renderSinglePage,
  sendMessage,
  type ChatResponse,
  type ExportResponse,
} from '../api/client';

import { readWorkflowSession, type Message, type RenderedPage, type SessionState } from './restoreSession';
import { stageLabels, type WorkflowStage } from './stages';
import type { LogEntry } from '../ui/workspace/ActivityLog';

export function useWorkflow() {
  const [showWelcome, setShowWelcome] = useState(true);
  const [stage, setStage] = useState<WorkflowStage>('interview');
  const [activePanel, setActivePanel] = useState<WorkflowStage>('interview');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [brief, setBrief] = useState<Record<string, unknown> | null>(null);
  const [outline, setOutline] = useState<Record<string, unknown> | null>(null);
  const [planning, setPlanning] = useState<Record<string, unknown> | null>(null);
  const [renderedPages, setRenderedPages] = useState<RenderedPage[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const importInputRef = useRef<HTMLInputElement>(null);

  const addLog = useCallback((type: LogEntry['type'], content: string) => {
    setLogs((prev) => [...prev, { id: `${Date.now()}-${Math.random()}`, timestamp: Date.now(), type, content }]);
  }, []);

  const resetWorkflow = useCallback(() => {
    setStage('interview');
    setActivePanel('interview');
    setMessages([]);
    setSessionId(null);
    setBrief(null);
    setOutline(null);
    setPlanning(null);
    setRenderedPages([]);
    setIsLoading(false);
    setIsExporting(false);
    setLogs([]);
  }, []);

  const handleStartNew = () => {
    resetWorkflow();
    setShowWelcome(false);
  };

  const handleImportClick = () => {
    importInputRef.current?.click();
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setIsImporting(true);
    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      const data = await importSessionFile(payload);
      restoreSession(data.sessionId, data.session);
      setShowWelcome(false);
      setLogs([{ id: `${Date.now()}`, timestamp: Date.now(), type: 'info', content: `已导入会话文件：${file.name}` }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '导入失败';
      window.alert(`导入旧会话失败：${msg}`);
    } finally {
      setIsImporting(false);
    }
  };

  const restoreSession = (nextSessionId: string, imported: SessionState) => {
    const session = readWorkflowSession(imported);
    setSessionId(nextSessionId);
    setStage(session.stage);
    setActivePanel(session.stage);
    setMessages(session.messages);
    setBrief(session.brief);
    setOutline(session.outline);
    setPlanning(session.planning);
    setRenderedPages(session.pages);
    setIsLoading(false);
    setIsExporting(false);
  };

  const handleStageClick = (clickedStage: WorkflowStage) => {
    setActivePanel(clickedStage);
    addLog('info', `切换到：${stageLabels[clickedStage]}`);
  };

  const handleSend = async (content: string) => {
    const userMsg: Message = { id: Date.now().toString(), role: 'user', content, timestamp: Date.now() };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);
    addLog('request', `用户输入：${content}`);

    try {
      const data: ChatResponse = await sendMessage(sessionId, content);
      if (data.sessionId) setSessionId(data.sessionId);
      if (data.brief) {
        setBrief(data.brief);
        setStage('brief');
        setActivePanel('brief');
        addLog('info', '调研底稿已生成');
      }
      addLog('response', data.reply.substring(0, 200) + (data.reply.length > 200 ? '...' : ''));
      setMessages((prev) => [...prev, { id: `${Date.now() + 1}`, role: 'assistant', content: data.reply, timestamp: Date.now() }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '请求失败';
      addLog('error', msg);
      setMessages((prev) => [...prev, { id: `${Date.now() + 1}`, role: 'assistant', content: `出现错误：${msg}`, timestamp: Date.now() }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefineBrief = async (feedback: string) => {
    if (!sessionId) return;
    setIsLoading(true);
    addLog('request', `修改底稿：${feedback}`);
    try {
      const data = await refineBrief(sessionId, feedback);
      setBrief(data.brief);
      addLog('info', '底稿已更新');
    } catch (err) {
      addLog('error', err instanceof Error ? err.message : '修改失败');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmBrief = () => {
    addLog('info', '确认调研底稿，进入大纲阶段');
    setStage('outline');
    setActivePanel('outline');
    if (!outline) handleGenerateOutline();
  };

  const handleGenerateOutline = async () => {
    if (!sessionId) return;
    setIsLoading(true);
    addLog('request', '生成大纲...');
    try {
      const data = await generateOutline(sessionId);
      setOutline(data.outline);
      setStage('outline');
      addLog('info', '大纲已生成');
    } catch (err) {
      addLog('error', err instanceof Error ? err.message : '生成失败');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefineOutline = async (feedback: string) => {
    if (!sessionId) return;
    setIsLoading(true);
    addLog('request', `修改大纲：${feedback}`);
    try {
      const data = await refineOutline(sessionId, feedback);
      setOutline(data.outline);
      addLog('info', '大纲已更新');
    } catch (err) {
      addLog('error', err instanceof Error ? err.message : '修改失败');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmOutline = () => {
    addLog('info', '确认大纲，进入策划稿阶段');
    setStage('planning');
    setActivePanel('planning');
    if (!planning) handleGeneratePlanning();
  };

  const handleGeneratePlanning = async () => {
    if (!sessionId) return;
    setIsLoading(true);
    addLog('request', '生成策划稿...');
    try {
      const data = await generatePlanningDraft(sessionId);
      setPlanning(data.planning);
      setStage('planning');
      addLog('info', '策划稿已生成');
    } catch (err) {
      addLog('error', err instanceof Error ? err.message : '生成失败');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefinePlanningPage = async (pageNumber: number, feedback: string) => {
    if (!sessionId) return;
    setIsLoading(true);
    addLog('request', `修改策划稿第 ${pageNumber} 页：${feedback}`);
    try {
      const data = await refinePlanningPage(sessionId, pageNumber, feedback);
      setPlanning(data.planning);
      addLog('info', `第 ${pageNumber} 页已更新`);
    } catch (err) {
      addLog('error', err instanceof Error ? err.message : '修改失败');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefinePlanningAll = async (feedback: string) => {
    if (!sessionId) return;
    setIsLoading(true);
    addLog('request', `修改整体策划稿：${feedback}`);
    try {
      const data = await refinePlanningAll(sessionId, feedback);
      setPlanning(data.planning);
      addLog('info', '策划稿已整体更新');
    } catch (err) {
      addLog('error', err instanceof Error ? err.message : '修改失败');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRenderPages = async () => {
    if (!sessionId || !planning) return;
    setIsLoading(true);
    setStage('render');
    setActivePanel('render');
    addLog('request', '开始逐页生成 SVG...');

    const planData = (planning as { planning_draft?: { pages: { page_number: number; title: string }[] } }).planning_draft
      || planning as { pages: { page_number: number; title: string }[] };
    const pageList = Array.isArray((planData as Record<string, unknown>).pages)
      ? (planData as { pages: { page_number: number; title: string }[] }).pages
      : [];

    const rendered: RenderedPage[] = [];
    try {
      for (const page of pageList) {
        addLog('info', `生成第 ${page.page_number} 页 SVG：${page.title}...`);
        const result = await renderSinglePage(sessionId, page.page_number);
        rendered.push({ page_number: page.page_number, title: page.title, svg: result.svg, html: result.html });
        setRenderedPages([...rendered]);
      }
      setStage('export');
      addLog('info', `SVG 生成完成，共 ${rendered.length} 页`);
    } catch (err) {
      addLog('error', `生成第 ${rendered.length + 1} 页 SVG 失败：${err instanceof Error ? err.message : '未知错误'}`);
      if (rendered.length > 0) {
        addLog('info', `已成功渲染 ${rendered.length} 页，可以先预览已完成的部分`);
        setStage('export');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = async (label: string, generate: (id: string) => Promise<ExportResponse>) => {
    if (!sessionId) return;
    setIsExporting(true);
    addLog('request', `导出${label}...`);
    try {
      const { filename, downloadUrl } = await generate(sessionId);
      downloadExport(downloadUrl);
      addLog('info', `${label}已生成：${filename}`);
    } catch (err) {
      addLog('error', err instanceof Error ? err.message : '导出失败');
    } finally {
      setIsExporting(false);
    }
  };

  const confirmPreview = () => {
    addLog('info', '确认 SVG 预览效果，进入导出交付');
    setStage('export');
    setActivePanel('export');
  };

  return {
    showWelcome,
    stage,
    activePanel,
    messages,
    isLoading,
    isImporting,
    sessionId,
    brief,
    outline,
    planning,
    renderedPages,
    isExporting,
    logs,
    importInputRef,
    handleStartNew,
    handleImportClick,
    handleImportFile,
    handleStageClick,
    handleSend,
    handleConfirmBrief,
    handleRefineBrief,
    handleGenerateOutline,
    handleRefineOutline,
    handleConfirmOutline,
    handleGeneratePlanning,
    handleRefinePlanningPage,
    handleRefinePlanningAll,
    handleRenderPages,
    setActivePanel,
    setRenderedPages,
    addLog,
    confirmPreview,
    downloadHtml: () => handleExport('HTML', exportHtml),
    downloadPdf: () => handleExport('PDF', exportPdf),
    downloadPptx: () => handleExport('可编辑 PPTX', exportPptx),
    downloadSession: () => handleExport('会话数据', exportSession),
  };
}
