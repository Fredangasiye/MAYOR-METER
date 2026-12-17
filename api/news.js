// Vercel serverless function: free, no AI. Fetches Google News RSS and returns plain headlines.
const FEED = 'https://news.google.com/rss/search?q=' + encodeURIComponent('Mashaba Johannesburg mayor when:14d') + '&hl=en-ZA&gl=ZA&ceid=ZA:en';

const decode = s => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#x27;|&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
  .replace(/&amp;/g, '&');
const tag = (x, t) => { const m = x.match(new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>')); return m ? decode(m[1]).replace(/<[^>]+>/g, '').trim() : ''; };

function parse(xml) {
  const seen = new Set();
  return (xml.match(/<item>[\s\S]*?<\/item>/g) || []).map(it => {
    const source = tag(it, 'source');
    let title = tag(it, 'title');
    if (source && title.endsWith(' - ' + source)) title = title.slice(0, -(source.length + 3));
    const t = Date.parse(tag(it, 'pubDate'));
    return { title, link: tag(it, 'link'), source, date: isNaN(t) ? null : new Date(t).toISOString() };
  }).filter(i => i.title && /^https:\/\//.test(i.link) && !seen.has(i.title) && seen.add(i.title))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 8);
}

module.exports = async function handler(req, res) {
  try {
    const get = () => fetch(FEED, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; MayorMeter/1.0)' }, signal: AbortSignal.timeout(6000) })
      .then(r => { if (!r.ok) throw new Error('feed ' + r.status); return r.text(); });
    let xml;
    try { xml = await get(); } catch (e) { xml = await get(); } // one retry: the feed sometimes fails or is slow
    const items = parse(xml);
    // Let the edge keep serving the last good list for a day while it refreshes in the background.
    res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=86400');
    res.status(200).json({ updated: new Date().toISOString(), items });
  } catch (e) {
    res.setHeader('Cache-Control', 's-maxage=60');
    res.status(502).json({ items: [], error: 'unavailable' });
  }
};
module.exports.parse = parse;
