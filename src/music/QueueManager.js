class QueueManager {
  constructor({ maxSize = 100 } = {}) {
    this.maxSize = maxSize;
    this.items = [];
    this.current = null;
    this.loopMode = 'off'; // off | track | queue
    this.previous = null;
  }

  add(track) {
    if (this.items.length >= this.maxSize) {
      const err = new Error(`Queue penuh (maks ${this.maxSize} lagu).`);
      err.code = 'QUEUE_FULL';
      throw err;
    }
    this.items.push(track);
    return this.items.length;
  }

  addMany(tracks) {
    const added = [];
    for (const t of tracks) {
      if (this.items.length >= this.maxSize) break;
      this.items.push(t);
      added.push(t);
    }
    return added;
  }

  next() {
    this.previous = this.current;
    if (this.loopMode === 'track' && this.current) {
      return { ...this.current };
    }
    if (this.loopMode === 'queue' && this.current) {
      this.items.push({ ...this.current });
    }
    this.current = this.items.shift() || null;
    return this.current;
  }

  peek() {
    return this.items[0] || null;
  }

  clear() {
    this.items = [];
    this.current = null;
    this.previous = null;
  }

  remove(position) {
    const index = position - 1;
    if (index < 0 || index >= this.items.length) return null;
    return this.items.splice(index, 1)[0];
  }

  shuffle() {
    for (let i = this.items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.items[i], this.items[j]] = [this.items[j], this.items[i]];
    }
    return this.items.length;
  }

  setLoop(mode) {
    const allowed = ['off', 'track', 'queue'];
    if (!allowed.includes(mode)) throw new Error('Mode loop tidak valid.');
    this.loopMode = mode;
    return this.loopMode;
  }

  size() {
    return this.items.length;
  }

  isEmpty() {
    return this.items.length === 0;
  }

  toArray(limit = 10, offset = 0) {
    return this.items.slice(offset, offset + limit);
  }
}

module.exports = { QueueManager };
