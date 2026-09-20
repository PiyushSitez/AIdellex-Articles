// Supabase Edge Function for Aidellex AI Chat Assistant
// Deployed to Deno Deploy environment
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight options check
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { message, history, articles } = await req.json()
    const apiKey = Deno.env.get('GEMINI_API_KEY')

    if (!apiKey) {
      return new Response(
        JSON.stringify({ 
          error: "GEMINI_API_KEY is not defined in your Supabase Secrets vault.",
          setupInstructions: "Run 'supabase secrets set GEMINI_API_KEY=your_actual_key' or add it in your Supabase project settings."
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Prepare content data for embedding within system prompt
    const articlesContext = Array.isArray(articles) ? articles.map(art => {
      return `- Title: "${art.title}"\n  Slug: "${art.slug}"\n  Category: "${art.category}"\n  Overview: "${art.summary}"`;
    }).join('\n\n') : 'No Aidellex archives matched.';

    const historyContext = Array.isArray(history) ? history.map(turn => {
      const roleLabel = turn.role === 'user' ? 'User' : 'Aidellex AI';
      return `${roleLabel}: ${turn.content}`;
    }).join('\n') : '';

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
   Verify that the article title and slug exists in the archive list.
3. Keep answers concise, premium, informative, and engaging, structured with clean Markdown spacing, lists, and headings instead of dry bulk blocks.
4. If no specific article matches inside our registry, answer the user's question completely and professionally using your expert AI knowledge. Do not invent articles that do not exist in the archive.

Conversation History:
${historyContext}

User Question: "${message}"

Answer:`;

    // Make an optimized fetch post request directly to official Google Gemini v1beta Endpoint
    const geminiPayload = {
      contents: [
        {
          parts: [
            { text: prompt }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.7,
        topP: 0.95,
        maxOutputTokens: 2048,
      }
    }

    // Calling the high performance gemini-3.5-flash model as directed
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(geminiPayload),
      }
    )

    if (!response.ok) {
      const errorText = await response.text()
      try {
        const parsedError = JSON.parse(errorText)
        return new Response(
          JSON.stringify({ 
            error: `Gemini API responded with status ${response.status}`, 
            details: parsedError.error?.message || errorText 
          }),
          { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      } catch {
        return new Response(
          JSON.stringify({ error: `Gemini API responded with status ${response.status}`, details: errorText }),
          { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

    const data = await response.json()
    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || "I was unable to retrieve a response from Gemini. Please try again."

    return new Response(
      JSON.stringify({ text: responseText }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: 'Internal Server Error', details: err.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
