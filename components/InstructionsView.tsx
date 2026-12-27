'use client';

import { useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  DEFAULT_ASSISTANT_CONFIG,
  buildSystemInstruction,
  type AnswerTone,
  type AssistantConfig,
  type KnowledgeSheet,
} from '@/lib/knowledge';

interface InstructionsViewProps {
  sheet: KnowledgeSheet;
  config: AssistantConfig;
  onChangeConfig: (next: AssistantConfig) => void;
}

export default function InstructionsView({
  sheet,
  config,
  onChangeConfig,
}: InstructionsViewProps) {
  const [newRule, setNewRule] = useState('');

  function updateRule(index: number, text: string) {
    const updated = config.rules.map((r, i) => (i === index ? text : r));
    onChangeConfig({ ...config, rules: updated });
  }

  function removeRule(index: number) {
    onChangeConfig({
      ...config,
      rules: config.rules.filter((_, i) => i !== index),
    });
  }

  function addRule(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newRule.trim();
    if (!trimmed) return;
    onChangeConfig({
      ...config,
      rules: [...config.rules, trimmed],
    });
    setNewRule('');
  }

  function setTone(tone: AnswerTone) {
    onChangeConfig({ ...config, tone });
  }

  const effectivePrompt = buildSystemInstruction(sheet, config);

  return (
    <div className="space-y-10 max-w-4xl">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between pb-6 border-b border-zinc-200">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-900">
            Assistant Instructions
          </h1>
          <p className="text-sm text-zinc-600 leading-relaxed">
            These rules are sent to the AI on the server with every request so responses
            stay clear, honest, and grounded strictly in your information sheet.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChangeConfig(DEFAULT_ASSISTANT_CONFIG)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset instructions
        </button>
      </section>

      {/* Response Tone */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-zinc-900">
          Response Style
        </h2>
        <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
          <button
            type="button"
            onClick={() => setTone('beginner_detailed')}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              config.tone === 'beginner_detailed'
                ? 'bg-white text-zinc-900 shadow-sm'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Beginner-friendly detail
          </button>
          <button
            type="button"
            onClick={() => setTone('concise')}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              config.tone === 'concise'
                ? 'bg-white text-zinc-900 shadow-sm'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Short &amp; concise
          </button>
        </div>
      </section>

      {/* Core Rules */}
      <section className="space-y-4 pt-6 border-t border-zinc-200">
        <div>
          <h2 className="font-display text-lg font-semibold text-zinc-900">
            Grounding Rules
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Write instructions in plain English. Clear rules prevent guessing.
          </p>
        </div>

        <div className="divide-y divide-zinc-200 border-t border-b border-zinc-200">
          {config.rules.map((rule, idx) => (
            <div key={idx} className="py-3 flex items-center gap-3">
              <span className="font-mono text-xs text-zinc-400 tabular-nums shrink-0">
                {String(idx + 1).padStart(2, '0')}.
              </span>
              <input
                type="text"
                aria-label={`Rule ${idx + 1}`}
                value={rule}
                onChange={(e) => updateRule(idx, e.target.value)}
                className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() => removeRule(idx)}
                aria-label={`Remove rule ${idx + 1}`}
                className="p-2 text-zinc-400 hover:text-red-700 transition-colors cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={addRule} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={newRule}
            onChange={(e) => setNewRule(e.target.value)}
            placeholder="Add another instruction rule…"
            className="flex-1 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          />
          <button
            type="submit"
            disabled={!newRule.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 disabled:opacity-50 text-zinc-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add rule
          </button>
        </form>
      </section>

      {/* Fallback template */}
      <section className="space-y-2 pt-6 border-t border-zinc-200">
        <label
          htmlFor="fallback-template"
          className="font-display text-lg font-semibold text-zinc-900 block"
        >
          Fallback Response Guidance
        </label>
        <p className="text-xs text-zinc-500">
          Used when a user asks about something missing or explicitly unavailable.
        </p>
        <textarea
          id="fallback-template"
          rows={3}
          value={config.fallbackMessage}
          onChange={(e) =>
            onChangeConfig({ ...config, fallbackMessage: e.target.value })
          }
          className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
        />
      </section>

      {/* Read-only System Prompt Preview */}
      <section className="space-y-3 pt-6 border-t border-zinc-200">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-zinc-900">
            Assembled Prompt Preview
          </h2>
          <p className="text-xs text-zinc-500">
            This combined instruction runs on the server via{' '}
            <span className="font-mono text-zinc-700">/api/chat</span>. Your API key
            remains strictly server-side and is never placed in browser code.
          </p>
        </div>
        <pre className="w-full overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-50 p-5 text-xs font-mono text-zinc-700 leading-relaxed whitespace-pre-wrap">
          {effectivePrompt}
        </pre>
      </section>
    </div>
  );
}
