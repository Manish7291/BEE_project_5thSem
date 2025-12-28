const { client, connectRedis, isEnabled } = require('../config/redis');

function buildKey(req) {
  // Normalize query string order for consistent keys
  const url = new URL(req.protocol + '://' + (req.get('host') || 'localhost') + req.originalUrl);
  const params = Array.from(url.searchParams.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  const normalized = new URL(url.origin + url.pathname);
  for (const [k, v] of params) normalized.searchParams.append(k, v);
  return `cache:${req.method}:${normalized.pathname}${normalized.search}`;
}

function cache(ttlSeconds = 60) {
  return async (req, res, next) => {
    if (req.method !== 'GET') return next();
    if (!isEnabled) return next();
    try { await connectRedis(); } catch (_) { return next(); }

    const key = buildKey(req);
    try {
      if (!client?.get) throw new Error('no-client');
      const cached = await client.get(key);
      if (cached) {
        res.set('X-Cache', 'HIT');
        res.type('json').send(cached);
        return;
      }
    } catch (_) { /* ignore cache read errors */ }

    const originalJson = res.json.bind(res);
    res.json = async (body) => {
      try {
        if (client?.setEx) {
          await client.setEx(key, ttlSeconds, JSON.stringify(body));
        }
        res.set('X-Cache', 'MISS');
      } catch (_) { /* ignore cache write errors */ }
      return originalJson(body);
    };

    next();
  };
}

async function invalidateKeys(keys = []) {
  try {
    if (!isEnabled) return;
    await connectRedis();
    for (const key of keys) {
      try { await client.del(key); } catch (_) { /* ignore */ }
    }
  } catch (_) { /* ignore */ }
}

async function invalidateReviewCache(destinationId) {
  const base = `/api/reviews/${destinationId}`;
  const stats = `/api/reviews/stats/${destinationId}`;
  await invalidateKeys([
    `cache:GET:${base}`,
    `cache:GET:${stats}`,
  ]);
}

module.exports = { cache, invalidateReviewCache };
