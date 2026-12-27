class MemoryManager {
  constructor({ maxHistory = 15 } = {}) {
    this.maxHistory = maxHistory;
    this.sessions = new Map(); // key -> [{role, content}]
  }

  key(guildId, userId) {
    return `${guildId || 'dm'}:${userId}`;
  }

  get(guildId, userId) {
    const k = this.key(guildId, userId);
    return this.sessions.get(k) || [];
  }

  append(guildId, userId, role, content) {
    const k = this.key(guildId, userId);
    const arr = this.sessions.get(k) || [];
    arr.push({ role, content: String(content).slice(0, 4000) });
    // keep last N exchanges (2 messages each) + allow small buffer
    const max = this.maxHistory * 2;
    if (arr.length > max) arr.splice(0, arr.length - max);
    this.sessions.set(k, arr);
    return arr;
  }

  clear(guildId, userId) {
    this.sessions.delete(this.key(guildId, userId));
  }
}

module.exports = { MemoryManager };
