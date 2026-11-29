/**
 * 前端 API 调用封装
 * 所有请求直接调用后端，绕过 Next.js 代理（避免代理超时导致数据丢失）
 */

import type { SessionState } from '../workflow/restoreSession';

const BACKEND_ORIGIN = (process.env.NEXT_PUBLIC_BACKEND_ORIGIN || 'http://localhost:3001').replace(/\/$/, '');
const API = (process.env.NEXT_PUBLIC_WORKFLOW_API || `${BACKEND_ORIGIN}/api/workflow`).replace(/\/$/, '');

// These POST requests change session state. A lost response must not replay a completed action.
async function postWorkflow<T>(route: string, payload: Record<string, unknown>): Promise<T> {
  const response = await fetch(API + route, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error || `HTTP ${response.status}`);
  }
  return response.json();
}

export interface ChatResponse {
  sessionId: string;
  stage: string;
  interviewStep: number;
  reply: string;
  action: string;
  brief: Record<string, unknown> | null;
}

export interface BriefResponse {
  sessionId: string;
  brief: Record<string, unknown>;
}

export interface OutlineResponse {
  sessionId: string;
  stage: string;
  outline: Record<string, unknown>;
}

export interface PlanningResponse {
  sessionId: string;
  stage: string;
  planning: Record<string, unknown>;
}

export interface ExportResponse {
  sessionId: string;
  filename: string;
  downloadUrl: string;
}

export interface SessionImportResponse {
  sessionId: string;
  stage: string;
  session: SessionState;
}

export function sendMessage(sessionId: string | null, message: string): Promise<ChatResponse> {
  return postWorkflow('/chat', { sessionId, message });
}

export function refineBrief(sessionId: string, feedback: string): Promise<BriefResponse> {
  return postWorkflow('/brief/refine', { sessionId, feedback });
}

export function generateOutline(sessionId: string): Promise<OutlineResponse> {
  return postWorkflow('/outline', { sessionId });
}

export function refineOutline(sessionId: string, feedback: string): Promise<OutlineResponse> {
  return postWorkflow('/outline/refine', { sessionId, feedback });
}

export function generatePlanningDraft(sessionId: string): Promise<PlanningResponse> {
  return postWorkflow('/planning', { sessionId });
}

export function refinePlanningPage(sessionId: string, pageNumber: number, feedback: string): Promise<PlanningResponse> {
  return postWorkflow('/planning/refine', { sessionId, pageNumber, feedback });
}

export function refinePlanningAll(sessionId: string, feedback: string): Promise<PlanningResponse> {
  return postWorkflow('/planning/refine-all', { sessionId, feedback });
}

export function renderSinglePage(sessionId: string, pageNumber: number): Promise<{ svg?: string; html: string }> {
  return postWorkflow('/render/page', { sessionId, pageNumber });
}

export function modifyRenderedPage(sessionId: string, pageNumber: number, instruction: string): Promise<{ svg?: string; html: string }> {
  return postWorkflow('/render/modify', { sessionId, pageNumber, instruction });
}

export function exportHtml(sessionId: string): Promise<ExportResponse> {
  return postWorkflow('/export/html', { sessionId });
}

export function exportPdf(sessionId: string): Promise<ExportResponse> {
  return postWorkflow('/export/pdf', { sessionId });
}

export function exportPptx(sessionId: string): Promise<ExportResponse> {
  return postWorkflow('/export/pptx', { sessionId });
}

export function exportSession(sessionId: string): Promise<ExportResponse> {
  return postWorkflow('/session/export', { sessionId });
}

export function importSessionFile(payload: unknown): Promise<SessionImportResponse> {
  return postWorkflow('/session/import', { payload });
}

export function downloadExport(downloadUrl: string) {
  const a = document.createElement('a');
  a.href = `${BACKEND_ORIGIN}${downloadUrl}`;
  a.download = '';
  document.body.appendChild(a);
  a.click();
  a.remove();
}
