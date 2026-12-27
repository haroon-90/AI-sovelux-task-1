'use client';

import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Play,
  Plus,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import {
  formatTestLogMarkdown,
  type ExpectedScope,
  type KnowledgeSheet,
  type TestLogEntry,
} from '@/lib/knowledge';

interface TestLogViewProps {
  sheet: KnowledgeSheet;
  entries: TestLogEntry[];
  isBatchRunning: boolean;
  batchProgress: { current: number; total: number } | null;
  runningEntryId: string | null;
  batchError: string | null;
  onRunAll: () => Promise<void>;
  onStopBatch: () => void;
  onRunSingle: (entryId: string) => Promise<void>;
  onAddCustom: (question: string, expectedScope: ExpectedScope, note: string) => void;
  onDeleteEntry: (entryId: string) => void;
  onResetPresets: () => void;
}

type FilterValue = 'all' | 'in_scope' | 'out_of_scope';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function TestLogView({
  sheet,
  entries,
  isBatchRunning,
  batchProgress,
  runningEntryId,
  batchError,
  onRunAll,
  onStopBatch,
  onRunSingle,
  onAddCustom,
  onDeleteEntry,
  onResetPresets,
}: TestLogViewProps) {
  const [filter, setFilter] = useState<FilterValue>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');
  const [newExpected, setNewExpected] = useState<ExpectedScope>('in_scope');
  const [newNote, setNewNote] = useState('');

  const filteredEntries = entries.filter((entry) => {
    if (filter === 'all') return true;
    return entry.expectedScope === filter;
  });

  const totalCount = entries.length;
  const runCount = entries.filter((e) => e.actualStatus !== 'not_run').length;
  const groundedCount = entries.filter((e) => e.actualStatus === 'grounded').length;
  const outOfScopeCount = entries.filter((e) => e.actualStatus === 'out_of_scope').length;
  const matchedExpectedCount = entries.filter((e) => {
    if (e.expectedScope === 'in_scope') return e.actualStatus === 'grounded';
    return e.actualStatus === 'out_of_scope';
  }).length;

  function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newQuestion.trim();
    if (!trimmed) return;
    onAddCustom(trimmed, newExpected, newNote.trim());
    setNewQuestion('');
    setNewNote('');
    setNewExpected('in_scope');
    setShowAddForm(false);
  }

  function handleExportMarkdown() {
    const md = formatTestLogMarkdown(sheet, entries);
    triggerDownload('groundwork-test-log.md', md, 'text/markdown;charset=utf-8');
  }

  function handleExportJson() {
    const json = JSON.stringify(
      {
        topic: sheet.topicName,
        exportedAt: new Date().toISOString(),
        entries,
      },
      null,
      2
    );
    triggerDownload('groundwork-test-log.json', json, 'application/json;charset=utf-8');
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between pb-6 border-b border-zinc-200">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-900">
            Test Examples &amp; Evaluation Log
          </h1>
          <p className="text-sm text-zinc-600 leading-relaxed">
            Includes eight preset test questions—six covered by the sheet and two
            out-of-scope fallback checks. Run them live against the assistant to record
            and export real responses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isBatchRunning ? (
            <button
              type="button"
              onClick={onStopBatch}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              Stop run
              {batchProgress
                ? ` (${batchProgress.current}/${batchProgress.total})`
                : ''}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void onRunAll()}
              disabled={entries.length === 0 || runningEntryId !== null}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-zinc-200 disabled:text-zinc-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Run all live ({entries.length})
            </button>
          )}
        </div>
      </section>

      {/* Unboxed tabular summary strip */}
      <section
        aria-label="Test summary"
        className="grid grid-cols-2 sm:grid-cols-5 gap-6 pb-6 border-b border-zinc-200"
      >
        <div>
          <p className="text-xs text-zinc-500">Total examples</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
            {totalCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-zinc-500">Run live</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
            {runCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-zinc-500">Grounded</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            {groundedCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-zinc-500">Fallback</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
            {outOfScopeCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-zinc-500">Matched expected</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
            {matchedExpectedCount}/{runCount || totalCount}
          </p>
        </div>
      </section>

      {/* Error banner if live call failed */}
      {batchError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-4 rounded-xl border border-red-200 bg-red-50/60 text-sm text-red-800"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <p>{batchError}</p>
        </div>
      )}

      {/* Toolbar: Segmented Filter + Export & Add Actions */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'in_scope', label: 'In scope' },
              { id: 'out_of_scope', label: 'Out of scope' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add question
          </button>
          <button
            type="button"
            onClick={handleExportMarkdown}
            disabled={entries.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 disabled:opacity-50 text-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Markdown
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            disabled={entries.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 disabled:opacity-50 text-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={onResetPresets}
            disabled={isBatchRunning}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset 8 presets
          </button>
        </div>
      </div>

      {/* Inline Add Custom Test Question Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="p-5 rounded-xl border border-zinc-200 bg-white space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-zinc-900">
            Add Custom Test Question
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8 space-y-1.5">
              <label
                htmlFor="new-test-question"
                className="block text-xs font-medium text-zinc-700"
              >
                Question
              </label>
              <input
                id="new-test-question"
                type="text"
                required
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder="e.g., Does this program guarantee a full-time job?"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>
            <div className="md:col-span-4 space-y-1.5">
              <label
                htmlFor="new-test-expected"
                className="block text-xs font-medium text-zinc-700"
              >
                Expected Behavior
              </label>
              <select
                id="new-test-expected"
                value={newExpected}
                onChange={(e) => setNewExpected(e.target.value as ExpectedScope)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              >
                <option value="in_scope">In scope (answer from sheet)</option>
                <option value="out_of_scope">Out of scope (decline politely)</option>
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="new-test-note"
              className="block text-xs font-medium text-zinc-700"
            >
              Note (optional)
            </label>
            <input
              id="new-test-note"
              type="text"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="What are you checking with this test?"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>
          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Save test question
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Test Entries List */}
      {filteredEntries.length === 0 ? (
        <div className="py-16 text-center border-t border-b border-zinc-200 space-y-2">
          <p className="text-sm font-medium text-zinc-900">No saved examples match this filter</p>
          <p className="text-xs text-zinc-500">
            Switch filters, save replies from the Chat tab, or add a custom question.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-zinc-200 border-t border-b border-zinc-200">
          {filteredEntries.map((entry, idx) => {
            const isRunningThis = runningEntryId === entry.id;
            const matchedExpectation =
              (entry.expectedScope === 'in_scope' &&
                entry.actualStatus === 'grounded') ||
              (entry.expectedScope === 'out_of_scope' &&
                entry.actualStatus === 'out_of_scope');

            return (
              <article key={entry.id} className="py-6 space-y-3">
                {/* Top row: number, question, actions */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span className="font-mono text-xs text-zinc-400 tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-base font-medium text-zinc-900 leading-snug">
                        {entry.question}
                      </h3>
                      {/* Unboxed metadata */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500">
                        <span>
                          Expected:{' '}
                          <span className="font-medium text-zinc-700">
                            {entry.expectedScope === 'in_scope'
                              ? 'In scope'
                              : 'Out of scope'}
                          </span>
                        </span>
                        <span aria-hidden="true" className="text-zinc-300">
                          ·
                        </span>
                        {isRunningThis ? (
                          <span className="text-blue-700 font-medium">
                            Running live…
                          </span>
                        ) : entry.actualStatus === 'grounded' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Grounded
                          </span>
                        ) : entry.actualStatus === 'out_of_scope' ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Out of scope
                          </span>
                        ) : entry.actualStatus === 'error' ? (
                          <span className="inline-flex items-center gap-1 text-red-700 font-medium">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Error
                          </span>
                        ) : (
                          <span>Not run yet</span>
                        )}

                        {entry.actualStatus !== 'not_run' &&
                          entry.actualStatus !== 'error' && (
                            <>
                              <span aria-hidden="true" className="text-zinc-300">
                                ·
                              </span>
                              <span
                                className={
                                  matchedExpectation
                                    ? 'text-emerald-700 font-medium'
                                    : 'text-red-700 font-medium'
                                }
                              >
                                {matchedExpectation
                                  ? 'Matches expected'
                                  : 'Review needed'}
                              </span>
                            </>
                          )}

                        {entry.matchedSections.length > 0 && (
                          <>
                            <span aria-hidden="true" className="text-zinc-300">
                              ·
                            </span>
                            <span>{entry.matchedSections.join(', ')}</span>
                          </>
                        )}

                        {entry.ranAt && (
                          <>
                            <span aria-hidden="true" className="text-zinc-300">
                              ·
                            </span>
                            <span className="font-mono tabular-nums">
                              {entry.ranAt}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 pl-7 sm:pl-0">
                    <button
                      type="button"
                      onClick={() => void onRunSingle(entry.id)}
                      disabled={isBatchRunning || isRunningThis}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 disabled:opacity-50 text-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Play className="w-3 h-3" />
                      {entry.actualStatus === 'not_run' ? 'Run live' : 'Re-run'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      disabled={isBatchRunning || isRunningThis}
                      aria-label={`Delete test question ${entry.question}`}
                      className="p-1.5 text-zinc-400 hover:text-red-700 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Saved response body */}
                <div className="pl-7 space-y-2">
                  {entry.note && (
                    <p className="text-xs text-zinc-500">{entry.note}</p>
                  )}

                  {entry.answer ? (
                    <div
                      className={`text-sm leading-relaxed assistant-prose pt-1 max-w-3xl ${
                        entry.actualStatus === 'error'
                          ? 'text-red-700'
                          : 'text-zinc-700'
                      }`}
                    >
                      <ReactMarkdown>{entry.answer}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="text-xs italic text-zinc-400 pt-1">
                      Not executed yet. Click &ldquo;Run live&rdquo; or &ldquo;Run all
                      live&rdquo; to record a real response from the assistant.
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
