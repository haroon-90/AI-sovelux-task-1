'use client';

import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  AlertCircle,
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Copy,
  RotateCcw,
  Send,
} from 'lucide-react';
import {
  SAMPLE_QUESTIONS,
  type ChatMessage,
  type ExpectedScope,
  type KnowledgeSheet,
} from '@/lib/knowledge';

interface ChatWorkspaceProps {
  sheet: KnowledgeSheet;
  messages: ChatMessage[];
  isSending: boolean;
  onSendQuestion: (question: string) => Promise<void>;
  onClearChat: () => void;
  onSaveToLog: (
    question: string,
    assistantMsg: ChatMessage,
    expectedScope: ExpectedScope
  ) => void;
  onOpenSheet: () => void;
  onOpenTestLog: () => void;
}

export default function ChatWorkspace({
  sheet,
  messages,
  isSending,
  onSendQuestion,
  onClearChat,
  onSaveToLog,
  onOpenSheet,
  onOpenTestLog,
}: ChatWorkspaceProps) {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isSending]);

  async function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;
    setInput('');
    await onSendQuestion(trimmed);
    textareaRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  }

  async function handleCopy(msg: ChatMessage) {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedId(msg.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === msg.id ? null : prev));
      }, 1800);
    } catch {
      // Ignore clipboard failure silently in restricted contexts
    }
  }

  function findPrecedingUserQuestion(assistantIndex: number): string {
    for (let i = assistantIndex - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'user') return messages[i].text;
    }
    return '';
  }

  const hasConversation = messages.length > 0;

  return (
    <div className="space-y-8">
      {/* Compact editorial hero strip */}
      <section className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between pb-6 border-b border-zinc-200">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-zinc-500">
            Active topic · {sheet.topicName} · {sheet.lastVerifiedLabel}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-900">
            Ask only what’s on the sheet.
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
            This assistant answers beginner-friendly questions strictly from the
            verified information sheet and clearly declines anything unavailable instead
            of guessing.
          </p>
        </div>

        <div className="flex items-center gap-5 shrink-0">
          <button
            type="button"
            onClick={onOpenSheet}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Edit knowledge sheet
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Main balanced 2-column split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Chat Thread Panel */}
        <section
          aria-label="Assistant chat"
          className="lg:col-span-8 flex flex-col bg-white border border-zinc-200 rounded-xl overflow-hidden min-h-[540px] lg:h-[640px]"
        >
          {/* Minimal panel header */}
          <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-zinc-200 bg-zinc-50/70">
            <div className="flex items-center gap-2 text-xs text-zinc-600 min-w-0">
              <span className="font-medium text-zinc-900 truncate">
                {sheet.topicName} Assistant
              </span>
              <span aria-hidden="true" className="text-zinc-300">
                ·
              </span>
              <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                {sheet.sections.length} sections loaded
              </span>
            </div>

            {hasConversation && (
              <button
                type="button"
                onClick={onClearChat}
                disabled={isSending}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear chat
              </button>
            )}
          </div>

          {/* Scrollable message list */}
          <div className="flex-1 overflow-y-auto px-5 py-6 space-y-6">
            {!hasConversation ? (
              <div className="h-full flex flex-col justify-center max-w-xl mx-auto py-8 space-y-6">
                <div className="space-y-2">
                  <h2 className="font-display text-xl font-semibold text-zinc-900">
                    Try a question to test grounding
                  </h2>
                  <p className="text-sm text-zinc-600 leading-relaxed">
                    Select one of the prompts below or type your own question. Ask about
                    a missing detail—like office address or stipend—to see the fallback
                    response.
                  </p>
                </div>

                <div className="divide-y divide-zinc-200 border-t border-b border-zinc-200">
                  {SAMPLE_QUESTIONS.slice(0, 4).map((item) => (
                    <button
                      key={item.text}
                      type="button"
                      onClick={() => void onSendQuestion(item.text)}
                      disabled={isSending}
                      className="w-full py-3.5 flex items-center justify-between gap-4 text-left group hover:bg-zinc-50 px-2 -mx-2 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-sm font-medium text-zinc-900 group-hover:text-blue-700 transition-colors">
                          {item.text}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {item.expectedScope === 'in_scope'
                            ? 'Expected: grounded in sheet'
                            : 'Expected: out-of-scope fallback'}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-blue-700 shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg, idx) => {
                  if (msg.role === 'user') {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-[85%] sm:max-w-[75%] bg-zinc-100 text-zinc-900 px-4 py-3 rounded-xl rounded-br-sm">
                          <p className="text-sm leading-relaxed whitespace-pre-wrap">
                            {msg.text}
                          </p>
                          <p className="mt-1.5 text-[11px] text-zinc-500 font-mono tabular-nums text-right">
                            You · {msg.timestamp}
                          </p>
                        </div>
                      </div>
                    );
                  }

                  const userQuestion = findPrecedingUserQuestion(idx);
                  const isGrounded = msg.status === 'grounded';
                  const isOutOfScope = msg.status === 'out_of_scope';

                  return (
                    <article
                      key={msg.id}
                      className="pb-6 border-b border-zinc-100 last:border-b-0 space-y-3"
                    >
                      {/* Unboxed grounding metadata line */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        {msg.isError ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-red-700">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Request error
                          </span>
                        ) : isGrounded ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Grounded in sheet
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Out of scope · Fallback
                          </span>
                        )}

                        {msg.matchedSections && msg.matchedSections.length > 0 && (
                          <>
                            <span aria-hidden="true" className="text-zinc-300">
                              ·
                            </span>
                            <span className="text-zinc-500">
                              {msg.matchedSections.join(', ')}
                            </span>
                          </>
                        )}

                        <span aria-hidden="true" className="text-zinc-300">
                          ·
                        </span>
                        <span className="text-zinc-400 font-mono tabular-nums">
                          {msg.timestamp}
                        </span>
                      </div>

                      {/* Assistant prose */}
                      <div
                        className={`text-sm sm:text-[15px] leading-relaxed assistant-prose ${
                          msg.isError ? 'text-red-700' : 'text-zinc-800'
                        }`}
                      >
                        <ReactMarkdown>{msg.text}</ReactMarkdown>
                      </div>

                      {/* Quiet action row */}
                      {!msg.isError && (
                        <div className="flex flex-wrap items-center gap-4 pt-1">
                          <button
                            type="button"
                            onClick={() => void handleCopy(msg)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-700" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                Copy
                              </>
                            )}
                          </button>

                          {userQuestion && (
                            <button
                              type="button"
                              onClick={() =>
                                onSaveToLog(
                                  userQuestion,
                                  msg,
                                  isOutOfScope ? 'out_of_scope' : 'in_scope'
                                )
                              }
                              disabled={msg.savedToLog}
                              className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                                msg.savedToLog
                                  ? 'text-emerald-700 cursor-default'
                                  : 'text-zinc-500 hover:text-blue-700 cursor-pointer'
                              }`}
                            >
                              {msg.savedToLog ? (
                                <>
                                  <BookmarkCheck className="w-3.5 h-3.5" />
                                  Saved to test log
                                </>
                              ) : (
                                <>
                                  <BookmarkPlus className="w-3.5 h-3.5" />
                                  Save to test log
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      )}

                      {/* Follow-up suggestions */}
                      {!msg.isError &&
                        msg.suggestedQuestions &&
                        msg.suggestedQuestions.length > 0 && (
                          <div className="pt-2 space-y-1.5">
                            <p className="text-xs text-zinc-500">Suggested follow-ups</p>
                            <div className="flex flex-wrap gap-2">
                              {msg.suggestedQuestions.map((followUp) => (
                                <button
                                  key={followUp}
                                  type="button"
                                  onClick={() => void onSendQuestion(followUp)}
                                  disabled={isSending}
                                  className="px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-lg transition-colors text-left cursor-pointer disabled:opacity-50"
                                >
                                  {followUp}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                    </article>
                  );
                })}

                {isSending && (
                  <div className="space-y-2 py-2" aria-live="polite">
                    <p className="text-xs font-medium text-zinc-500">
                      Checking the knowledge sheet…
                    </p>
                    <div className="space-y-2 max-w-md">
                      <div className="h-3 bg-zinc-100 rounded w-11/12 animate-pulse" />
                      <div className="h-3 bg-zinc-100 rounded w-4/5 animate-pulse" />
                    </div>
                  </div>
                )}
              </>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-zinc-200 bg-white p-4 space-y-2.5"
          >
            <div className="flex items-end gap-3">
              <label htmlFor="chat-question-input" className="sr-only">
                Ask a question about {sheet.topicName}
              </label>
              <textarea
                id="chat-question-input"
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={2}
                maxLength={1000}
                placeholder={`Ask about ${sheet.topicName}…`}
                disabled={isSending}
                className="flex-1 resize-none rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:bg-zinc-50"
              />
              <button
                type="submit"
                disabled={isSending || !input.trim()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 h-[44px] rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-zinc-200 disabled:text-zinc-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
                Send
              </button>
            </div>
            <div className="flex items-center justify-between gap-4 text-xs text-zinc-500">
              <span>Press Enter to send, Shift+Enter for a new line.</span>
              <span className="font-mono tabular-nums shrink-0">
                {input.length}/1000
              </span>
            </div>
          </form>
        </section>

        {/* Borderless Right Reference Rail */}
        <aside className="lg:col-span-4 space-y-8">
          {/* Sample prompts including out-of-scope */}
          <div className="space-y-3">
            <h2 className="font-display text-sm font-semibold text-zinc-900">
              Sample Questions
            </h2>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Click any prompt to ask the assistant live, including two questions meant
              to trigger the fallback.
            </p>
            <div className="divide-y divide-zinc-200 border-t border-b border-zinc-200">
              {SAMPLE_QUESTIONS.map((item) => (
                <button
                  key={item.text}
                  type="button"
                  onClick={() => void onSendQuestion(item.text)}
                  disabled={isSending}
                  className="w-full py-2.5 flex items-start justify-between gap-3 text-left hover:text-blue-700 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <span className="text-sm text-zinc-800 hover:text-blue-700 leading-snug">
                    {item.text}
                  </span>
                  <span
                    className={`text-[11px] font-medium whitespace-nowrap shrink-0 pt-0.5 ${
                      item.expectedScope === 'in_scope'
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {item.expectedScope === 'in_scope' ? 'In scope' : 'Fallback'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Covered topics */}
          <div className="space-y-3 pt-2 border-t border-zinc-200">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-zinc-900">
                Covered in Sheet
              </h2>
              <span className="text-xs font-mono tabular-nums text-zinc-500">
                {sheet.sections.length} sections
              </span>
            </div>
            <ul className="space-y-1.5 text-sm text-zinc-600">
              {sheet.sections.map((section, idx) => (
                <li key={section.id} className="flex items-baseline gap-2">
                  <span className="font-mono text-xs text-zinc-400 tabular-nums shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span>{section.title}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={onOpenSheet}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 transition-colors cursor-pointer"
            >
              Inspect or edit source text
            </button>
          </div>

          {/* Explicitly unavailable topics */}
          <div className="space-y-3 pt-2 border-t border-zinc-200">
            <h2 className="font-display text-sm font-semibold text-zinc-900">
              Not Available (Will Decline)
            </h2>
            <ul className="space-y-1.5 text-xs text-zinc-600 leading-relaxed">
              {sheet.unavailableTopics.map((topic, idx) => (
                <li key={`${topic}-${idx}`} className="flex items-baseline gap-2">
                  <span aria-hidden="true" className="text-zinc-400">
                    —
                  </span>
                  <span>{topic}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={onOpenTestLog}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 transition-colors cursor-pointer"
            >
              Open 8-question test log
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
