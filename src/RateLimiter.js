const MemoryStore = require('./MemoryStore');
const RedisStore = require('./RedisStore');
const utils = require('./utils');

class RateLimiter {
  constructor({ limit = 100, window = 60, burst = 0, store = new MemoryStore() } = {}) {
    this.limit = limit;
    this.window = window;
    this.burst = burst;
    this.store = store;
  }

  async check(key) {
    const usage = await this.store.get(key);
    const now = Date.now();

    if (!usage || now > usage.resetTime) {
      return true;
    }

    return usage.count < (this.limit + this.burst);
  }

  async increment(key) {
    let usage = await this.store.get(key);
    const now = Date.now();
    const resetTime = now + this.window * 1000;

    if (!usage || now > usage.resetTime) {
      usage = { count: 1, resetTime };
    } else {
      usage.count += 1;
    }
    await this.store.set(key, usage);
    return usage;
  }

  async reset(key) {
    await this.store.reset(key);
  }

  middleware() {
    return async (req, res, next) => {
      const key = utils.getKey(req);
      const allowed = await this.check(key);
      if (!allowed) {
        res.status(429).end();
        return;
      }
      await this.increment(key);
      next();
    };
  }
}

module.exports = RateLimiter;