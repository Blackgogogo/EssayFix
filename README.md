# EssayFix

> AI-Powered English Essay Checker · Vue 2 + Vercel

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Set environment variables
cp .env.example .env.local
# Edit .env.local with your API key:
#   LLM_API_KEY=sk-xxx
#   LLM_BASE_URL=https://api.deepseek.com   (optional)
#   LLM_MODEL=deepseek-chat                   (optional)

# 3. Run locally
vercel dev

# 4. Deploy
vercel
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `LLM_API_KEY` | DeepSeek / OpenAI API key | *(required)* |
| `LLM_BASE_URL` | API base URL | `https://api.deepseek.com` |
| `LLM_MODEL` | Model name | `deepseek-chat` |

## Features

- 🎯 Essay scoring (0-100) with grammar/vocabulary/coherence/structure
- ❌ Error detection with corrections & reasons
- 💡 Improvement suggestions
- 📝 Rewritten improved version
- 📱 Mobile-friendly responsive design
- ⚡ No login, no payment, no tracking

## Tech Stack

- **Frontend**: Vue 2.7 + vanilla CSS
- **Backend**: Vercel Serverless Functions
- **AI**: DeepSeek / OpenAI compatible API
