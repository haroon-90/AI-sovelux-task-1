import { NextRequest, NextResponse } from 'next/server';
import { getGeminiClient } from '@/lib/gemini';
import {
  buildSystemInstruction,
  type AssistantConfig,
  type AssistantReplyPayload,
  type KnowledgeSheet,
} from '@/lib/knowledge';

interface ChatRequestBody {
  question?: unknown;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  sheet?: KnowledgeSheet;
  config?: AssistantConfig;
}

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    answer: {
      type: 'string',
      description:
        'A plain-language, beginner-friendly answer strictly based on the information sheet, or a polite fallback stating the information is unavailable.',
    },
    status: {
      type: 'string',
      enum: ['grounded', 'out_of_scope'],
      description:
        'grounded when the sheet directly supports the answer; out_of_scope when any requested detail is unavailable in the sheet.',
    },
    matchedSections: {
      type: 'array',
      items: { type: 'string' },
      description: 'Exact titles of the information sheet sections used.',
    },
    suggestedQuestions: {
      type: 'array',
      items: { type: 'string' },
      description: 'Up to 3 short follow-up questions answerable from the sheet.',
    },
  },
  required: ['answer', 'status', 'matchedSections', 'suggestedQuestions'],
};

function isValidSheet(sheet: unknown): sheet is KnowledgeSheet {
  if (!sheet || typeof sheet !== 'object') return false;
  const candidate = sheet as Partial<KnowledgeSheet>;
  return (
    typeof candidate.topicName === 'string' &&
    typeof candidate.sourceLabel === 'string' &&
    Array.isArray(candidate.sections) &&
    Array.isArray(candidate.unavailableTopics)
  );
}

function isValidConfig(config: unknown): config is AssistantConfig {
  if (!config || typeof config !== 'object') return false;
  const candidate = config as Partial<AssistantConfig>;
  return (
    Array.isArray(candidate.rules) &&
    typeof candidate.fallbackMessage === 'string' &&
    (candidate.tone === 'concise' || candidate.tone === 'beginner_detailed')
  );
}

export async function POST(req: NextRequest) {
  let body: ChatRequestBody;
  try {
    body = (await req.json()) as ChatRequestBody;
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const question = typeof body.question === 'string' ? body.question.trim() : '';
  if (!question) {
    return NextResponse.json(
      { error: 'Please enter a question to ask the assistant.' },
      { status: 400 }
    );
  }

  if (question.length > 1000) {
    return NextResponse.json(
      { error: 'Question is too long. Please keep it under 1,000 characters.' },
      { status: 400 }
    );
  }

  if (!isValidSheet(body.sheet) || !isValidConfig(body.config)) {
    return NextResponse.json(
      { error: 'Missing or invalid knowledge sheet or assistant instructions.' },
      { status: 400 }
    );
  }

  let ai;
  try {
    ai = getGeminiClient();
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Unable to initialize the AI service.',
      },
      { status: 500 }
    );
  }

  const safeHistory = Array.isArray(body.history)
    ? body.history
        .filter(
          (item) =>
            item &&
            (item.role === 'user' || item.role === 'assistant') &&
            typeof item.text === 'string' &&
            item.text.trim().length > 0
        )
        .slice(-6)
    : [];

  const transcript =
    safeHistory.length > 0
      ? [
          'Recent conversation context (use only to resolve references like "that" or "it"; still obey the information sheet strictly):',
          ...safeHistory.map(
            (m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text.trim().slice(0, 600)}`
          ),
          '',
          `Current User Question: ${question}`,
        ].join('\n')
      : question;

  const systemInstruction = buildSystemInstruction(body.sheet, body.config);

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: transcript,
      system_instruction: systemInstruction,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: RESPONSE_SCHEMA,
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return NextResponse.json(
        { error: 'The AI returned an empty response. Please try again.' },
        { status: 502 }
      );
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();

    let parsed: Partial<AssistantReplyPayload>;
    try {
      parsed = JSON.parse(cleaned) as Partial<AssistantReplyPayload>;
    } catch {
      return NextResponse.json(
        { error: 'Could not parse structured answer from the AI. Please try again.' },
        { status: 502 }
      );
    }

    const allowedSectionTitles = new Set(body.sheet.sections.map((s) => s.title));
    const matchedSections = Array.isArray(parsed.matchedSections)
      ? parsed.matchedSections
          .filter((title): title is string => typeof title === 'string')
          .filter((title) => allowedSectionTitles.has(title))
      : [];

    const suggestedQuestions = Array.isArray(parsed.suggestedQuestions)
      ? parsed.suggestedQuestions
          .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
          .slice(0, 3)
      : [];

    const status = parsed.status === 'out_of_scope' ? 'out_of_scope' : 'grounded';
    const answer =
      typeof parsed.answer === 'string' && parsed.answer.trim().length > 0
        ? parsed.answer.trim()
        : body.config.fallbackMessage;

    const payload: AssistantReplyPayload = {
      answer,
      status,
      matchedSections,
      suggestedQuestions,
    };

    return NextResponse.json(payload);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unexpected error calling the AI model.';
    const lower = message.toLowerCase();

    if (lower.includes('api_key') || lower.includes('permission_denied') || lower.includes('403')) {
      return NextResponse.json(
        {
          error:
            'The configured API key was rejected or is missing permissions. Please verify it in Settings > Secrets.',
        },
        { status: 403 }
      );
    }

    if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
      return NextResponse.json(
        {
          error:
            'Rate limit reached. Please wait a moment and try your question again.',
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      { error: `Failed to generate response: ${message}` },
      { status: 500 }
    );
  }
}
