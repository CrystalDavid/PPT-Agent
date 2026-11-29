'use client';

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import { Send } from 'lucide-react';
import type { Message } from '../../workflow/restoreSession';

interface InterviewProps {
  messages: Message[];
  isLoading: boolean;
  onSend: (content: string) => void;
}

export default function Interview({ messages, isLoading, onSend }: InterviewProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <>
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <h2 className="mb-8 text-3xl font-normal text-slate-800">开始创建你的演示文稿</h2>
            <ChatInput onSend={onSend} disabled={isLoading} className="max-w-[680px]" />
          </div>
        ) : (
          <ChatMessages messages={messages} isLoading={isLoading} />
        )}
        <div ref={bottomRef} />
      </div>
      {messages.length > 0 && (
        <div className="shrink-0 px-6 pb-6">
          <ChatInput onSend={onSend} disabled={isLoading} className="max-w-[680px]" />
        </div>
      )}
    </>
  );
}

interface ChatMessagesProps {
  messages: Message[];
  isLoading: boolean;
}

function ChatMessages({ messages, isLoading }: ChatMessagesProps) {
  return (
    <div className="space-y-4">
      {messages.map((msg) => (
        <motion.div
          key={msg.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
        >
          <div
            className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
              msg.role === 'user'
                ? 'bg-blue-600 text-white rounded-br-md'
                : 'bg-white border border-slate-100 text-slate-700 rounded-bl-md shadow-sm'
            }`}
          >
            {msg.content}
          </div>
        </motion.div>
      ))}

      {isLoading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex justify-start"
        >
          <div className="bg-white border border-slate-100 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
            <div className="flex gap-1.5">
              <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" />
              <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce [animation-delay:0.15s]" />
              <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce [animation-delay:0.3s]" />
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

interface ChatInputProps {
  onSend: (content: string) => void;
  disabled?: boolean;
  className?: string;
}

function ChatInput({ onSend, disabled, className = '' }: ChatInputProps) {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = '0px';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
  }, [value]);

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className={`mx-auto w-full max-w-2xl ${className}`}
    >
      <div className="flex items-end gap-3 rounded-[24px] border border-slate-200 bg-white px-4 py-2.5 shadow-sm transition-all focus-within:border-blue-300 focus-within:shadow-md">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入你的演示文稿主题吧~"
          rows={1}
          className="max-h-[160px] min-h-[30px] flex-1 resize-none overflow-y-auto bg-transparent py-1 text-[17px] leading-7 text-slate-700 outline-none placeholder:text-slate-400"
          disabled={disabled}
        />
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-35"
          title="发送"
        >
          <Send size={18} />
        </button>
      </div>
    </motion.form>
  );
}
