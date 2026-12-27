'use client';

import { useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  BLANK_KNOWLEDGE_SHEET,
  DEFAULT_KNOWLEDGE_SHEET,
  type KnowledgeSection,
  type KnowledgeSheet,
} from '@/lib/knowledge';

interface KnowledgeSheetViewProps {
  sheet: KnowledgeSheet;
  onChangeSheet: (next: KnowledgeSheet) => void;
  onJumpToChat: () => void;
}

export default function KnowledgeSheetView({
  sheet,
  onChangeSheet,
  onJumpToChat,
}: KnowledgeSheetViewProps) {
  const [newUnavailable, setNewUnavailable] = useState('');

  function updateSection(id: string, patch: Partial<KnowledgeSection>) {
    onChangeSheet({
      ...sheet,
      lastVerifiedLabel: 'Edited locally',
      sections: sheet.sections.map((sec) =>
        sec.id === id ? { ...sec, ...patch } : sec
      ),
    });
  }

  function addSection() {
    const nextId = `sec-${Date.now()}`;
    onChangeSheet({
      ...sheet,
      lastVerifiedLabel: 'Edited locally',
      sections: [
        ...sheet.sections,
        {
          id: nextId,
          title: 'New Section',
          content: '',
        },
      ],
    });
  }

  function removeSection(id: string) {
    onChangeSheet({
      ...sheet,
      lastVerifiedLabel: 'Edited locally',
      sections: sheet.sections.filter((sec) => sec.id !== id),
    });
  }

  function addUnavailableTopic(e: React.FormEvent) {
    e.preventDefault();
    const value = newUnavailable.trim();
    if (!value) return;
    onChangeSheet({
      ...sheet,
      lastVerifiedLabel: 'Edited locally',
      unavailableTopics: [...sheet.unavailableTopics, value],
    });
    setNewUnavailable('');
  }

  function removeUnavailableTopic(index: number) {
    onChangeSheet({
      ...sheet,
      lastVerifiedLabel: 'Edited locally',
      unavailableTopics: sheet.unavailableTopics.filter((_, i) => i !== index),
    });
  }

  return (
    <div className="space-y-10 max-w-4xl">
      {/* Header */}
      <section className="space-y-4 pb-6 border-b border-zinc-200">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-900">
              Verified Knowledge Sheet
            </h1>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Every assistant response is restricted to the facts written here. Edit this
              sheet or start blank to supply verified notes from your own topic or team.
            </p>
          </div>
          <button
            type="button"
            onClick={onJumpToChat}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Test in chat
          </button>
        </div>

        {/* Preset switcher */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <span className="text-xs text-zinc-500">Templates</span>
          <button
            type="button"
            onClick={() => onChangeSheet(DEFAULT_KNOWLEDGE_SHEET)}
            className="px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white hover:bg-zinc-100 border border-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sample: Northstar Web Lab
          </button>
          <button
            type="button"
            onClick={() => onChangeSheet(BLANK_KNOWLEDGE_SHEET)}
            className="px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white hover:bg-zinc-100 border border-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Start blank custom sheet
          </button>
          <button
            type="button"
            onClick={() => onChangeSheet(DEFAULT_KNOWLEDGE_SHEET)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset default
          </button>
        </div>
      </section>

      {/* Topic Metadata */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-zinc-900">
          Topic Identity
        </h2>
        <div className="grid grid-cols-1 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="topic-name"
              className="block text-sm font-medium text-zinc-800"
            >
              Business, Service, or Topic Name
            </label>
            <input
              id="topic-name"
              type="text"
              value={sheet.topicName}
              onChange={(e) =>
                onChangeSheet({
                  ...sheet,
                  topicName: e.target.value,
                  lastVerifiedLabel: 'Edited locally',
                })
              }
              className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="source-label"
              className="block text-sm font-medium text-zinc-800"
            >
              Source Verification Note
            </label>
            <textarea
              id="source-label"
              rows={2}
              value={sheet.sourceLabel}
              onChange={(e) =>
                onChangeSheet({
                  ...sheet,
                  sourceLabel: e.target.value,
                  lastVerifiedLabel: 'Edited locally',
                })
              }
              className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 resize-y"
            />
          </div>
        </div>
      </section>

      {/* Fact Sections */}
      <section className="space-y-5 pt-6 border-t border-zinc-200">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-zinc-900">
              Verified Sections
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Changes save automatically in this browser and apply to the next question.
            </p>
          </div>
          <button
            type="button"
            onClick={addSection}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add section
          </button>
        </div>

        <div className="divide-y divide-zinc-200 border-t border-b border-zinc-200">
          {sheet.sections.map((section, idx) => (
            <div key={section.id} className="py-6 space-y-3">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-zinc-400 tabular-nums shrink-0">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <input
                  type="text"
                  aria-label={`Section ${idx + 1} title`}
                  value={section.title}
                  onChange={(e) => updateSection(section.id, { title: e.target.value })}
                  placeholder="Section title"
                  className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={() => removeSection(section.id)}
                  aria-label={`Remove section ${section.title}`}
                  className="p-2 text-zinc-400 hover:text-red-700 transition-colors rounded-lg cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <textarea
                aria-label={`Section ${idx + 1} content`}
                value={section.content}
                onChange={(e) => updateSection(section.id, { content: e.target.value })}
                rows={4}
                placeholder="Write only verified facts here…"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 resize-y"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Unavailable Topics List */}
      <section className="space-y-4 pt-6 border-t border-zinc-200">
        <div>
          <h2 className="font-display text-lg font-semibold text-zinc-900">
            Explicitly Unavailable Details
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            List private or unprovided details that the assistant must never invent or
            guess.
          </p>
        </div>

        <ul className="divide-y divide-zinc-200 border-t border-b border-zinc-200">
          {sheet.unavailableTopics.map((topic, idx) => (
            <li
              key={`${topic}-${idx}`}
              className="py-2.5 flex items-center justify-between gap-4 text-sm text-zinc-800"
            >
              <span>{topic}</span>
              <button
                type="button"
                onClick={() => removeUnavailableTopic(idx)}
                aria-label={`Remove unavailable item ${topic}`}
                className="p-1.5 text-zinc-400 hover:text-red-700 transition-colors cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </li>
          ))}
        </ul>

        <form onSubmit={addUnavailableTopic} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={newUnavailable}
            onChange={(e) => setNewUnavailable(e.target.value)}
            placeholder="Add a detail to block (e.g., Exact refund policy or team salaries)"
            className="flex-1 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          />
          <button
            type="submit"
            disabled={!newUnavailable.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 disabled:opacity-50 text-zinc-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add item
          </button>
        </form>
      </section>
    </div>
  );
}
