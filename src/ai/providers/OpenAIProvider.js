const OpenAI = require('openai');
const config = require('../../config/config');

class OpenAIProvider {
  constructor() {
    this.name = 'openai';
    this.client = null;
  }

  _client() {
    if (!config.ai.openaiKey) throw new Error('OPENAI_API_KEY belum dikonfigurasi.');
    if (!this.client) this.client = new OpenAI({ apiKey: config.ai.openaiKey });
    return this.client;
  }

  async chat({ messages, model, maxTokens, temperature }) {
    const client = this._client();
    const res = await client.chat.completions.create({
      model: model || config.ai.model || 'gpt-4o-mini',
      messages,
      max_tokens: maxTokens || config.ai.maxTokens,
      temperature: temperature ?? config.ai.temperature,
    });
    return res.choices?.[0]?.message?.content?.trim() || '(no response)';
  }
}

module.exports = { OpenAIProvider };
