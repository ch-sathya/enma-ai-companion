#!/usr/bin/env node
// Minimal ESM proxy to forward requests to a local Ollama instance and handle CORS
import express from 'express';

const app = express();
const PORT = process.env.PORT || 3001;
const OLLAMA_URL = (process.env.OLLAMA_URL || process.env.VITE_OLLAMA_URL || 'http://localhost:11434').replace(/\/$/, '');

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use(express.json({ limit: '10mb' }));

// Proxy POST requests to /api/ollama/* -> OLLAMA_URL/*
app.post('/api/ollama/*', async (req, res) => {
  try {
    const path = req.params[0] || '';
    const url = `${OLLAMA_URL}/${path.replace(/^\//, '')}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: Object.assign({}, req.headers, { host: new URL(OLLAMA_URL).host }),
      body: JSON.stringify(req.body),
    });

    res.status(response.status);
    response.headers.forEach((value, name) => {
      if (['transfer-encoding', 'content-encoding'].includes(name)) return;
      res.setHeader(name, value);
    });

    // stream response body to client
    if (!response.body) {
      const text = await response.text();
      return res.send(text);
    }

    const reader = response.body.getReader();
    res.flushHeaders();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(Buffer.from(value));
    }
    res.end();
  } catch (err) {
    console.error('Proxy error', err);
    res.status(500).json({ error: err.message || 'Proxy error' });
  }
});

app.listen(PORT, () => {
  console.log(`Ollama proxy listening on http://localhost:${PORT} -> ${OLLAMA_URL}`);
});
