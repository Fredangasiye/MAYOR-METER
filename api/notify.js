// Sends one alert to every subscriber when the Daily log gets a new entry.
// Runs from the Vercel cron in vercel.json, a little after the daily tracker update.
// Real alerts go out only when the ALERTS_LIVE env var is "yes"; until then it only reports what it would send.
const vm = require('vm');
const { readJSON, writeJSON, allSubBlobs, ACCESS } = require('../lib/alerts');
const { get, del } = require('@vercel/blob');

const SITE = 'https://' + (process.env.VERCEL_PROJECT_PRODUCTION_URL || 'mayormeter.vercel.app');

async function loadTracker() {
  const r = await fetch(SITE + '/tracker-data.js?t=' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('tracker ' + r.status);
  const sandbox = { window: {} };
  vm.runInNewContext(await r.text(), sandbox, { timeout: 1000 });
  return sandbox.window.TRACKER;
}

const fmt = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', timeZone: 'Africa/Johannesburg' });
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s);

function message(T, entry) {
  const start = Date.parse(T.termStart + 'T00:00:00+02:00');
  const day = Math.floor((Date.parse(entry.date + 'T12:00:00+02:00') - start) / 864e5) + 1;
  return {
    title: 'Mayor Meter · Day ' + day + ' (' + fmt(entry.date) + ')',
    body: cut(String(entry.summary || 'New update on Mashaba’s promises.'), 180),
    url: '/#log', tag: 'mm-' + entry.date,
  };
}

async function readSub(b) {
  const r = await get(b.url, { access: ACCESS, useCache: false });
  return r && r.statusCode === 200 ? JSON.parse(await new Response(r.stream).text()) : null;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== 'Bearer ' + secret) return res.status(401).json({ error: 'unauthorized' });

  const live = process.env.ALERTS_LIVE === 'yes';
  const dry = !live || 'dry' in (req.query || {});
  try {
    const T = await loadTracker();
    const entry = T && Array.isArray(T.log) ? T.log[0] : null;
    const state = (await readJSON('state.json')) || {};
    const subs = await allSubBlobs();
    if (!entry || !Array.isArray(entry.items) || !entry.items.length) return res.json({ sent: 0, reason: 'no news entry', subscribers: subs.length });
    if (state.lastSent && state.lastSent >= entry.date) return res.json({ sent: 0, reason: 'already sent ' + state.lastSent, subscribers: subs.length });
    const msg = message(T, entry);
    if (dry) {
      console.log('dry run', { live, subscribers: subs.length, msg });
      return res.json({ sent: 0, dryRun: true, live, subscribers: subs.length, wouldSend: msg });
    }

    const webpush = await import('web-push'); // ES module only
    const vapidDetails = { subject: process.env.VAPID_SUBJECT || SITE, publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
    const payload = JSON.stringify(msg);
    let sent = 0, gone = 0, failed = 0;
    for (let i = 0; i < subs.length; i += 25) {
      await Promise.all(subs.slice(i, i + 25).map(async b => {
        try {
          const s = await readSub(b);
          if (!s) return;
          await webpush.sendNotification(s, payload, { vapidDetails, TTL: 86400, urgency: 'normal', topic: msg.tag.replace(/[^A-Za-z0-9_-]/g, '') });
          sent++;
        } catch (e) {
          if (e && (e.statusCode === 404 || e.statusCode === 410)) { gone++; await del(b.url).catch(() => {}); }
          else { failed++; console.error('push failed', e && (e.statusCode || e.message)); }
        }
      }));
    }
    await writeJSON('state.json', { lastSent: entry.date, at: new Date().toISOString(), sent, gone, failed });
    console.log('alerts sent', { date: entry.date, sent, gone, failed });
    return res.json({ sent, gone, failed, date: entry.date });
  } catch (e) {
    console.error('notify failed', e && e.message);
    return res.status(500).json({ error: 'notify_failed' });
  }
};
module.exports.message = message;
