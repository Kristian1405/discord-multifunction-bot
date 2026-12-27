const config = require('../../config/config');

class GeminiProvider {
  constructor() {
    this.name = 'gemini';
  }

  async chat({ messages, model, maxTokens, temperature }) {
    if (!config.ai.geminiKey) throw new Error('GEMINI_API_KEY belum dikonfigurasi.');
    const modelName = model || config.ai.model || 'gemini-1.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(config.ai.geminiKey)}`;

    // Convert OpenAI-style messages to Gemini contents.
    const system = messages.find((m) => m.role === 'system')?.content || '';
    const contents = messages.filter((m) => m.role !== 'system').map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const body = {
      contents,
      systemInstruction: system ? { parts: [{ text: system }] } : undefined,
      generationConfig: {
        maxOutputTokens: maxTokens || config.ai.maxTokens,
        temperature: temperature ?? config.ai.temperature,
      },
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`Gemini API error (${res.status}). ${txt.slice(0, 200)}`);
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
    return text.trim() || '(no response)';
  }
}

module.exports = { GeminiProvider };
