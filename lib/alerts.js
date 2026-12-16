// Shared helpers for "Update me" news alerts (web push). Subscriptions live in a private Vercel Blob store.
const crypto = require('crypto');
const { put, del, list, get } = require('@vercel/blob');

const ACCESS = 'private';
const PUSH_HOSTS = [/\.googleapis\.com$/, /\.mozilla\.com$/, /\.mozaws\.net$/, /\.notify\.windows\.com$/, /\.push\.apple\.com$/, /^push\.apple\.com$/];

function keyFor(endpoint) {
  return 'subs/' + crypto.createHash('sha256').update(endpoint).digest('hex').slice(0, 40) + '.json';
}

// Accept only a real browser push subscription; returns a clean copy or null.
function cleanSubscription(s) {
  if (!s || typeof s !== 'object') return null;
  const { endpoint, keys } = s;
  if (typeof endpoint !== 'string' || endpoint.length > 1000) return null;
  let u; try { u = new URL(endpoint); } catch { return null; }
  if (u.protocol !== 'https:' || !PUSH_HOSTS.some(r => r.test(u.hostname))) return null;
  if (!keys || typeof keys.p256dh !== 'string' || typeof keys.auth !== 'string') return null;
  if (!/^[A-Za-z0-9_-]{40,200}={0,2}$/.test(keys.p256dh) || !/^[A-Za-z0-9_-]{10,60}={0,2}$/.test(keys.auth)) return null;
  return { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } };
}

async function saveSub(sub) {
  await put(keyFor(sub.endpoint), JSON.stringify({ ...sub, added: new Date().toISOString() }), {
    access: ACCESS, contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true,
  });
}

async function removeSub(endpoint) {
  const { blobs } = await list({ prefix: keyFor(endpoint) });
  if (blobs.length) await del(blobs.map(b => b.url));
}

async function readJSON(pathname) {
  try {
    const r = await get(pathname, { access: ACCESS, useCache: false });
    if (!r || r.statusCode !== 200) return null;
    return JSON.parse(await new Response(r.stream).text());
  } catch (e) {
    if (e && /not.?found/i.test(String(e.name) + String(e.message))) return null;
    throw e;
  }
}

async function writeJSON(pathname, data) {
  await put(pathname, JSON.stringify(data), { access: ACCESS, contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true });
}

async function allSubBlobs() {
  const out = []; let cursor;
  do {
    const r = await list({ prefix: 'subs/', cursor, limit: 1000 });
    out.push(...r.blobs); cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return out;
}

module.exports = { keyFor, cleanSubscription, saveSub, removeSub, readJSON, writeJSON, allSubBlobs, ACCESS };
