const RateLimiter = require('../src/RateLimiter');
const MemoryStore = require('../src/MemoryStore');
const RedisStore = require('../src/RedisStore');
const utils = require('../src/utils');
const express = require('express');
const request = require('supertest');

describe('RateLimiter core logic', () => {
  let limiter;
  let store;
  const key = 'user:test';

  beforeEach(() => {
    store = new MemoryStore();
    limiter = new RateLimiter({ limit: 3, window: 1, burst: 1, store });
  });

  test('check() returns true for new key', async () => {
    expect(await limiter.check(key)).toBe(true);
  });

  test('increment() increases count', async () => {
    let usage = await limiter.increment(key);
    expect(usage.count).toBe(1);
    usage = await limiter.increment(key);
    expect(usage.count).toBe(2);
  });

  test('check() returns false when limit + burst exceeded', async () => {
    for (let i = 0; i < 4; ++i) await limiter.increment(key);
    expect(await limiter.check(key)).toBe(false);
  });

  test('reset() resets key usage', async () => {
    for (let i = 0; i < 3; ++i) await limiter.increment(key);
    await limiter.reset(key);
    expect(await limiter.check(key)).toBe(true);
  });

  test('respects resetTime window', async () => {
    await limiter.increment(key);
    let usage = await store.get(key);
    const expired = { ...usage, resetTime: Date.now() - 10 };
    await store.set(key, expired);
    expect(await limiter.check(key)).toBe(true);
  });
});

describe('RateLimiter middleware', () => {
  let app;
  let limiter;
  let store;

  beforeEach(() => {
    store = new MemoryStore();
    limiter = new RateLimiter({ limit: 2, window: 1, store });

    app = express();
    app.get('/api', limiter.middleware(), (req, res) => {
      res.status(200).send('ok');
    });
  });

  test('middleware allows requests below limit', async () => {
    const agent = request(app);
    const res1 = await agent.get('/api');
    const res2 = await agent.get('/api');
    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);
  });

  test('middleware blocks after exceeding limit', async () => {
    const agent = request(app);
    await agent.get('/api');
    await agent.get('/api');
    const res3 = await agent.get('/api');
    expect(res3.status).toBe(429);
  });
});

describe('MemoryStore integration', () => {
  let store;
  let limiter;
  const key = 'integration:memory';

  beforeEach(() => {
    store = new MemoryStore();
    limiter = new RateLimiter({ limit: 2, window: 1, store });
  });

  test('data expires after window', async () => {
    await limiter.increment(key);
    let usage = await store.get(key);
    expect(usage.count).toBe(1);
    const expired = { ...usage, resetTime: Date.now() - 500 };
    store.set(key, expired, 1);
    expect(await limiter.check(key)).toBe(true);
  });
});

describe('RedisStore integration', () => {
  let client;
  let store;
  let limiter;
  const key = 'integration:redis';

  beforeAll(async () => {
    const redis = require('ioredis-mock');
    client = new redis();
    store = new RedisStore(client);
    limiter = new RateLimiter({ limit: 2, window: 1, store });
  });

  afterAll(async () => {
    await client.quit();
  });

  test('increment and check work as expected', async () => {
    expect(await limiter.check(key)).toBe(true);
    await limiter.increment(key);
    await limiter.increment(key);
    expect(await limiter.check(key)).toBe(false);
  });

  test('reset clears count in Redis', async () => {
    await limiter.increment(key);
    await limiter.reset(key);
    expect(await limiter.check(key)).toBe(true);
  });
});

describe('utils', () => {
  test('currentTimeSeconds returns integer seconds', () => {
    const now = Date.now();
    const utilsNow = utils.currentTimeSeconds();
    expect(Number.isInteger(utilsNow)).toBe(true);
    expect(utilsNow).toBeCloseTo(Math.floor(now / 1000), 0);
  });

  test('clamp clamps value', () => {
    expect(utils.clamp(5, 1, 10)).toBe(5);
    expect(utils.clamp(0, 1, 10)).toBe(1);
    expect(utils.clamp(12, 1, 10)).toBe(10);
  });

  test('calcTTL computes ms', () => {
    expect(utils.calcTTL(5)).toBe(5000);
  });

  test('ttlUntil returns remaining ms', () => {
    const future = Date.now() + 1000;
    expect(utils.ttlUntil(future)).toBeGreaterThan(0);
  });
});