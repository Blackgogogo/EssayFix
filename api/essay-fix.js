// EssayFix — Vercel Serverless API
// Calls ZhipuAI (智谱) / OpenAI-compatible endpoint for essay correction

const API_BASE = process.env.LLM_BASE_URL || 'https://open.bigmodel.cn/api/paas'
const API_KEY = process.env.LLM_API_KEY || ''
const MODEL = process.env.LLM_MODEL || 'glm-4-flash'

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
- errors array: max 20 items; suggestions array: max 10 items.`

module.exports = async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') {
    return res.status(204).end()
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { essay } = req.body || {}

  if (!essay || typeof essay !== 'string' || !essay.trim()) {
    return res.status(400).json({ error: 'Essay text is required.' })
  }

  if (essay.length > 10000) {
    return res.status(400).json({ error: 'Essay too long (max 10,000 characters).' })
  }

  if (!API_KEY) {
    return res.status(500).json({ error: 'API key not configured. Set LLM_API_KEY env var.' })
  }

  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 25000)

    const llmRes = await fetch(`${API_BASE}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: essay }
        ],
        temperature: 0.3,
        max_tokens: 2048
      }),
      signal: controller.signal
    })

    clearTimeout(timeout)

    if (!llmRes.ok) {
      const errText = await llmRes.text().catch(() => '')
      console.error('LLM API error:', llmRes.status, errText)
      return res.status(502).json({ error: `AI service error (${llmRes.status}).` })
    }

    const llmData = await llmRes.json()
    const content = llmData?.choices?.[0]?.message?.content

    if (!content || !content.trim()) {
      return res.status(502).json({ error: 'AI returned an empty response.' })
    }

    // Strip markdown code fences if present
    let cleaned = content.trim()
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '')
    }

    let result
    try {
      result = JSON.parse(cleaned)
    } catch (e) {
      console.error('JSON parse failed:', cleaned.slice(0, 200))
      return res.status(502).json({ error: 'Failed to parse AI response.' })
    }

    // Validate required fields
    if (typeof result.score !== 'number') result.score = 0
    if (!Array.isArray(result.errors)) result.errors = []
    if (!Array.isArray(result.suggestions)) result.suggestions = []
    if (typeof result.modelEssay !== 'string') result.modelEssay = ''

    return res.status(200).json(result)
  } catch (err) {
    if (err.name === 'AbortError') {
      console.error('LLM request timed out')
      return res.status(504).json({ error: 'AI service timed out.' })
    }
    console.error('Internal error:', err)
    return res.status(500).json({ error: 'Internal server error.' })
  }
}
