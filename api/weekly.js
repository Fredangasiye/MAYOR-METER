// Weekly report from Therapy (@Mathaba2022), who posts a progress report on Mashaba's delivery every Wednesday evening.
// - Cron (needs CRON_SECRET): reads his latest X posts, keeps the Wednesday report, saves it in the private Blob store.
// - Anyone else: returns the saved reports as JSON, cached. The page merges them with the ones in tracker-data.js.
// Needs the Vercel env var X_BEARER_TOKEN (a read-only app token from developer.x.com). Without it, the cron does nothing.
const { readJSON, writeJSON } = require('../lib/alerts');

const HANDLE = 'Mathaba2022';
const KEY = 'weekly/reports.json';
const KEEP = 12;
const X = 'https://api.x.com/2';

// South Africa is UTC+2 all year (no daylight saving).
function sast(iso) {
  const d = new Date(Date.parse(iso) + 2 * 36e5);
  return { date: d.toISOString().slice(0, 10), day: d.getUTCDay(), hour: d.getUTCHours() + d.getUTCMinutes() / 60 };
}

const fullText = p => String((p.note_tweet && p.note_tweet.text) || p.text || '');

// A report is his own top-level post, on a Wednesday from 17:00 SAST, about the city or the mayor.
// His "I'll publish a report every Wednesday" announcement is not a report.
function isReport(p) {
  const t = fullText(p), w = sast(p.created_at);
  if (w.day !== 3 || w.hour < 17) return false;
  if (/every\s+wednesday|(?:i'?ll|i will|will)\s+publish/i.test(t)) return false;
  return /mashaba|johannesburg|joburg|city of/i.test(t) && /report|week|promis|deliver/i.test(t);
}

function title(p) {
  const first = fullText(p).split(/\n/).map(s => s.trim()).find(Boolean) || 'Weekly report';
  const clean = first.replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim() || 'Weekly report';
  return clean.length > 140 ? clean.slice(0, 139).replace(/\s+\S*$/, '') + '…' : clean;
}

function toReport(p) {
  return {
    date: sast(p.created_at).date, id: p.id, author: 'Therapy', handle: '@' + HANDLE,
    title: title(p), url: 'https://x.com/' + HANDLE + '/status/' + p.id,
  };
}

// One report per Wednesday: the earliest matching post of the evening (the thread's first post).
function pick(posts) {
  const byDate = new Map();
  for (const p of [...posts].filter(p => p && p.id && p.created_at && isReport(p)).sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    const r = toReport(p);
    if (!byDate.has(r.date)) byDate.set(r.date, r);
  }
  return [...byDate.values()];
}

async function xGet(path, token) {
  const r = await fetch(X + path, { headers: { authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error('x ' + r.status);
  return r.json();
}

async function run(token) {
  const state = (await readJSON(KEY)) || {};
  let userId = state.userId;
  if (!userId) {
    const u = await xGet('/users/by/username/' + HANDLE, token);
    userId = u && u.data && u.data.id;
    if (!userId) throw new Error('no user id');
  }
  const t = await xGet('/users/' + userId + '/tweets?max_results=10&exclude=retweets,replies&tweet.fields=created_at,note_tweet', token);
  const posts = (t && t.data) || [];
  const found = pick(posts);
  console.log('weekly scan', JSON.stringify({ scanned: posts.length, matched: found.length, posts: posts.map(p => { const w = p.created_at ? sast(p.created_at) : {}; return { id: p.id, date: w.date, day: w.day, hour: w.hour && Math.round(w.hour * 10) / 10, report: !!(p.created_at && isReport(p)) }; }) }));
  const have = new Map((state.reports || []).map(r => [r.date, r]));
  let added = 0;
  for (const r of found) if (!have.has(r.date)) { have.set(r.date, r); added++; }
  const reports = [...have.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, KEEP);
  await writeJSON(KEY, { userId, reports, checked: new Date().toISOString() });
  console.log('weekly saved', JSON.stringify({ added, total: reports.length }));
  return { added, total: reports.length, latest: reports[0] ? reports[0].date : null };
}

module.exports = async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  const isCron = !!secret && req.headers.authorization === 'Bearer ' + secret;

  if (!isCron) {
    try {
      const s = await readJSON(KEY);
      res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=3600');
      return res.status(200).json({ reports: (s && Array.isArray(s.reports)) ? s.reports : [] });
    } catch (e) {
      res.setHeader('Cache-Control', 's-maxage=60');
      return res.status(200).json({ reports: [] });
    }
  }

  res.setHeader('Cache-Control', 'no-store');
  const token = process.env.X_BEARER_TOKEN;
  if (!token) { console.log('weekly idle: X_BEARER_TOKEN is not set'); return res.status(200).json({ idle: true, reason: 'X_BEARER_TOKEN is not set' }); }
  try {
    return res.status(200).json(await run(token));
  } catch (e) {
    console.error('weekly failed', e && e.message); // keeps whatever was saved before
    return res.status(502).json({ error: 'weekly_failed' });
  }
};
module.exports.isReport = isReport;
module.exports.pick = pick;
module.exports.sast = sast;
