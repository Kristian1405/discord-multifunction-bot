const dotenv = require('dotenv');

dotenv.config();

function num(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

module.exports = {
  discord: {
    token: process.env.DISCORD_TOKEN || '',
    clientId: process.env.CLIENT_ID || '',
    guildId: process.env.GUILD_ID || '',
  },
  ai: {
    provider: (process.env.AI_PROVIDER || 'openai').toLowerCase(),
    openaiKey: process.env.OPENAI_API_KEY || '',
    geminiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.AI_MODEL || '',
    maxHistory: num(process.env.AI_MAX_HISTORY, 15),
    maxTokens: num(process.env.AI_MAX_TOKENS, 1024),
    temperature: process.env.AI_TEMPERATURE === undefined ? 0.7 : Number(process.env.AI_TEMPERATURE),
  },
  music: {
    youtubeApiKey: process.env.YOUTUBE_API_KEY || '',
    spotifyClientId: process.env.SPOTIFY_CLIENT_ID || '',
    spotifyClientSecret: process.env.SPOTIFY_CLIENT_SECRET || '',
    defaultVolume: Math.min(100, Math.max(1, num(process.env.MUSIC_DEFAULT_VOLUME, 50))),
    maxQueueSize: num(process.env.MUSIC_MAX_QUEUE_SIZE, 100),
    idleTimeoutMs: num(process.env.MUSIC_IDLE_TIMEOUT_MS, 300000),
  },
};
