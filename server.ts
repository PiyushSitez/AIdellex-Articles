import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

// Securely derive __dirname across format contexts (ESM dev and CommonJS production)
let currentDirname = '';
try {
  if (typeof __dirname !== 'undefined') {
    currentDirname = __dirname;
  } else {
    const __filename = fileURLToPath(import.meta.url);
    currentDirname = path.dirname(__filename);
  }
} catch (e) {
  currentDirname = process.cwd();
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Mount express.json() middleware to capture bodies
  app.use(express.json());

  // Simple API/Health endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Intel core AI Assistant Gemini proxy endpoint
  app.post('/api/ai-assistant', async (req, res) => {
    try {
      const { message, history, articles } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;

      console.log(`[Aidellex AI Server] Received Chat Request for message: "${message?.slice(0, 50)}..."`);
      if (!apiKey) {
        console.warn('[Aidellex AI Server] GEMINI_API_KEY is not defined. Triggering offline fallback indicator...');
        return res.status(200).json({ 
          text: "Hey! Just so you know, the **GEMINI_API_KEY** environment variable is not defined on the server side. As soon as you add the key in settings, I'll be fully connected! For now, feel free to use my offline intelligence module." 
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      // Format articles contextual representation
      const articlesContext = Array.isArray(articles) ? articles.map(art => {
        return `- Title: "${art.title}"\n  Slug: "${art.slug}"\n  Category: "${art.category}"\n  Overview: "${art.summary}"`;
      }).join('\n\n') : 'No Aidellex archive entries available.';

      // Format sequential conversation history
      const historyContext = Array.isArray(history) ? history.map(turn => {
        const roleLabel = turn.role === 'user' ? 'User' : 'Aidellex AI';
        return `${roleLabel}: ${turn.content}`;
      }).join('\n') : '';

      // Create pristine system-instruction embedded chat prompt
      const prompt = `You are 'Aidellex AI', a premium, highly intelligent chatbot assistant for the Aidellex platform.
Aidellex is a publication specialized in Crypto, Finance, Investing, Technology, AI, and Smartphones.

Here is the complete, current archive of active Aidellex articles to refer to:
=========================================
${articlesContext}
=========================================

Instructions:
1. Prioritize recommending and summarizing relevant Aidellex articles when answering any related question.
2. If citing an Aidellex article, always construct its live web link using this exact format:
   \`[Article Title](/category/{categorySlug}/article/{articleSlug})\`
   Where categorySlug MUST be one of:
   - 'ai-intelligence' (for Category: ai or ai-intelligence)
   - 'digital-earning' (for Category: earning)
   - 'future-tech' (for Category: tech)
   - 'Mobile_Tech' (for Category: smart-phones or Mobile_Tech)
   - 'crypto-currency' (for Category: crypto)
   Verify the article title and slug match the archive list above.
3. Keep answers concise, premium, informative, and engaging, structured with clean Markdown spacing, lists, and headings instead of dry bulk blocks.
4. If no specific article matches inside our registry, answer the user's question completely and professionally using your expert AI knowledge.

Conversation History:
${historyContext}

User Question: "${message}"

Answer:`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
      });

      const responseText = response.text || "I was unable to analyze that query. Please try again.";
      res.json({ text: responseText });
    } catch (err: any) {
      console.error('[Aidellex AI Server Error] Gemini API execution failed:', err);
      res.status(550).json({ error: 'Failed to generate AI response: ' + err.message });
    }
  });

  // Dynamic Routing Handler
  if (process.env.NODE_ENV !== 'production') {
    console.log('[SPA Router Server] Booting in DEVELOPMENT mode with Vite Middleware...');
    
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    
    app.use(vite.middlewares);
  } else {
    console.log('[SPA Router Server] Booting in PRODUCTION mode serving static assets...');
    
    const distPath = path.join(process.cwd(), 'dist');
    
    // Serve static files (CSS, JS, images, etc.) from built dist folder
    app.use(express.static(distPath));

    // Wildcard route: Fallback unmatched requests directly back to index.html to protect client-side router
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[SPA Router Server] Server live at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[SPA Router Server] Failed to initialize server:', err);
  process.exit(1);
});
