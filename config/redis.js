const { createClient } = require('redis');

const buildRedisUrl = () => {
  if (process.env.REDIS_URL) return process.env.REDIS_URL;
  // Only build from host/port if user explicitly provided a host
  if (process.env.REDIS_HOST) {
    const host = process.env.REDIS_HOST;
    const port = process.env.REDIS_PORT || '6379';
    const username = process.env.REDIS_USERNAME || '';
    const password = process.env.REDIS_PASSWORD || '';
    if (username || password) {
      const auth = `${encodeURIComponent(username)}:${encodeURIComponent(password)}`;
      return `redis://${auth}@${host}:${port}`;
    }
    return `redis://${host}:${port}`;
  }
  return null; // not configured
};

const url = buildRedisUrl();
const isEnabled = Boolean(url);
let client = null;
let ready = false;
let errorCount = 0;

if (isEnabled) {
  client = createClient({
    url,
    socket: {
      reconnectStrategy(retries) {
        // Backoff up to 5s
        return Math.min(retries * 200, 5000);
      },
      connectTimeout: 3000,
    },
  });

  client.on('error', (err) => {
    // Throttle error logs to avoid spam
    if (errorCount < 3 || errorCount % 20 === 0) {
      console.error('[Redis] Client error:', err && err.message ? err.message : err);
    }
    errorCount++;
  });

  client.on('connect', () => {
    console.log('[Redis] Connecting...');
  });

  client.on('ready', () => {
    ready = true;
    console.log('[Redis] Ready');
  });

  client.on('end', () => {
    ready = false;
    console.log('[Redis] Connection ended');
  });
} else {
  console.log('[Redis] Disabled (no REDIS_URL/REDIS_HOST set)');
}

async function connectRedis() {
  if (!isEnabled) return false;
  if (!client.isOpen) {
    await client.connect();
  }
  return true;
}

async function pingRedis() {
  try {
    if (!(await connectRedis())) return false;
    const res = await client.ping();
    return res === 'PONG';
  } catch (e) {
    return false;
  }
}

module.exports = { client, connectRedis, pingRedis, get isReady() { return ready; }, isEnabled };
