import type { WorkflowStage } from './stages';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface RenderedPage {
  page_number: number;
  title: string;
  svg?: string;
  html: string;
}

export interface SessionState {
  id: string;
  stage: WorkflowStage;
  interviewStep?: number;
  topic?: string;
  messages?: unknown[];
  context?: Record<string, unknown>;
  brief?: Record<string, unknown> | null;
  outline?: Record<string, unknown> | null;
  planning?: Record<string, unknown> | null;
  renderedPages?: RenderedPage[];
  createdAt?: number;
  importedAt?: number | null;
}

export function readWorkflowSession(session: SessionState) {
  return {
    stage: session.stage,
    messages: normalizeMessages(session.messages),
    brief: recordOrNull(session.brief),
    outline: recordOrNull(session.outline),
    planning: recordOrNull(session.planning),
    pages: normalizeRenderedPages(session.renderedPages),
  };
}

function recordOrNull(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function normalizeMessages(value: unknown): Message[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item, index) => {
    if (!item || typeof item !== 'object') return [];
    const source = item as Partial<Message>;
    if (source.role !== 'user' && source.role !== 'assistant') return [];
    return [{
      id: typeof source.id === 'string' ? source.id : `imported-${index}`,
      role: source.role,
      content: typeof source.content === 'string' ? source.content : '',
      timestamp: typeof source.timestamp === 'number' ? source.timestamp : Date.now() + index,
    }];
  });
}

function normalizeRenderedPages(value: unknown): RenderedPage[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const source = item as Partial<RenderedPage>;
    if (typeof source.page_number !== 'number') return [];
    return [{
      page_number: source.page_number,
      title: typeof source.title === 'string' ? source.title : `第 ${source.page_number} 页`,
      svg: typeof source.svg === 'string' ? source.svg : undefined,
      html: typeof source.html === 'string' ? source.html : '',
    }];
  });
}
