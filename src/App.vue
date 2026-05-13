<template>
  <div class="container">
    <!-- Header -->
    <header class="header">
      <h1>✏️ EssayFix</h1>
      <p class="subtitle">AI-Powered English Essay Checker</p>
    </header>

    <!-- Input Section -->
    <section class="input-section">
      <label for="essay-input">Paste your essay below:</label>
      <textarea
        id="essay-input"
        v-model="essay"
        placeholder="Type or paste your English essay here..."
        :disabled="loading"
        rows="10"
      ></textarea>
      <div class="actions">
        <span class="char-count">{{ essay.length }} chars</span>
        <button
          class="btn-submit"
          :disabled="!essay.trim() || loading"
          @click="submitEssay"
        >
          <span v-if="loading" class="spinner"></span>
          <span v-else>🔍 Check Essay</span>
        </button>
      </div>
    </section>

    <!-- Error Alert -->
    <div v-if="errorMsg" class="alert alert-error">
      <strong>Error:</strong> {{ errorMsg }}
    </div>

    <!-- Results Section -->
    <section v-if="result" class="results-section">
      <!-- Score -->
      <div class="card score-card">
        <div class="score-ring" :class="scoreClass">
          <span class="score-value">{{ result.score }}</span>
          <span class="score-label">/100</span>
        </div>
        <div class="score-detail">
          <h3>Overall Score</h3>
          <p>{{ scoreComment }}</p>
        </div>
      </div>

      <!-- Errors -->
      <div v-if="result.errors && result.errors.length" class="card">
        <h3>❌ Errors Found ({{ result.errors.length }})</h3>
        <ul class="error-list">
          <li v-for="(err, i) in result.errors" :key="i">
            <span class="err-original">{{ err.original }}</span>
            <span class="err-arrow">→</span>
            <span class="err-corrected">{{ err.corrected }}</span>
            <span class="err-reason">— {{ err.reason }}</span>
          </li>
        </ul>
      </div>

      <!-- Suggestions -->
      <div v-if="result.suggestions && result.suggestions.length" class="card">
        <h3>💡 Suggestions ({{ result.suggestions.length }})</h3>
        <ul class="suggestion-list">
          <li v-for="(sug, i) in result.suggestions" :key="i">{{ sug }}</li>
        </ul>
      </div>

      <!-- Model Essay -->
      <div v-if="result.modelEssay" class="card">
        <h3>📝 Improved Version</h3>
        <div class="model-essay">{{ result.modelEssay }}</div>
      </div>
    </section>

    <!-- Footer -->
    <footer class="footer">
      <p>EssayFix · Powered by AI · Free &amp; No Login Required</p>
    </footer>
  </div>
</template>

<script>
const API_URL = '/api/essay-fix'

export default {
  name: 'App',
  data() {
    return {
      essay: '',
      loading: false,
      result: null,
      errorMsg: ''
    }
  },
  computed: {
    scoreClass() {
      const s = this.result ? this.result.score : 0
      if (s >= 80) return 'score-high'
      if (s >= 60) return 'score-mid'
      return 'score-low'
    },
    scoreComment() {
      const s = this.result ? this.result.score : 0
      if (s >= 90) return 'Excellent! Minimal improvements needed.'
      if (s >= 80) return 'Very good! A few minor tweaks.'
      if (s >= 60) return 'Good effort. Review the suggestions below.'
      if (s >= 40) return 'Needs improvement. Focus on grammar and vocabulary.'
      return 'Keep practicing! Review the errors carefully.'
    }
  },
  methods: {
    async submitEssay() {
      if (!this.essay.trim()) return
      this.loading = true
      this.result = null
      this.errorMsg = ''

      try {
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 30000)

        const res = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ essay: this.essay }),
          signal: controller.signal
        })

        clearTimeout(timeout)

        if (!res.ok) {
          throw new Error(`Server returned ${res.status}`)
        }

        const text = await res.text()

        if (!text.trim()) {
          throw new Error('Server returned an empty response. Please try again.')
        }

        let data
        try {
          data = JSON.parse(text)
        } catch (e) {
          throw new Error('Invalid response format. Please try again.')
        }

        this.result = data
      } catch (err) {
        if (err.name === 'AbortError') {
          this.errorMsg = 'Request timed out (30s). The essay may be too long or the server is busy.'
        } else {
          this.errorMsg = err.message
        }
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<style>
/* --- Layout --- */
.container {
  max-width: 720px;
  margin: 0 auto;
  padding: 20px 16px 40px;
}

/* --- Header --- */
.header {
  text-align: center;
  margin-bottom: 28px;
  padding-top: 16px;
}
.header h1 {
  font-size: 2rem;
  font-weight: 700;
  color: #2b6cb0;
}
.subtitle {
  color: #718096;
  font-size: 0.95rem;
  margin-top: 4px;
}

/* --- Input --- */
.input-section label {
  display: block;
  font-weight: 600;
  margin-bottom: 8px;
  color: #2d3748;
}
textarea {
  width: 100%;
  padding: 14px;
  border: 2px solid #cbd5e0;
  border-radius: 10px;
  font-size: 15px;
  line-height: 1.6;
  resize: vertical;
  background: #fff;
  transition: border-color 0.2s;
  font-family: inherit;
}
textarea:focus {
  outline: none;
  border-color: #4299e1;
}
textarea:disabled {
  background: #edf2f7;
}
.actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 10px;
}
.char-count {
  font-size: 0.85rem;
  color: #a0aec0;
}
.btn-submit {
  background: #3182ce;
  color: #fff;
  border: none;
  padding: 10px 28px;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: background 0.2s;
}
.btn-submit:hover:not(:disabled) {
  background: #2b6cb0;
}
.btn-submit:disabled {
  background: #a0aec0;
  cursor: not-allowed;
}

/* --- Spinner --- */
.spinner {
  display: inline-block;
  width: 18px;
  height: 18px;
  border: 3px solid rgba(255,255,255,0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* --- Alert --- */
.alert {
  margin-top: 16px;
  padding: 12px 16px;
  border-radius: 8px;
  font-size: 0.9rem;
}
.alert-error {
  background: #fff5f5;
  border: 1px solid #fc8181;
  color: #c53030;
}

/* --- Cards --- */
.results-section {
  margin-top: 24px;
}
.card {
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}
.card h3 {
  font-size: 1.05rem;
  margin-bottom: 12px;
  color: #2d3748;
}

/* --- Score --- */
.score-card {
  display: flex;
  align-items: center;
  gap: 24px;
}
.score-ring {
  width: 90px;
  height: 90px;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.score-value { font-size: 2rem; font-weight: 700; line-height: 1; }
.score-label { font-size: 0.8rem; color: #718096; }
.score-high { background: #f0fff4; color: #276749; border: 3px solid #48bb78; }
.score-mid  { background: #fffff0; color: #975a16; border: 3px solid #ecc94b; }
.score-low  { background: #fff5f5; color: #9b2c2c; border: 3px solid #fc8181; }
.score-detail h3 { margin-bottom: 4px; }
.score-detail p  { color: #718096; font-size: 0.9rem; }

/* --- Errors --- */
.error-list {
  list-style: none;
  padding: 0;
}
.error-list li {
  padding: 8px 0;
  border-bottom: 1px solid #edf2f7;
  font-size: 0.92rem;
  line-height: 1.5;
}
.error-list li:last-child { border-bottom: none; }
.err-original  { color: #e53e3e; text-decoration: line-through; font-weight: 500; }
.err-arrow     { margin: 0 8px; color: #a0aec0; }
.err-corrected { color: #276749; font-weight: 600; }
.err-reason    { color: #718096; font-size: 0.85rem; }

/* --- Suggestions --- */
.suggestion-list {
  list-style: none;
  padding: 0;
}
.suggestion-list li {
  padding: 8px 0;
  border-bottom: 1px solid #edf2f7;
  font-size: 0.92rem;
  color: #2d3748;
}
.suggestion-list li:last-child { border-bottom: none; }

/* --- Model Essay --- */
.model-essay {
  background: #f7fafc;
  border-left: 4px solid #4299e1;
  padding: 16px;
  border-radius: 0 8px 8px 0;
  line-height: 1.7;
  font-size: 0.95rem;
  white-space: pre-wrap;
}

/* --- Footer --- */
.footer {
  text-align: center;
  margin-top: 40px;
  color: #a0aec0;
  font-size: 0.8rem;
}

/* --- Responsive --- */
@media (max-width: 480px) {
  .header h1 { font-size: 1.6rem; }
  .score-card { flex-direction: column; text-align: center; }
  .container { padding: 12px 12px 32px; }
}
</style>
