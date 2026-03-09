class MemoryStore {
  constructor() {
    this.store = new Map();
    this.timers = new Map();
  }

  get(key) {
    const data = this.store.get(key);
    if (!data) return undefined;
    if (Date.now() > data.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return data.value;
  }

  set(key, value, ttl = 60000) {
    const expiresAt = Date.now() + ttl;
    this.store.set(key, { value, expiresAt });
    if (this.timers.has(key)) clearTimeout(this.timers.get(key));
    this.timers.set(
      key, 
      setTimeout(() => {
        this.store.delete(key);
        this.timers.delete(key);
      }, ttl)
    );
  }

  increment(key, ttl = 60000) {
    let usage = this.get(key);
    if (!usage) {
      usage = { count: 1, resetTime: Date.now() + ttl };
    } else {
      usage.count += 1;
    }
    this.set(key, usage, ttl);
    return usage;
  }

  reset(key) {
    this.store.delete(key);
    if (this.timers.has(key)) {
      clearTimeout(this.timers.get(key));
      this.timers.delete(key);
    }
  }

  cleanup() {
    const now = Date.now();
    for (const [key, data] of this.store.entries()) {
      if (now > data.expiresAt) {
        this.reset(key);
      }
    }
  }
}

module.exports = MemoryStore;