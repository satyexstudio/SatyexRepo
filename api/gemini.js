// Vercel Serverless Function: /api/gemini
// Keeps GEMINI_API_KEY strictly server-side via Vercel Environment Variables.

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

const TEXT_MODELS = [
  process.env.GEMINI_TEXT_MODEL,
  'gemini-3.5-flash-lite',
  'gemini-3.6-flash',
  'gemini-3.8-flash'
].filter(Boolean);

const IMAGE_MODELS = [
  process.env.GEMINI_IMAGE_MODEL,
  'gemini-nano-banana-3',
  'gemini-3.1-flash-image',
  'gemini-nano-banana-2.1',
  'gemini-2.5-flash-image'
].filter(Boolean);

const SATYEXBOT_SYSTEM = `
You are SatyexBot, the official creative agency AI assistant for SatyexStudio (Nateran, Vidisha, MP, India; +91 9424482069, satyexstudio@gmail.com).
Always give crisp, accurate answers using ONLY SatyexStudio's official INR packages:
- Video Editing: VID-01 Trial Short (₹99, 1 video <=2m, 24h), VID-02 Starter 3-Video Pack (₹200, 2-3d), VID-03 Creator Long-Form 3 Videos <=30m (₹500, 3-5d), VID-04 Gaming Montage/VFX (₹350, 2-3d), VID-05 Cinema & Film up to 4h (₹1,000, 7-10d).
- Web Development: WEB-01 Single-Page Portfolio (₹149, 24-48h), WEB-02 Basic Web up to 5 pages (₹199, 2-3d), WEB-03 Pro/VIP Web up to 15 pages w/ Auth & DB (₹499, 4-6d), WEB-04 Ultimate Business up to 30 pages w/ Admin, Domain & SSL (₹2,999, 7-14d).
- Graphic & Thumbnails: DSN-01 Single YouTube Thumbnail (₹49, 12-24h), DSN-02 Creator 5-Thumbnail Combo (₹199, 2-3d), DSN-03 Brand Logo & Identity Pack (₹299, 2-4d).
Keep replies helpful, friendly, and under 110 words.
`.trim();

function safeParseJson(rawText, fallback = {}) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

function sanitizeText(val, maxLen = 1200) {
  return String(val ?? '').trim().slice(0, maxLen);
}

function extractText(data) {
  return (data?.candidates?.[0]?.content?.parts || [])
    .map((p) => p.text || '')
    .join('')
    .trim();
}

function friendlyUpstreamError(status, fallbackMsg) {
  if (status === 429) return 'AI usage limit reached right now. Please try again in a minute.';
  if (status === 401 || status === 403) return 'AI service authentication failed. Please try again later.';
  return fallbackMsg;
}

async function callGemini(model, body, apiKey) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const resp = await fetch(
      `${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal
      }
    );
    const data = await resp.json().catch(() => ({}));
    return { ok: resp.ok, status: resp.status, data };
  } catch (err) {
    console.error(`[api/gemini] Request error on ${model}:`, err?.message || err);
    return { ok: false, status: 504, data: {} };
  } finally {
    clearTimeout(timer);
  }
}

async function callTextWithFallback(payload, apiKey) {
  let lastStatus = 502;
  for (const model of [...new Set(TEXT_MODELS)]) {
    const result = await callGemini(model, payload, apiKey);
    if (result.ok) {
      const text = extractText(result.data);
      if (text) return { ok: true, model, text, data: result.data };
    }
    lastStatus = result.status || 502;
    console.error(`[api/gemini] Text model ${model} failed (${lastStatus}):`, result.data?.error?.message || 'Empty response');
  }
  return { ok: false, status: lastStatus };
}

function normalizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];
  const cleaned = [];
  for (const item of rawHistory.slice(-10)) {
    const text = sanitizeText(item?.text, 800);
    if (!text) continue;
    const role = item?.role === 'model' ? 'model' : 'user';
    if (cleaned.length === 0 && role === 'model') continue;
    cleaned.push({ role, parts: [{ text }] });
  }
  // Gemini 3.5+ rejects requests ending with a prefilled model turn before user message is added.
  while (cleaned.length > 0 && cleaned[cleaned.length - 1].role !== 'model') {
    cleaned.pop();
  }
  return cleaned;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('[api/gemini] GEMINI_API_KEY environment variable is missing.');
    return res.status(503).json({
      error: 'AI service is temporarily unavailable. Please try again later or chat on WhatsApp.'
    });
  }

  let body = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  } catch {
    return res.status(400).json({ error: 'Invalid request format.' });
  }

  try {
    const mode = sanitizeText(body.mode, 24);

    if (mode === 'chat') {
      const message = sanitizeText(body.message, 1000);
      if (!message) return res.status(400).json({ error: 'Message is required.' });

      const history = normalizeHistory(body.history);
      const payload = {
        systemInstruction: { parts: [{ text: SATYEXBOT_SYSTEM }] },
        contents: [...history, { role: 'user', parts: [{ text: message }] }],
        generationConfig: { maxOutputTokens: 320 }
      };

      const result = await callTextWithFallback(payload, apiKey);
      if (!result.ok) {
        const httpStatus = result.status === 429 ? 429 : 502;
        return res.status(httpStatus).json({
          error: friendlyUpstreamError(result.status, 'SatyexBot AI is temporarily busy. Try again shortly.')
        });
      }
      return res.status(200).json({ reply: result.text });
    }

    if (mode === 'reels') {
      const niche = sanitizeText(body.niche, 200) || 'Digital Creator';
      const vibe = sanitizeText(body.vibe, 80) || 'High-Energy Fast Hook';
      const prompt = `Generate Instagram Reels / YouTube Shorts hooks for niche "${niche}" with vibe "${vibe}".
Return strict JSON with keys: "hooks" (array of 4 punchy 3-second hooks), "caption" (engaging CTA caption), "hashtags" (array of 8 hashtags starting with #).`;

      const payload = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' }
      };
      const result = await callTextWithFallback(payload, apiKey);
      if (!result.ok) {
        const httpStatus = result.status === 429 ? 429 : 502;
        return res.status(httpStatus).json({
          error: friendlyUpstreamError(result.status, 'Could not generate hooks right now. Please try again in a moment.')
        });
      }
      const parsed = safeParseJson(result.text, {});
      return res.status(200).json({
        hooks: Array.isArray(parsed.hooks) ? parsed.hooks.slice(0, 6) : [],
        caption: typeof parsed.caption === 'string' ? parsed.caption : '',
        hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags.slice(0, 10) : []
      });
    }

    if (mode === 'audit') {
      const target = sanitizeText(body.target, 300);
      const auditType = sanitizeText(body.auditType, 60) || 'Website Check';
      if (!target) return res.status(400).json({ error: 'Enter a website URL or video title.' });

      const prompt = `Perform a conversion & UX audit for "${target}" (mode: ${auditType}).
Return strict JSON with keys: "score" (integer 65..96), "summary" (1-2 sentences), "strengths" (array of 3), "fixes" (array of 3).`;

      const payload = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' }
      };
      const result = await callTextWithFallback(payload, apiKey);
      if (!result.ok) {
        const httpStatus = result.status === 429 ? 429 : 502;
        return res.status(httpStatus).json({
          error: friendlyUpstreamError(result.status, 'Could not run the audit right now. Please try again in a moment.')
        });
      }
      const parsed = safeParseJson(result.text, {});
      return res.status(200).json({
        score: Number.isFinite(Number(parsed.score)) ? Math.max(0, Math.min(100, Math.round(Number(parsed.score)))) : 80,
        summary: typeof parsed.summary === 'string' ? parsed.summary : 'Audit completed.',
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 4) : [],
        fixes: Array.isArray(parsed.fixes) ? parsed.fixes.slice(0, 4) : []
      });
    }

    if (mode === 'logo') {
      const brandName = sanitizeText(body.brandName, 80) || 'SatyexStudio';
      const tagline = sanitizeText(body.tagline, 100);
      const userPrompt = sanitizeText(body.prompt, 500);
      const cleanIconOnly = Boolean(body.cleanIconOnly);
      if (!userPrompt) return res.status(400).json({ error: 'Describe the logo first.' });

      const fullPrompt = cleanIconOnly
        ? `Design a centered, high-contrast minimal square (1:1) vector emblem on a sleek deep charcoal background (#101216) based on: "${userPrompt}". Do NOT include any text or words inside the artwork.`
        : `Design a centered, studio-grade square (1:1) logo mark on a deep charcoal background (#101216) for "${brandName}"${tagline ? ` (${tagline})` : ''}. Concept: "${userPrompt}". Crisp minimal edges, soft cloud-silver studio lighting.`;

      const payload = {
        contents: [{ role: 'user', parts: [{ text: fullPrompt }] }],
        generationConfig: { responseModalities: ['IMAGE', 'TEXT'] }
      };

      let lastStatus = 502;
      for (const model of [...new Set(IMAGE_MODELS)]) {
        const result = await callGemini(model, payload, apiKey);
        if (result.ok) {
          const parts = result.data?.candidates?.[0]?.content?.parts || [];
          const imgPart = parts.find((p) => p.inlineData?.data);
          if (imgPart) {
            const mime = imgPart.inlineData.mimeType || 'image/png';
            return res.status(200).json({
              imageDataUrl: `data:${mime};base64,${imgPart.inlineData.data}`,
              note: 'Generated with Satyex AI Studio'
            });
          }
        } else {
          lastStatus = result.status || 502;
          console.error(`[api/gemini] Image model ${model} failed (${lastStatus}):`, result.data?.error?.message || 'No image returned');
        }
      }
      const httpStatus = lastStatus === 429 ? 429 : 502;
      return res.status(httpStatus).json({
        error: friendlyUpstreamError(
          lastStatus,
          'AI logo generation is temporarily unavailable right now. Please try again later or book our ₹299 Brand Logo Pack.'
        )
      });
    }

    return res.status(400).json({ error: 'Unsupported mode.' });
  } catch (err) {
    console.error('[api/gemini] Unhandled error:', err?.message || err);
    return res.status(500).json({ error: 'Something went wrong. Please try again shortly.' });
  }
}
