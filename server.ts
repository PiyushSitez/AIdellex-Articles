import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import {
  generateLiveSitemapXml,
  invalidateSeoAndSitemapCache,
  renderSeoHtmlForPath,
} from './src/lib/serverSeoRenderer';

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

  // Compute build version from generated version.json (updated automatically on every build)
  const SERVER_BOOT_VERSION = `boot-${Date.now()}`;
  const getAppBuildVersion = (): string => {
    const candidates = [
      path.join(process.cwd(), 'dist', 'version.json'),
      path.join(process.cwd(), 'public', 'version.json'),
    ];
    for (const filePath of candidates) {
      try {
        if (fs.existsSync(filePath)) {
          const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
          if (parsed && typeof parsed.version === 'string' && parsed.version.trim()) {
            return parsed.version.trim();
          }
        }
      } catch {
        // Fallback to next candidate
      }
    }
    return SERVER_BOOT_VERSION;
  };

  // Prevent mobile browsers, CDNs, and installed PWAs from caching sw.js, manifest.json, or version.json
  app.use((req, res, next) => {
    if (
      req.path === '/sw.js' ||
      req.path === '/manifest.json' ||
      req.path === '/version.json'
    ) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    next();
  });

  // Simple API/Health endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Always-fresh build version endpoint for automatic PWA & mobile browser auto-refresh
  app.get('/api/app-version', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.status(200).json({
      version: getAppBuildVersion(),
      timestamp: Date.now(),
    });
  });

  // Always-fresh dynamic Sitemap XML directly synced with live Supabase articles
  app.get('/sitemap.xml', async (_req, res) => {
    try {
      const xml = await generateLiveSitemapXml();
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60, stale-while-revalidate=300');
      res.status(200).send(xml);
    } catch (err) {
      const fallbackPath = path.join(process.cwd(), 'public', 'sitemap.xml');
      if (fs.existsSync(fallbackPath)) {
        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.sendFile(fallbackPath);
      } else {
        res.status(500).send('Unable to generate sitemap');
      }
    }
  });

  // Instant cache clear when an article is posted, edited, or deleted from Admin Panel
  app.post('/api/sitemap/refresh', async (_req, res) => {
    try {
      invalidateSeoAndSitemapCache();
      await generateLiveSitemapXml(true);
      res.status(200).json({ ok: true, refreshedAt: new Date().toISOString() });
    } catch {
      res.status(200).json({ ok: true, refreshedAt: new Date().toISOString() });
    }
  });

  // Clean 301 SEO redirects from old /category/Mobile_Tech/* URLs to new /company/* URLs
  const cleanLegacyBrand = (raw: string): string => {
    const clean = decodeURIComponent(raw || '').toLowerCase().trim().replace(/_company$/i, '');
    if (clean === 'iphone' || clean === 'apple') return 'apple';
    if (clean === 'xiaomic' || clean === 'xiaomy' || clean === 'xiaomi') return 'xiaomi';
    if (clean === 'google' || clean === 'pixel' || clean === 'google_pixel' || clean === 'google-pixel') return 'google-pixel';
    return clean.replace(/\s+/g, '-') || 'apple';
  };
  app.get('/category/Mobile_Tech', (_req, res) => res.redirect(301, '/company'));
  app.get('/category/mobile_tech', (_req, res) => res.redirect(301, '/company'));
  app.get('/category/Mobile_Tech/:brand/article/:slug', (req, res) => {
    res.redirect(301, `/company/${cleanLegacyBrand(req.params.brand)}/${encodeURIComponent(req.params.slug)}`);
  });
  app.get('/category/mobile_tech/:brand/article/:slug', (req, res) => {
    res.redirect(301, `/company/${cleanLegacyBrand(req.params.brand)}/${encodeURIComponent(req.params.slug)}`);
  });
  app.get('/category/Mobile_Tech/:brand', (req, res) => {
    res.redirect(301, `/company/${cleanLegacyBrand(req.params.brand)}`);
  });
  app.get('/category/mobile_tech/:brand', (req, res) => {
    res.redirect(301, `/company/${cleanLegacyBrand(req.params.brand)}`);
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
2. If citing an Aidellex article, construct its live web link using \`[Article Title](/company/{brandSlug}/{articleSlug})\` (for example \`/company/apple/iphone-18-pro-review\`). Verify the article title and slug match the archive list above.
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

  // Dynamic Routing Handler with Server-Side SEO + Clean Semantic Article Pre-Rendering
  if (process.env.NODE_ENV !== 'production') {
    console.log('[SPA Router Server] Booting in DEVELOPMENT mode with Vite Middleware + SSR SEO...');
    
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    
    app.use(vite.middlewares);

    app.get('*', async (req, res, next) => {
      try {
        const url = req.originalUrl || '/';
        if (url.startsWith('/api/')) {
          return res.status(404).json({ error: 'API route not found' });
        }
        const templatePath = path.resolve(process.cwd(), 'index.html');
        let template = fs.readFileSync(templatePath, 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        const seoHtml = await renderSeoHtmlForPath(url, template);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(seoHtml);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    console.log('[SPA Router Server] Booting in PRODUCTION mode serving static assets + SSR SEO...');
    
    const distPath = path.join(process.cwd(), 'dist');
    const distIndexPath = path.join(distPath, 'index.html');
    let cachedIndexHtml = '';
    try {
      cachedIndexHtml = fs.readFileSync(distIndexPath, 'utf-8');
    } catch {
      cachedIndexHtml = '';
    }
    
    // Serve static files (CSS, JS, images, ads.txt, robots.txt, etc.) from built dist folder
    // index: false ensures `/` also goes through our SSR SEO & semantic content injector
    app.use(express.static(distPath, { index: false }));

    // Wildcard route: Inject route-specific SEO tags, JSON-LD & clean readable article HTML before sending
    app.get('*', async (req, res) => {
      try {
        const url = req.originalUrl || '/';
        if (url.startsWith('/api/')) {
          return res.status(404).json({ error: 'API route not found' });
        }
        const template = cachedIndexHtml || fs.readFileSync(distIndexPath, 'utf-8');
        const seoHtml = await renderSeoHtmlForPath(url, template);
        res.status(200).set({
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache, must-revalidate',
        }).send(seoHtml);
      } catch {
        res.sendFile(distIndexPath);
      }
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
