// EssayFix local dev server — serves frontend + API without Vercel
const http = require('http');
const fs = require('fs');
const path = require('path');
const https = require('https');

const API_BASE = process.env.LLM_BASE_URL || 'https://open.bigmodel.cn/api/paas';
// Read .env.local if exists
require('dotenv').config({ path: path.join(__dirname, '.env.local') });
const API_KEY = process.env.GLM_API_KEY || process.env.LLM_API_KEY || '';
console.log('API Key:', API_KEY ? 'loaded (' + API_KEY.substring(0, 8) + '...)' : 'MISSING');
const MODEL = process.env.LLM_MODEL || 'glm-4-flash';
const PORT = 3000;

const SYSTEM_PROMPT = `You are an expert English writing tutor. Analyze the given essay and return a JSON object with exactly these fields:
- "score": integer 0-100 (grammar 40%, vocabulary 20%, coherence 20%, structure 20%)
- "errors": array of { "original": string, "corrected": string, "reason": string }
- "suggestions": array of improvement suggestion strings
- "modelEssay": string — a rewritten improved version of the essay

Rules:
- Return ONLY valid JSON, no markdown fences, no commentary.
- Keep modelEssay close to the original meaning and length.
- If the essay is very short (<20 words), still analyze it honestly.
- If no errors found, return empty errors array.
- errors array: max 20 items; suggestions array: max 10 items.`;

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml'
};

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();

  // --- API route ---
  if (req.url === '/api/essay-fix' && req.method === 'POST') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', async () => {
      try {
        const { essay } = JSON.parse(body);
        if (!essay?.trim()) return res.status(400).json({ error: 'Essay text is required.' });
        if (essay.length > 10000) return res.status(400).json({ error: 'Essay too long (max 10,000 chars).' });
        if (!API_KEY) return res.status(500).json({ error: 'API key not configured.' });

        const apiData = JSON.stringify({
          model: MODEL,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: essay }
          ],
          temperature: 0.3,
          max_tokens: 2048
        });

        const apiRes = await new Promise((resolve, reject) => {
          const url = new URL('/v4/chat/completions', API_BASE);
          const r = https.request({
            hostname: url.hostname, path: url.pathname, method: 'POST',
            headers: { 'Authorization': `Bearer ${API_KEY}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(apiData) },
            timeout: 25000
          }, resolve);
          r.on('error', reject);
          r.on('timeout', () => { r.destroy(); reject(new Error('timeout')); });
          r.write(apiData);
          r.end();
        });

        let responseData = '';
        apiRes.on('data', c => responseData += c);
        apiRes.on('end', () => {
          try {
            const llm = JSON.parse(responseData);
            let content = llm?.choices?.[0]?.message?.content;
            if (!content?.trim()) return res.status(502).json({ error: 'AI returned empty.' });
            let cleaned = content.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
            let result = JSON.parse(cleaned);
            if (typeof result.score !== 'number') result.score = 0;
            if (!Array.isArray(result.errors)) result.errors = [];
            if (!Array.isArray(result.suggestions)) result.suggestions = [];
            if (typeof result.modelEssay !== 'string') result.modelEssay = '';
            res.status(200).json(result);
          } catch (e) {
            res.status(502).json({ error: 'Failed to parse AI response.' });
          }
        });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });
    return;
  }

  // --- Static files ---
  let filePath = req.url === '/' ? '/index.html' : req.url;
  // Strip query string
  filePath = filePath.split('?')[0];
  const fullPath = path.join(__dirname, 'public', filePath);
  fs.readFile(fullPath, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not Found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fullPath)] || 'text/plain' });
    res.end(data);
  });
});

server.listen(PORT, () => console.log(`EssayFix running at http://localhost:${PORT}`));
