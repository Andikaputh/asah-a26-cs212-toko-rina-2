/**
 * newsSentimentEngine.js [PERAN: AI ENGINEERING (AI)]
 * Mengambil berita harga pangan & ritel Indonesia secara live dari Google News RSS
 * berdasarkan komoditas yang ada di DB toko, lalu mengklasifikasikan sentimen harga (NAIK / TURUN / STABIL).
 */

const NAIK_KEYWORDS = ['naik', 'melonjak', 'merangkak', 'mahal', 'kerek', 'tinggi', 'lonjakan', 'terdongkrak', 'meningkat'];
const TURUN_KEYWORDS = ['turun', 'melandai', 'anjlok', 'murah', 'merosot', 'koreksi', 'diskon', 'promo', 'melemah'];

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRssItems(xmlText, limit = 2) {
  const items = [];
  const itemMatches = String(xmlText || '').match(/<item>([\s\S]*?)<\/item>/gi) || [];

  for (const block of itemMatches.slice(0, limit)) {
    const titleRaw = (block.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '';
    const linkRaw = (block.match(/<link>([\s\S]*?)<\/link>/i) || [])[1] || '';
    const pubDateRaw = (block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i) || [])[1] || '';
    const sourceRaw = (block.match(/<source[^>]*>([\s\S]*?)<\/source>/i) || [])[1] || '';

    const fullTitle = decodeXmlEntities(titleRaw);
    if (!fullTitle) continue;

    // Google News biasanya format "Judul Berita - Nama Media"
    const parts = fullTitle.split(' - ');
    const mediaFromTitle = parts.length > 1 ? parts.pop().trim() : '';
    const cleanTitle = parts.join(' - ').trim() || fullTitle;

    items.push({
      title: cleanTitle,
      link: decodeXmlEntities(linkRaw),
      pubDate: decodeXmlEntities(pubDateRaw),
      source: decodeXmlEntities(sourceRaw) || mediaFromTitle || 'Berita Pasar ID',
    });
  }
  return items;
}

function classifyPriceSentiment(title) {
  const lower = String(title || '').toLowerCase();
  let naikScore = 0;
  let turunScore = 0;

  for (const kw of NAIK_KEYWORDS) {
    if (lower.includes(kw)) naikScore++;
  }
  for (const kw of TURUN_KEYWORDS) {
    if (lower.includes(kw)) turunScore++;
  }

  const pctMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*%/);
  const pctStr = pctMatch ? `${pctMatch[1].replace(',', '.')}%` : null;

  if (naikScore > turunScore) {
    return {
      trend: 'NAIK',
      badge: pctStr ? `Harga Naik +${pctStr}` : 'Sinyal Harga Naik',
    };
  }
  if (turunScore > naikScore) {
    return {
      trend: 'TURUN',
      badge: pctStr ? `Harga Turun -${pctStr}` : 'Sinyal Harga Turun',
    };
  }
  return {
    trend: 'STABIL',
    badge: 'Info Pasar',
  };
}

function formatRelativeTime(pubDateStr) {
  const dt = new Date(pubDateStr);
  if (Number.isNaN(dt.getTime())) return 'Terbaru';
  const diffMin = Math.max(1, Math.floor((Date.now() - dt.getTime()) / 60000));
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} hari lalu`;
}

async function fetchRssForCommodity(profile) {
  const query = encodeURIComponent(`harga ${profile.commodityKey} naik OR turun pasar`);
  const url = `https://news.google.com/rss/search?q=${query}&hl=id&gl=ID&ceid=ID:id`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'TokoRina2POS-MarketRadar/1.0' },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const parsed = parseRssItems(xml, 2);

    return parsed.map((entry, idx) => {
      const sentiment = classifyPriceSentiment(entry.title);
      return {
        id: `${profile.commodityKey.replace(/\s+/g, '_')}_${idx}_${Date.now()}`,
        commodityKey: profile.commodityKey,
        commodityLabel: profile.commodityLabel,
        trend: sentiment.trend,
        badge: sentiment.badge,
        title: entry.title,
        link: entry.link,
        source: entry.source,
        time: formatRelativeTime(entry.pubDate),
        pubDate: entry.pubDate,
        matchedItem: profile.primaryItem,
      };
    });
  } catch (_) {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchAndClassifyPriceNews(commodityProfiles = []) {
  const topCommodities = Array.isArray(commodityProfiles) ? commodityProfiles.slice(0, 5) : [];
  if (topCommodities.length === 0) {
    return { sourceStatus: 'no_items', news: [] };
  }

  const batches = await Promise.all(topCommodities.map((p) => fetchRssForCommodity(p)));
  const flat = batches.flat();

  // Deduplikasi berdasarkan judul berita
  const seen = new Set();
  const uniqueNews = [];
  for (const item of flat) {
    const key = item.title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueNews.push(item);
  }

  return {
    sourceStatus: uniqueNews.length > 0 ? 'live_rss' : 'rss_unavailable',
    news: uniqueNews,
  };
}

module.exports = {
  fetchAndClassifyPriceNews,
  classifyPriceSentiment,
};
