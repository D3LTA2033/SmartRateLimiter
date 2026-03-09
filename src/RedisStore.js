class RedisStore {
  constructor(client) {
    this.client = client;
  }

  async get(key) {
    const data = await this.client.get(key);
    if (!data) return undefined;
    return JSON.parse(data);
  }

  async set(key, value, ttl = 60000) {
    await this.client.set(key, JSON.stringify(value), 'PX', ttl);
  }

  async increment(key, ttl = 60000) {
    let usage = await this.get(key);
    const now = Date.now();
    if (!usage || now > usage.resetTime) {
      usage = { count: 1, resetTime: now + ttl };
    } else {
      usage.count += 1;
    }
    await this.set(key, usage, ttl);
    return usage;
  }

  async reset(key) {
    await this.client.del(key);
  }
}

module.exports = RedisStore;