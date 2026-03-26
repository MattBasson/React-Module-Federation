/**
 * Chat Store — Federated Shared State
 *
 * This Zustand store is the source of truth for the entire application.
 * It is defined in the shell and EXPOSED via Module Federation (see
 * webpack.config.js → exposes: { './store': './src/store/chatStore' }).
 *
 * Both remotes (conversation-history and chat-window) import this store
 * at runtime using:
 *   import { useChatStore } from 'shell/store'
 *
 * Because Zustand is configured as a shared singleton AND this module is
 * exposed from a single source, all three apps operate on exactly the same
 * store instance. Selecting a conversation in the conversation-history remote
 * immediately reflects in the chat-window remote — with no prop drilling,
 * no custom event buses, and no third-party sync layer.
 *
 * This file is intentionally kept framework-agnostic (no React imports) so
 * it could theoretically be consumed by non-React apps in the same federation.
 */

import { create } from 'zustand';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface Conversation {
  id: string;
  title: string;
  /** Short preview shown in the sidebar list */
  preview: string;
  updatedAt: Date;
  messages: Message[];
}

export interface ChatStore {
  conversations: Conversation[];
  activeConversationId: string | null;

  // Actions
  setActiveConversationId: (id: string) => void;
  getActiveConversation: () => Conversation | undefined;
  /**
   * Simulates sending a message. Appends the user message immediately,
   * then appends a mock AI response after a short delay.
   */
  sendMessage: (content: string) => void;
}

// ---------------------------------------------------------------------------
// Mock data — rich enough to make the UI feel real
// ---------------------------------------------------------------------------

const MOCK_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-1',
    title: 'Explain quantum computing',
    preview: 'Can you explain quantum superposition in simple terms?',
    updatedAt: new Date('2026-03-26T14:30:00'),
    messages: [
      {
        id: 'msg-1-1',
        role: 'user',
        content: 'Can you explain quantum superposition in simple terms?',
        timestamp: new Date('2026-03-26T14:28:00'),
      },
      {
        id: 'msg-1-2',
        role: 'assistant',
        content:
          "Quantum superposition is the ability of a quantum system to exist in multiple states simultaneously until it is observed or measured.\n\nThink of it like a coin spinning in the air — while it's spinning, it's neither heads nor tails, but a combination of both possibilities. The moment it lands (is measured), it collapses into one definite state.\n\nIn a quantum computer, a qubit exploits this property. Unlike a classical bit (0 or 1), a qubit can be both 0 and 1 at the same time. This lets quantum computers explore many possible solutions in parallel.",
        timestamp: new Date('2026-03-26T14:28:45'),
      },
      {
        id: 'msg-1-3',
        role: 'user',
        content: 'How does that relate to quantum entanglement?',
        timestamp: new Date('2026-03-26T14:29:10'),
      },
      {
        id: 'msg-1-4',
        role: 'assistant',
        content:
          "Entanglement is a separate (though related) phenomenon. When two qubits are entangled, measuring one instantly tells you something about the other — regardless of the distance between them.\n\nCombined with superposition, entanglement lets quantum computers coordinate computations across qubits in ways that have no classical equivalent. It's part of what gives quantum computers their theoretical advantage for specific problems like factoring large numbers or simulating molecular interactions.",
        timestamp: new Date('2026-03-26T14:30:00'),
      },
    ],
  },
  {
    id: 'conv-2',
    title: 'React hooks deep dive',
    preview: "What's the difference between useEffect and useLayoutEffect?",
    updatedAt: new Date('2026-03-26T11:15:00'),
    messages: [
      {
        id: 'msg-2-1',
        role: 'user',
        content: "What's the difference between useEffect and useLayoutEffect?",
        timestamp: new Date('2026-03-26T11:10:00'),
      },
      {
        id: 'msg-2-2',
        role: 'assistant',
        content:
          "Both hooks run after a render, but they differ in **timing**:\n\n**useEffect** runs asynchronously after the browser has painted. The user sees the updated UI before your effect fires. This is the right choice for most side effects: data fetching, subscriptions, analytics.\n\n**useLayoutEffect** runs synchronously after DOM mutations but *before* the browser paints. This means your effect runs before the user sees anything. Use it when you need to read DOM layout (e.g., element dimensions) and immediately apply changes — otherwise you'd see a flicker.\n\nRule of thumb: start with `useEffect`. Only switch to `useLayoutEffect` if you notice visual glitches caused by effects that mutate the DOM.",
        timestamp: new Date('2026-03-26T11:11:00'),
      },
      {
        id: 'msg-2-3',
        role: 'user',
        content: 'Can you show me a practical example of when useLayoutEffect is needed?',
        timestamp: new Date('2026-03-26T11:12:00'),
      },
      {
        id: 'msg-2-4',
        role: 'assistant',
        content:
          "Classic use case: a tooltip that needs to reposition itself based on available space.\n\n```tsx\nfunction Tooltip({ anchor, children }: Props) {\n  const ref = useRef<HTMLDivElement>(null);\n  const [above, setAbove] = useState(false);\n\n  useLayoutEffect(() => {\n    if (!ref.current) return;\n    const rect = ref.current.getBoundingClientRect();\n    // If tooltip would overflow bottom of viewport, flip it above the anchor\n    setAbove(rect.bottom > window.innerHeight);\n  }, []);\n\n  return (\n    <div ref={ref} className={above ? 'tooltip-above' : 'tooltip-below'}>\n      {children}\n    </div>\n  );\n}\n```\n\nUsing `useEffect` here would cause the tooltip to flash in the wrong position for one frame before correcting itself.",
        timestamp: new Date('2026-03-26T11:15:00'),
      },
    ],
  },
  {
    id: 'conv-3',
    title: 'Write a haiku about TypeScript',
    preview: 'Write a haiku about TypeScript errors',
    updatedAt: new Date('2026-03-25T16:45:00'),
    messages: [
      {
        id: 'msg-3-1',
        role: 'user',
        content: 'Write a haiku about TypeScript errors',
        timestamp: new Date('2026-03-25T16:44:00'),
      },
      {
        id: 'msg-3-2',
        role: 'assistant',
        content:
          "Red squiggle appears—\ntype 'string' not assignable\nto type 'never', sigh.",
        timestamp: new Date('2026-03-25T16:44:30'),
      },
      {
        id: 'msg-3-3',
        role: 'user',
        content: 'One more, about runtime errors in JavaScript',
        timestamp: new Date('2026-03-25T16:45:00'),
      },
      {
        id: 'msg-3-4',
        role: 'assistant',
        content:
          'Cannot read "id"\nof undefined — I knew this\nshould have used TypeScript.',
        timestamp: new Date('2026-03-25T16:45:20'),
      },
    ],
  },
  {
    id: 'conv-4',
    title: 'Debug my Python script',
    preview: 'My script throws KeyError but the key definitely exists',
    updatedAt: new Date('2026-03-25T09:00:00'),
    messages: [
      {
        id: 'msg-4-1',
        role: 'user',
        content:
          "My script throws KeyError but the key definitely exists:\n```python\ndata = {'Name': 'Alice'}\nprint(data['name'])\n```",
        timestamp: new Date('2026-03-25T08:58:00'),
      },
      {
        id: 'msg-4-2',
        role: 'assistant',
        content:
          "Python dictionary keys are **case-sensitive**. Your key is `'Name'` (capital N) but you're accessing `'name'` (lowercase n) — those are two different keys.\n\nFix:\n```python\nprint(data['Name'])  # capital N\n```\n\nIf you want case-insensitive lookups in the future, consider normalising keys on insertion:\n```python\ndata = {k.lower(): v for k, v in raw_data.items()}\nprint(data['name'])  # now works\n```",
        timestamp: new Date('2026-03-25T09:00:00'),
      },
    ],
  },
  {
    id: 'conv-5',
    title: 'Module Federation questions',
    preview: 'How does shared singleton work in Module Federation?',
    updatedAt: new Date('2026-03-24T17:30:00'),
    messages: [
      {
        id: 'msg-5-1',
        role: 'user',
        content: 'How does shared singleton work in Module Federation?',
        timestamp: new Date('2026-03-24T17:25:00'),
      },
      {
        id: 'msg-5-2',
        role: 'assistant',
        content:
          "When you mark a dependency as `singleton: true` in your Module Federation config, the MF runtime enforces that only **one copy** of that package is active across all federated apps — even if they each have their own version installed in their `node_modules`.\n\nHere's what happens at runtime:\n1. The first app to initialise the shared scope \"wins\" and registers its copy of the singleton.\n2. Any subsequent app that tries to use the singleton gets the already-registered copy, regardless of which version is in its own `node_modules`.\n3. A version mismatch warning is logged if the registered version doesn't satisfy the consuming app's `requiredVersion`.\n\nThis is critical for React. React hooks use a module-level variable (`ReactCurrentDispatcher`) to track the current fiber. If two copies of React exist, hook calls in one copy don't affect the fiber owned by the other — leading to the confusing 'Invalid hook call' error.",
        timestamp: new Date('2026-03-24T17:30:00'),
      },
    ],
  },
  {
    id: 'conv-6',
    title: 'Plan a road trip route',
    preview: "Best route from San Francisco to Portland avoiding I-5?",
    updatedAt: new Date('2026-03-23T12:00:00'),
    messages: [
      {
        id: 'msg-6-1',
        role: 'user',
        content: 'Best route from San Francisco to Portland avoiding I-5?',
        timestamp: new Date('2026-03-23T11:55:00'),
      },
      {
        id: 'msg-6-2',
        role: 'assistant',
        content:
          "Great scenic alternative: **US-101 North** (the Pacific Coast Highway).\n\nHighlights along the way:\n- **Muir Woods** — just north of the Golden Gate\n- **Point Reyes National Seashore** — dramatic cliffs and lighthouse\n- **Avenue of the Giants** — old-growth redwoods in Humboldt\n- **Crescent City** — last major stop before Oregon\n- **Cannon Beach** — iconic Haystack Rock on the Oregon coast\n\nEstimated drive time: 12–14 hours (vs ~10 on I-5), but spread over 2–3 days it's stunning. The stretch through the Lost Coast and Humboldt Redwoods is especially worth a slow pace.",
        timestamp: new Date('2026-03-23T12:00:00'),
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// AI response generator — deterministic mock
// ---------------------------------------------------------------------------

const MOCK_RESPONSES = [
  "That's a great question! In the context of this demo, I'm a mock AI assistant — but the architecture around me is fully real. The message you just sent was processed by a Zustand action in `shell/store`, which is federated across three separate webpack builds. Pretty cool, right?",
  "I'd be happy to help with that. This response is generated locally — no API calls here. The interesting part is *where* this state lives: in a Zustand store that's exposed as a federated module from the shell app and consumed by this chat-window remote.",
  "Interesting! To demonstrate module federation principles, this entire chat interface is split across three independently deployable apps. The message you sent updated shared state in `shell/store`, and both this component and the conversation history sidebar react to that same store instance.",
  "Great point. Notice that as you send messages, the conversation preview in the left sidebar also updates — even though the sidebar is a completely separate webpack build running on a different dev server port. That's module federation's shared state in action.",
  "In a real implementation, this is where an API call to your LLM provider would go. The architecture is already set up for it — just swap the `sendMessage` action in `chatStore.ts` to call your API and stream the response into the messages array.",
];

let mockResponseIndex = 0;

function getNextMockResponse(): string {
  const response = MOCK_RESPONSES[mockResponseIndex % MOCK_RESPONSES.length];
  mockResponseIndex++;
  return response;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useChatStore = create<ChatStore>((set, get) => ({
  conversations: MOCK_CONVERSATIONS,
  activeConversationId: MOCK_CONVERSATIONS[0].id,

  setActiveConversationId: (id) => set({ activeConversationId: id }),

  getActiveConversation: () => {
    const { conversations, activeConversationId } = get();
    return conversations.find((c) => c.id === activeConversationId);
  },

  sendMessage: (content) => {
    const { activeConversationId, conversations } = get();
    if (!activeConversationId) return;

    const now = new Date();
    const userMessage: Message = {
      id: `msg-${Date.now()}-user`,
      role: 'user',
      content,
      timestamp: now,
    };

    // Optimistically append the user message and update the conversation preview
    set({
      conversations: conversations.map((conv) =>
        conv.id === activeConversationId
          ? {
              ...conv,
              messages: [...conv.messages, userMessage],
              preview: content,
              updatedAt: now,
            }
          : conv
      ),
    });

    // Simulate an async AI response (500ms delay)
    setTimeout(() => {
      const aiMessage: Message = {
        id: `msg-${Date.now()}-ai`,
        role: 'assistant',
        content: getNextMockResponse(),
        timestamp: new Date(),
      };

      set((state) => ({
        conversations: state.conversations.map((conv) =>
          conv.id === activeConversationId
            ? { ...conv, messages: [...conv.messages, aiMessage] }
            : conv
        ),
      }));
    }, 500);
  },
}));
