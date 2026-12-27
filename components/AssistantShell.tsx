'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import ChatWorkspace from './ChatWorkspace';
import InstructionsView from './InstructionsView';
import KnowledgeSheetView from './KnowledgeSheetView';
import TestLogView from './TestLogView';
import {
  DEFAULT_ASSISTANT_CONFIG,
  DEFAULT_KNOWLEDGE_SHEET,
  DEFAULT_TEST_CASES,
  type AssistantConfig,
  type AssistantReplyPayload,
  type ChatMessage,
  type ExpectedScope,
  type KnowledgeSheet,
  type TestLogEntry,
} from '@/lib/knowledge';

type ActiveTab = 'chat' | 'sheet' | 'instructions' | 'tests';

const STORAGE_KEYS = {
  sheet: 'groundwork_sheet_v1',
  config: 'groundwork_config_v1',
  messages: 'groundwork_messages_v1',
  tests: 'groundwork_tests_v1',
};

function formatTimeNow(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'chat', label: 'Chat' },
  { id: 'sheet', label: 'Knowledge Sheet' },
  { id: 'instructions', label: 'Instructions' },
  { id: 'tests', label: 'Test Log' },
];

export default function AssistantShell() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const [sheet, setSheet] = useState<KnowledgeSheet>(DEFAULT_KNOWLEDGE_SHEET);
  const [config, setConfig] = useState<AssistantConfig>(DEFAULT_ASSISTANT_CONFIG);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [testEntries, setTestEntries] = useState<TestLogEntry[]>(DEFAULT_TEST_CASES);

  const [isSending, setIsSending] = useState(false);
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [runningEntryId, setRunningEntryId] = useState<string | null>(null);
  const [batchError, setBatchError] = useState<string | null>(null);
  const stopBatchRef = useRef(false);

  // Hydrate persisted state from localStorage after mount
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const savedSheet = localStorage.getItem(STORAGE_KEYS.sheet);
        if (savedSheet) {
          const parsed = JSON.parse(savedSheet) as KnowledgeSheet;
          if (parsed && Array.isArray(parsed.sections)) setSheet(parsed);
        }
        const savedConfig = localStorage.getItem(STORAGE_KEYS.config);
        if (savedConfig) {
          const parsed = JSON.parse(savedConfig) as AssistantConfig;
          if (parsed && Array.isArray(parsed.rules)) setConfig(parsed);
        }
        const savedMessages = localStorage.getItem(STORAGE_KEYS.messages);
        if (savedMessages) {
          const parsed = JSON.parse(savedMessages) as ChatMessage[];
          if (Array.isArray(parsed)) setMessages(parsed);
        }
        const savedTests = localStorage.getItem(STORAGE_KEYS.tests);
        if (savedTests) {
          const parsed = JSON.parse(savedTests) as TestLogEntry[];
          if (Array.isArray(parsed)) setTestEntries(parsed);
        }
      } catch {
        // Fall back to clean defaults if stored JSON is invalid
      } finally {
        if (active) setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.sheet, JSON.stringify(sheet));
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, sheet]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, config]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.messages, JSON.stringify(messages));
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, messages]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.tests, JSON.stringify(testEntries));
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, testEntries]);

  const callAssistantApi = useCallback(
    async (
      question: string,
      history: Array<{ role: 'user' | 'assistant'; text: string }>
    ): Promise<AssistantReplyPayload> => {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          history,
          sheet,
          config,
        }),
      });

      const data = (await res.json()) as Partial<AssistantReplyPayload> & {
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || `Request failed with status ${res.status}.`);
      }

      if (!data.answer || !data.status) {
        throw new Error('The assistant returned an incomplete response.');
      }

      return {
        answer: data.answer,
        status: data.status,
        matchedSections: Array.isArray(data.matchedSections)
          ? data.matchedSections
          : [],
        suggestedQuestions: Array.isArray(data.suggestedQuestions)
          ? data.suggestedQuestions
          : [],
      };
    },
    [sheet, config]
  );

  async function handleSendQuestion(question: string) {
    if (isSending) return;
    const now = formatTimeNow();
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: question,
      timestamp: now,
    };

    const historyForApi = messages
      .filter((m) => !m.isError)
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setIsSending(true);

    try {
      const reply = await callAssistantApi(question, historyForApi);
      const assistantMsg: ChatMessage = {
        id: `asst-${Date.now()}`,
        role: 'assistant',
        text: reply.answer,
        status: reply.status,
        matchedSections: reply.matchedSections,
        suggestedQuestions: reply.suggestedQuestions,
        timestamp: formatTimeNow(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to reach the assistant service. Please try again.',
        isError: true,
        timestamp: formatTimeNow(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsSending(false);
    }
  }

  function handleSaveToLog(
    question: string,
    assistantMsg: ChatMessage,
    expectedScope: ExpectedScope
  ) {
    const newEntry: TestLogEntry = {
      id: `saved-${Date.now()}`,
      question,
      expectedScope,
      actualStatus: assistantMsg.status ?? 'grounded',
      answer: assistantMsg.text,
      matchedSections: assistantMsg.matchedSections ?? [],
      note: 'Saved from live chat.',
      ranAt: formatTimeNow(),
      source: 'chat',
    };
    setTestEntries((prev) => [...prev, newEntry]);
    setMessages((prev) =>
      prev.map((m) => (m.id === assistantMsg.id ? { ...m, savedToLog: true } : m))
    );
  }

  async function runSingleEntry(target: TestLogEntry) {
    setRunningEntryId(target.id);
    setBatchError(null);

    try {
      const reply = await callAssistantApi(target.question, []);
      setTestEntries((prev) =>
        prev.map((entry) =>
          entry.id === target.id
            ? {
                ...entry,
                actualStatus: reply.status,
                answer: reply.answer,
                matchedSections: reply.matchedSections,
                ranAt: formatTimeNow(),
              }
            : entry
        )
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unexpected error while running test.';
      setBatchError(message);
      setTestEntries((prev) =>
        prev.map((entry) =>
          entry.id === target.id
            ? {
                ...entry,
                actualStatus: 'error',
                answer: message,
                matchedSections: [],
                ranAt: formatTimeNow(),
              }
            : entry
        )
      );
      throw err;
    } finally {
      setRunningEntryId(null);
    }
  }

  async function handleRunAllTests() {
    if (isBatchRunning || testEntries.length === 0) return;
    stopBatchRef.current = false;
    setIsBatchRunning(true);
    setBatchError(null);
    setActiveTab('tests');

    const snapshot = [...testEntries];
    setBatchProgress({ current: 0, total: snapshot.length });

    try {
      for (let i = 0; i < snapshot.length; i += 1) {
        if (stopBatchRef.current) break;
        setBatchProgress({ current: i + 1, total: snapshot.length });
        try {
          await runSingleEntry(snapshot[i]);
        } catch {
          // Stop batch on configuration/API error so we don't spam failing requests
          break;
        }
      }
    } finally {
      setIsBatchRunning(false);
      setBatchProgress(null);
      setRunningEntryId(null);
    }
  }

  function handleStopBatch() {
    stopBatchRef.current = true;
  }

  function handleAddCustomTest(
    question: string,
    expectedScope: ExpectedScope,
    note: string
  ) {
    const newEntry: TestLogEntry = {
      id: `custom-${Date.now()}`,
      question,
      expectedScope,
      actualStatus: 'not_run',
      answer: '',
      matchedSections: [],
      note,
      ranAt: null,
      source: 'custom',
    };
    setTestEntries((prev) => [...prev, newEntry]);
  }

  function handleDeleteEntry(entryId: string) {
    setTestEntries((prev) => prev.filter((e) => e.id !== entryId));
  }

  function handleResetPresets() {
    setBatchError(null);
    setTestEntries(DEFAULT_TEST_CASES);
  }

  function selectTab(tab: ActiveTab) {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  }

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-900">
      {/* Top Bar Contract: exactly 3 zones (wordmark, 4 links, 1 primary action) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-zinc-200">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark element */}
          <button
            type="button"
            onClick={() => selectTab('chat')}
            className="font-display text-lg font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Groundwork
          </button>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 h-full"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`relative h-full inline-flex items-center text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-blue-700"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                selectTab('tests');
                if (!isBatchRunning) void handleRunAllTests();
              }}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-medium rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Run Test Suite
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-zinc-700 hover:bg-zinc-100 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Compact mobile dropdown navigation */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile"
            className="md:hidden border-t border-zinc-200 bg-white px-6 py-3 space-y-1"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`block w-full text-left py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                    active ? 'text-blue-700' : 'text-zinc-700 hover:text-zinc-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                selectTab('tests');
                if (!isBatchRunning) void handleRunAllTests();
              }}
              className="mt-2 w-full py-2.5 text-center text-xs font-medium rounded-lg bg-zinc-900 text-white cursor-pointer"
            >
              Run Test Suite
            </button>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-6 lg:px-10 py-8 lg:py-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'chat' && (
              <ChatWorkspace
                sheet={sheet}
                messages={messages}
                isSending={isSending}
                onSendQuestion={handleSendQuestion}
                onClearChat={() => setMessages([])}
                onSaveToLog={handleSaveToLog}
                onOpenSheet={() => selectTab('sheet')}
                onOpenTestLog={() => selectTab('tests')}
              />
            )}

            {activeTab === 'sheet' && (
              <KnowledgeSheetView
                sheet={sheet}
                onChangeSheet={setSheet}
                onJumpToChat={() => selectTab('chat')}
              />
            )}

            {activeTab === 'instructions' && (
              <InstructionsView
                sheet={sheet}
                config={config}
                onChangeConfig={setConfig}
              />
            )}

            {activeTab === 'tests' && (
              <TestLogView
                sheet={sheet}
                entries={testEntries}
                isBatchRunning={isBatchRunning}
                batchProgress={batchProgress}
                runningEntryId={runningEntryId}
                batchError={batchError}
                onRunAll={handleRunAllTests}
                onStopBatch={handleStopBatch}
                onRunSingle={async (id) => {
                  const target = testEntries.find((entry) => entry.id === id);
                  if (!target) return;
                  try {
                    await runSingleEntry(target);
                  } catch {
                    // Error already recorded and displayed inside TestLogView
                  }
                }}
                onAddCustom={handleAddCustomTest}
                onDeleteEntry={handleDeleteEntry}
                onResetPresets={handleResetPresets}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Quiet minimal footer */}
      <footer className="border-t border-zinc-200 bg-white">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-zinc-500">
          <span>
            Groundwork · Sample knowledge sheet is fictional and intended for learning.
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => selectTab('sheet')}
              className="hover:text-zinc-900 transition-colors cursor-pointer"
            >
              Knowledge Sheet
            </button>
            <button
              type="button"
              onClick={() => selectTab('tests')}
              className="hover:text-zinc-900 transition-colors cursor-pointer"
            >
              Test Log
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
