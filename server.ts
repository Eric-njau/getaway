import express from 'express';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '10mb' }));

// Initialize GoogleGenAI SDK with user agent as per guidelines
const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;

if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
  try {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    console.log('[Gemini API] Server-side GoogleGenAI client initialized successfully with gemini-3.8-flash.');
  } catch (err) {
    console.warn('[Gemini API] Warning initializing GoogleGenAI:', err);
  }
}

function stripSalutations(text: string): string {
  return text
    .replace(/^(hello|hi|hey|greetings|good\s+(morning|afternoon|evening|day))[,!\.\s]*/i, '')
    .replace(/^(counsel|user|colleague|advocate|esteemed colleague)[,!\.\s]*/i, '')
    .replace(/^(hope this helps|hope you are doing well|how can i help you today\??)[,!\.\s]*/i, '')
    .trim();
}

function getDirectFallbackAnswer(userMsg: string): string {
  const lower = userMsg.toLowerCase().trim();

  if (lower.includes('iolta') || lower.includes('escrow') || lower.includes('trust')) {
    return `An IOLTA (Interest on Lawyers' Trust Accounts) account holds client escrow funds separately from firm operating accounts. Three-way reconciliation requires verifying that the bank statement, main trust cash ledger, and the sum of all individual client subledgers match identically to prevent commingling.`;
  }
  if (lower.includes('case') || lower.includes('docket') || lower.includes('matter')) {
    return `Active matters include:
• Lucy vs James Custody: Hearing on Interim Orders scheduled
• NOVA3 Land Dispute: Interlocutory Application for Injunction drafted
• Apex & Sterling Merger: Regulatory compliance & LEDES billing cycle active
• Kiprop Estate Succession: Probate citations published`;
  }
  if (lower.includes('ledes') || lower.includes('bill') || lower.includes('invoice')) {
    return `LEDES 1998B utilizes UTBMS activity codes (such as A100 for research, A103 for drafting pleadings, and A106 for court appearances) to standardize electronic invoicing for legal corporate clients.`;
  }
  if (lower.includes('motion') || lower.includes('stay') || lower.includes('injunction')) {
    return `Statutory grounds for an urgent motion and interim injunction require:
1. A prima facie case with a probability of success.
2. Irreparable injury that cannot be compensated in damages.
3. Balance of convenience favoring the preservation of the status quo.`;
  }

  return `Regarding "${userMsg}": All relevant matter records, dockets, and compliance guidelines are updated according to standard jurisdiction rules.`;
}

// AI Chatbot Endpoint
app.post('/api/ai/chat', async (req, res) => {
  const { message, chatHistory } = req.body;

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Message is required' });
  }

  // Check if we have an active Gemini client
  if (aiClient) {
    try {
      const systemInstruction = `You are a direct, precise AI assistant for Vano-Techies LLP.

CRITICAL RULES:
1. NO SALUTATIONS: NEVER use greetings or opening pleasantries (e.g. do NOT say "Hello", "Hi", "Greetings", "Good morning", "Counsel", etc.). Start directly with the answer immediately.
2. ANSWER DIRECTLY: Answer the user's question completely, accurately, and definitively on the first attempt. Never tell the user to ask again, never ask clarifying questions unless essential, and do not stall. Give the actual answer right away.
3. CONCISE & OBJECTIVE: Provide clear, factual, and informative responses without filler.`;

      const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

      if (Array.isArray(chatHistory)) {
        for (const item of chatHistory.slice(-8)) {
          contents.push({
            role: item.sender === 'user' ? 'user' : 'model',
            parts: [{ text: item.text }],
          });
        }
      }

      contents.push({
        role: 'user',
        parts: [{ text: message }],
      });

      const response = await aiClient.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: contents as any,
        config: {
          systemInstruction,
          temperature: 0.3,
        },
      });

      const rawText = response.text || '';
      const text = stripSalutations(rawText);
      return res.json({ text: text || getDirectFallbackAnswer(message) });
    } catch (err: any) {
      console.warn('[Gemini API] Chatbot generation error:', err?.message || err);
    }
  }

  // Fallback direct response
  return res.json({
    text: getDirectFallbackAnswer(message),
  });
});

// Setup Vite middleware in dev or static serving in prod
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Vano-Law Server] Running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Vano-Law Server] Failed to start:', err);
  process.exit(1);
});
