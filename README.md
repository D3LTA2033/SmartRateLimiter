# Smart Rate Limiter

A modular rate limiter for Node.js applications supporting both in-memory and pluggable data stores. Easily throttle repeated requests, protect routes, and prevent abuse.

## Features

- Simple API for rate limiting logic
- Built-in in-memory store
- Pluggable storage (e.g., Redis)
- Express middleware support
- Granular methods for usage checks and resets

## Installation

```bash
npm install smart-rate-limiter
```

> To use Redis storage, also install a Redis client:
>
> ```bash
> npm install redis
> ```

## Usage Example

### Creating a RateLimiter Instance

```js
const { RateLimiter, MemoryStore } = require('smart-rate-limiter');

const limiter = new RateLimiter({
  limit: 5,
  window: 60, // in seconds
  burst: 2,
  store: new MemoryStore()
});
```

### Express Middleware

```js
const express = require('express');
const { RateLimiter, MemoryStore } = require('smart-rate-limiter');

const rateLimiter = new RateLimiter({
  limit: 10,
  window: 60,
  store: new MemoryStore()
});

const app = express();

app.use('/api', rateLimiter.middleware());

app.get('/api', (req, res) => {
  res.json({ success: true });
});
```

### Checking Limits Manually

```js
const allowed = await limiter.check('user:42');
if (!allowed) {
  // Block request (rate limited)
}
```

### Incrementing Usage

```js
await limiter.increment('user:42');
```

### Resetting a Key

```js
await limiter.reset('user:42');
```

## API Overview

- **RateLimiter(options)**
  - `limit`: maximum requests allowed during the window
  - `window`: time window in seconds
  - `burst`: (optional) additional burst allowance
  - `store`: instance of a store (e.g., MemoryStore)
- **limiter.middleware()**: Express middleware
- **limiter.check(key)**: returns `true` if the request is allowed for the key
- **limiter.increment(key)**: increments usage for the key
- **limiter.reset(key)**: resets usage for the key

### Stores

- **MemoryStore**: Built-in in-memory storage for development/testing
- **RedisStore**: Use with Redis for scalable deployments

## Build Instructions

```bash
npm install
npm test
```

## License

MIT

---

## Credits

- **GitHub:** [D3LTA2033](https://github.com/D3LTA2033)
- **Discord:** mcs.s
- **GitHub Repo:** [https://github.com/D3LTA2033/SmartRateLimiter](https://github.com/D3LTA2033/SmartRateLimiter)