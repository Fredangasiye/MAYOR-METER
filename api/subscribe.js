// "Update me" sign-up. GET: the public push key. POST: save a subscription. DELETE: remove it.
const { cleanSubscription, saveSub, removeSub } = require('../lib/alerts');

async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return null; } }
  return null;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const pub = process.env.VAPID_PUBLIC_KEY;
  if (!pub || !process.env.BLOB_READ_WRITE_TOKEN) return res.status(503).json({ error: 'not_ready' });
  if (req.method === 'GET') return res.status(200).json({ key: pub });
  if (req.method !== 'POST' && req.method !== 'DELETE') { res.setHeader('Allow', 'GET, POST, DELETE'); return res.status(405).json({ error: 'method' }); }
  const b = await body(req);
  const sub = cleanSubscription(b && (b.subscription || b));
  if (!sub) return res.status(400).json({ error: 'bad_subscription' });
  try {
    if (req.method === 'POST') await saveSub(sub); else await removeSub(sub.endpoint);
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('subscribe failed', e && e.message);
    return res.status(500).json({ error: 'save_failed' });
  }
};
