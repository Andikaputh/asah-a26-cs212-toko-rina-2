/**
 * marketPipeline.js [JEMBATAN 1: DATA SCIENCE <-> AI ENGINEERING]
 * Menyatukan output analisis Data Science (profil item DB + skor peluang produk baru)
 * dengan kecerdasan AI Engineering (berita harga live + klasifikasi sentimen + reasoning bisnis).
 */

const { profileStoreItems } = require('../data-science/market-analytics/itemProfiler');
const { scoreNewItemOpportunities } = require('../data-science/market-analytics/opportunityScorer');
const { fetchAndClassifyPriceNews } = require('../ai-engineering/market-intelligence/newsSentimentEngine');
const {
  enrichNewsWithActionAdvice,
  enrichOpportunitiesWithReasoning,
} = require('../ai-engineering/market-intelligence/recommendationReasoner');

async function runMarketRadarPipeline({ items = [], transactions = [] }) {
  // 1. Tahap Data Science (DS)
  const storeProfile = profileStoreItems(items, transactions);
  const scoredOpportunities = scoreNewItemOpportunities(items);

  // 2. Tahap AI Engineering (AI)
  const newsResult = await fetchAndClassifyPriceNews(storeProfile.commodityProfiles);
  const enrichedNews = enrichNewsWithActionAdvice(newsResult.news);
  const enrichedOpportunities = enrichOpportunitiesWithReasoning(scoredOpportunities, storeProfile);

  // 3. Agregasi Ringkasan Terstandar
  const naikCount = enrichedNews.filter((n) => n.trend === 'NAIK').length;
  const turunCount = enrichedNews.filter((n) => n.trend === 'TURUN').length;
  const stabilCount = enrichedNews.filter((n) => n.trend === 'STABIL').length;

  return {
    generatedAt: new Date().toISOString(),
    sourceStatus: newsResult.sourceStatus,
    layers: {
      ds: 'data-science/market-analytics (itemProfiler + opportunityScorer)',
      ai: 'ai-engineering/market-intelligence (newsSentimentEngine + recommendationReasoner)',
      bridge: 'integration-ds-ai/marketPipeline',
    },
    summary: {
      totalDbItems: storeProfile.totalItems,
      monitoredCommodities: storeProfile.commodityProfiles.length,
      lowStockCount: storeProfile.lowStockCount,
      naikCount,
      turunCount,
      stabilCount,
      opportunityCount: enrichedOpportunities.length,
    },
    news: enrichedNews,
    opportunities: enrichedOpportunities,
  };
}

module.exports = {
  runMarketRadarPipeline,
};
