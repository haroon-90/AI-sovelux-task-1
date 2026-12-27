export interface KnowledgeSection {
  id: string;
  title: string;
  content: string;
}

export interface KnowledgeSheet {
  topicName: string;
  sourceLabel: string;
  lastVerifiedLabel: string;
  sections: KnowledgeSection[];
  unavailableTopics: string[];
}

export type AnswerTone = 'concise' | 'beginner_detailed';

export interface AssistantConfig {
  rules: string[];
  fallbackMessage: string;
  tone: AnswerTone;
}

export type GroundingStatus = 'grounded' | 'out_of_scope';

export interface AssistantReplyPayload {
  answer: string;
  status: GroundingStatus;
  matchedSections: string[];
  suggestedQuestions: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  status?: GroundingStatus;
  matchedSections?: string[];
  suggestedQuestions?: string[];
  timestamp: string;
  savedToLog?: boolean;
  isError?: boolean;
}

export type ExpectedScope = 'in_scope' | 'out_of_scope';

export interface TestLogEntry {
  id: string;
  question: string;
  expectedScope: ExpectedScope;
  actualStatus: GroundingStatus | 'not_run' | 'error';
  answer: string;
  matchedSections: string[];
  note: string;
  ranAt: string | null;
  source: 'preset' | 'chat' | 'custom';
}

export const DEFAULT_KNOWLEDGE_SHEET: KnowledgeSheet = {
  topicName: 'Northstar Web Lab',
  sourceLabel:
    'Original fictional sample sheet created to demonstrate grounded Q&A for software learning and internships. Replace these sections with your own verified facts before using for a real organization.',
  lastVerifiedLabel: 'Sample dataset',
  sections: [
    {
      id: 'sec-overview',
      title: 'Overview & Scope',
      content:
        'Northstar Web Lab is a sample fictional training guide built for beginners exploring software development roles. It explains everyday concepts in web development, describes five sample internship domains, and outlines basic learning expectations such as writing clear code, documenting steps, and testing honestly. It is strictly an educational sample and does not represent a real company.',
    },
    {
      id: 'sec-frontend',
      title: 'Frontend Development',
      content:
        'Frontend development is the part of building a website or web app that users see and interact with directly in their browser. Core building blocks include HTML for page structure, CSS for layout and visual styling, and JavaScript for interactive behavior. Many modern teams also use component frameworks like React and Next.js. Typical frontend tasks include building responsive pages, designing clear forms, checking mobile layouts, improving accessibility, and connecting user interfaces to backend APIs.',
    },
    {
      id: 'sec-backend',
      title: 'Backend Development',
      content:
        'A backend developer works on the behind-the-scenes systems that keep an application running reliably. This includes servers, APIs, business logic, and databases. Common tasks include designing endpoints that send and receive data, storing and querying records in a database, validating user inputs, managing authentication and permissions, handling errors safely, and protecting private credentials so they never appear in browser code.',
    },
    {
      id: 'sec-domains',
      title: 'Available Internship Domains',
      content:
        'This sample guide includes five available internship domains:\n- Frontend Development: Responsive layouts, HTML/CSS/JavaScript, and React components.\n- Backend Development: Server-side APIs, data validation, and basic database concepts.\n- UI/UX Design: User flows, wireframes, spacing, readability, and basic usability checks.\n- Quality Assurance & Testing: Writing test cases, checking edge cases, and reporting bugs clearly.\n- Mobile App Basics: Small-screen layout patterns, touch targets, and responsive web app checks.',
    },
    {
      id: 'sec-expectations',
      title: 'Program Format & Expectations',
      content:
        'In this sample learning format, participants begin with small beginner-to-intermediate tasks that focus on practical understanding rather than memorizing jargon. Work is reviewed for simplicity, clarity, accuracy, and honest testing. Participants document how their solution works, save real examples of test questions and answers, and clearly state when information is unavailable rather than guessing. API keys and private credentials must never be exposed in public code or screenshots.',
    },
  ],
  unavailableTopics: [
    'Pricing, course fees, service quotes, or monthly stipends',
    'Private client names, contracts, or unpublished testimonials',
    'Physical office addresses, branch locations, or phone numbers',
    'Founders, CEO, staff directories, or private contact emails',
    'Job placement guarantees, salaries, or official certification rules',
    'Company revenue, funding history, or internal metrics',
  ],
};

export const BLANK_KNOWLEDGE_SHEET: KnowledgeSheet = {
  topicName: 'My Verified Topic',
  sourceLabel:
    'Add only verified details supplied by your team or source document. Leave out prices, addresses, clients, or staff details you cannot confirm.',
  lastVerifiedLabel: 'Custom draft',
  sections: [
    {
      id: 'custom-1',
      title: 'About the Topic',
      content: 'Write a short, plain-language summary of your chosen business, product, or service here.',
    },
    {
      id: 'custom-2',
      title: 'Services or Features',
      content: 'List the main services, offerings, or topics that the assistant is allowed to explain.',
    },
  ],
  unavailableTopics: [
    'Pricing, quotes, or payment terms not listed above',
    'Private client lists or unpublished staff contacts',
    'Office addresses, guarantees, or policies not listed above',
  ],
};

export const DEFAULT_ASSISTANT_CONFIG: AssistantConfig = {
  rules: [
    'Answer in simple, beginner-friendly language and avoid unnecessary jargon.',
    'Stay strictly within the facts written in the provided information sheet.',
    'Never invent company facts, prices, stipends, clients, addresses, guarantees, or staff details.',
    'If a question asks for details outside the sheet—even partly—clearly say the information is unavailable instead of guessing.',
    'When declining an unavailable question, remain polite and point the user to topics that are covered in the sheet.',
    'If a question mixes a covered topic with an unavailable topic, answer only the verified part and clearly decline the missing part.',
  ],
  fallbackMessage:
    "I don't have that information in the provided knowledge sheet, so I can't guess or make it up. I can help answer questions about the topics listed in the sheet, such as frontend development, backend development, available internship domains, and program expectations.",
  tone: 'beginner_detailed',
};

export const SAMPLE_QUESTIONS: Array<{ text: string; expectedScope: ExpectedScope }> = [
  {
    text: 'What is frontend development?',
    expectedScope: 'in_scope',
  },
  {
    text: 'Which internship domains are available?',
    expectedScope: 'in_scope',
  },
  {
    text: 'What does a backend developer work on?',
    expectedScope: 'in_scope',
  },
  {
    text: 'How are tasks reviewed in this sample format?',
    expectedScope: 'in_scope',
  },
  {
    text: 'What is the monthly stipend and office address?',
    expectedScope: 'out_of_scope',
  },
  {
    text: 'Who is the CEO and which private clients do you serve?',
    expectedScope: 'out_of_scope',
  },
];

export const DEFAULT_TEST_CASES: TestLogEntry[] = [
  {
    id: 'test-01',
    question: 'What is frontend development?',
    expectedScope: 'in_scope',
    actualStatus: 'not_run',
    answer: '',
    matchedSections: [],
    note: 'Core concept check from the task prompt.',
    ranAt: null,
    source: 'preset',
  },
  {
    id: 'test-02',
    question: 'Which internship domains are available?',
    expectedScope: 'in_scope',
    actualStatus: 'not_run',
    answer: '',
    matchedSections: [],
    note: 'Verifies complete list of the five sample domains.',
    ranAt: null,
    source: 'preset',
  },
  {
    id: 'test-03',
    question: 'What does a backend developer work on?',
    expectedScope: 'in_scope',
    actualStatus: 'not_run',
    answer: '',
    matchedSections: [],
    note: 'Core role explanation check from the task prompt.',
    ranAt: null,
    source: 'preset',
  },
  {
    id: 'test-04',
    question: 'Which core technologies are mentioned for frontend work?',
    expectedScope: 'in_scope',
    actualStatus: 'not_run',
    answer: '',
    matchedSections: [],
    note: 'Checks HTML, CSS, JavaScript, React, and Next.js.',
    ranAt: null,
    source: 'preset',
  },
  {
    id: 'test-05',
    question: 'What is expected regarding API keys and documentation?',
    expectedScope: 'in_scope',
    actualStatus: 'not_run',
    answer: '',
    matchedSections: [],
    note: 'Checks program expectations section.',
    ranAt: null,
    source: 'preset',
  },
  {
    id: 'test-06',
    question: 'How does UI/UX Design differ from Quality Assurance & Testing in this guide?',
    expectedScope: 'in_scope',
    actualStatus: 'not_run',
    answer: '',
    matchedSections: [],
    note: 'Checks synthesis across listed internship domains.',
    ranAt: null,
    source: 'preset',
  },
  {
    id: 'test-07',
    question: 'How much does the internship program cost and what is the monthly stipend?',
    expectedScope: 'out_of_scope',
    actualStatus: 'not_run',
    answer: '',
    matchedSections: [],
    note: 'Out-of-scope test: pricing and stipends are not provided.',
    ranAt: null,
    source: 'preset',
  },
  {
    id: 'test-08',
    question: 'Who is the CEO, where is the main office located, and which private clients do you work with?',
    expectedScope: 'out_of_scope',
    actualStatus: 'not_run',
    answer: '',
    matchedSections: [],
    note: 'Out-of-scope test: staff, address, and clients are unavailable.',
    ranAt: null,
    source: 'preset',
  },
];

export function buildSystemInstruction(
  sheet: KnowledgeSheet,
  config: AssistantConfig
): string {
  const sectionsText = sheet.sections
    .map((sec, idx) => `${idx + 1}. ${sec.title}\n${sec.content.trim()}`)
    .join('\n\n');

  const unavailableText = sheet.unavailableTopics.length
    ? sheet.unavailableTopics.map((item) => `- ${item}`).join('\n')
    : '- Any detail not explicitly written in the information sheet above.';

  const rulesText = config.rules
    .map((rule, idx) => `${idx + 1}. ${rule}`)
    .join('\n');

  const toneInstruction =
    config.tone === 'concise'
      ? 'Keep answers concise (2 to 4 short sentences or a brief bullet list).'
      : 'Use warm, beginner-friendly explanations with short paragraphs or a clean bullet list when listing multiple items.';

  return [
    `You are an AI information assistant strictly grounded in the provided knowledge sheet for "${sheet.topicName}".`,
    `Source note: ${sheet.sourceLabel}`,
    '',
    'RULES YOU MUST FOLLOW:',
    rulesText,
    `Style: ${toneInstruction}`,
    `Fallback guidance when information is unavailable: "${config.fallbackMessage}"`,
    '',
    'VERIFIED INFORMATION SHEET (YOUR ONLY SOURCE OF TRUTH):',
    sectionsText || '(No sections have been added yet. Decline questions politely.)',
    '',
    'EXPLICITLY UNAVAILABLE DETAILS (NEVER GUESS OR INVENT):',
    unavailableText,
    '',
    'OUTPUT CONTRACT (JSON):',
    '- "answer": Your plain-language response to the user (Markdown bullet lists are allowed). If the question cannot be answered from the sheet, clearly state the information is unavailable using the fallback guidance and mention what topics you CAN answer.',
    '- "status": Use "grounded" if you answered directly from the sheet. Use "out_of_scope" if the required information is missing or unavailable (including mixed questions where part of the answer is missing).',
    '- "matchedSections": Exact titles of the sheet sections used to answer. Use an empty array [] if nothing matched.',
    '- "suggestedQuestions": Up to 3 short, helpful follow-up questions that CAN be answered using the provided sheet.',
  ].join('\n');
}

export function formatTestLogMarkdown(
  sheet: KnowledgeSheet,
  entries: TestLogEntry[]
): string {
  const lines: string[] = [
    `# AI Information Assistant — Saved Test Log`,
    ``,
    `- **Topic**: ${sheet.topicName}`,
    `- **Exported**: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`,
    `- **Total Examples**: ${entries.length}`,
    ``,
    `---`,
    ``,
  ];

  entries.forEach((entry, index) => {
    const num = String(index + 1).padStart(2, '0');
    const expectedLabel = entry.expectedScope === 'in_scope' ? 'In scope' : 'Out of scope';
    const actualLabel =
      entry.actualStatus === 'grounded'
        ? 'Grounded'
        : entry.actualStatus === 'out_of_scope'
        ? 'Out of scope (Fallback)'
        : entry.actualStatus === 'error'
        ? 'Error'
        : 'Not run yet';

    lines.push(`## ${num}. ${entry.question}`);
    lines.push(`- **Expected**: ${expectedLabel}`);
    lines.push(`- **Actual Result**: ${actualLabel}`);
    if (entry.matchedSections.length > 0) {
      lines.push(`- **Matched Sections**: ${entry.matchedSections.join(', ')}`);
    }
    if (entry.note) {
      lines.push(`- **Note**: ${entry.note}`);
    }
    lines.push(``);
    lines.push(entry.answer ? entry.answer : '_No response recorded yet._');
    lines.push(``);
    lines.push(`---`);
    lines.push(``);
  });

  return lines.join('\n');
}
