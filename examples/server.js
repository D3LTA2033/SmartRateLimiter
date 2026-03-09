const express = require('express');
const { RateLimiter, MemoryStore } = require('../src');

const rateLimiter = new RateLimiter({
  limit: 3,
  window: 10,
  burst: 0,
  store: new MemoryStore()
});

const app = express();

app.get('/api', rateLimiter.middleware(), (req, res) => {
  res.json({ message: 'Request accepted' });
});

app.use((err, req, res, next) => {
  res.status(500).json({ error: 'Internal Error' });
});

const port = 3000;
app.listen(port, async () => {
  const axios = require('axios');
  for (let i = 1; i <= 5; ++i) {
    try {
      const response = await axios.get(`http://localhost:${port}/api`);
      console.log(`Attempt ${i}: ${response.status} - ${response.data.message}`);
    } catch (e) {
      if (e.response) {
        console.log(`Attempt ${i}: ${e.response.status} - Rate limit exceeded`);
      } else {
        console.log(`Attempt ${i}: Request failed`);
      }
    }
  }
});