const config = require('../config/config');
const { MemoryManager } = require('./MemoryManager');
const { PromptManager } = require('./PromptManager');
const { OpenAIProvider } = require('./providers/OpenAIProvider');
const { GeminiProvider } = require('./providers/GeminiProvider');

class AIManager {
  constructor() {
    this.memory = new MemoryManager({ maxHistory: config.ai.maxHistory });
    this.prompt = new PromptManager();
    this.providers = {
      openai: new OpenAIProvider(),
      gemini: new GeminiProvider(),
    };
  }

  getProvider() {
    const name = (config.ai.provider || 'openai').toLowerCase();
    const provider = this.providers[name];
    if (!provider) throw new Error(`AI provider "${name}" tidak didukung.`);
    return provider;
  }

  async ask({ guildId, userId, prompt }) {
    const provider = this.getProvider();
    const history = this.memory.get(guildId, userId);
    const messages = [
      { role: 'system', content: this.prompt.buildSystemPrompt() },
      ...history,
      { role: 'user', content: prompt },
    ];
    const reply = await provider.chat({
      messages,
      model: config.ai.model,
      maxTokens: config.ai.maxTokens,
      temperature: config.ai.temperature,
    });
    this.memory.append(guildId, userId, 'user', prompt);
    this.memory.append(guildId, userId, 'assistant', reply);
    return reply;
  }

  clear(guildId, userId) {
    this.memory.clear(guildId, userId);
  }
}

const aiManager = new AIManager();
module.exports = { aiManager, AIManager };
