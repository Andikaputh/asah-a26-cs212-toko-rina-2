/**
 * analyticsRoutes.js [PERAN: DATA SCIENCE + FULLSTACK]
 * Menyajikan hasil prediksi restock 7 hari (DS) dan ringkasan sentimen/riwayat AI (Gen AI).
 */

const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const router = express.Router();
const db = require('../database/dbConnection');
const { generateRestockForecast } = require('../../../data-science/market-analytics/restockForecaster');
const { listAiInteractions, getAiInteractionStats } = require('../services/aiLogService');

function readJsonSafe(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    }
  } catch (_) {}
  return null;
}

router.get('/restock-forecast', async (req, res) => {
  try {
    const limit = Math.max(1, Math.min(100, Number(req.query.limit || 15)));
    const forecast = await generateRestockForecast(db, { limit });
    const evalReport = readJsonSafe(
      path.resolve(__dirname, '../../../data-science/reports/restock_forecast_report.json')
    );
    res.json({
      success: true,
      ...forecast,
      evaluation_metrics: evalReport ? evalReport.model_comparison : null,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/ai-overview', async (req, res) => {
  try {
    const [restock, aiStats, recentLogs] = await Promise.all([
      generateRestockForecast(db, { limit: 12 }),
      getAiInteractionStats(db),
      listAiInteractions(db, { limit: 15 }),
    ]);

    const sentimentReport = readJsonSafe(
      path.resolve(__dirname, '../../../data-science/reports/sentiment_evaluation_report.json')
    );
    const intentReport = readJsonSafe(
      path.resolve(__dirname, '../../../data-science/reports/model_evaluation_report.json')
    );
    const forecastReport = readJsonSafe(
      path.resolve(__dirname, '../../../data-science/reports/restock_forecast_report.json')
    );

    res.json({
      success: true,
      restock_summary: restock.summary,
      restock_forecasts: restock.forecasts,
      ai_stats: aiStats,
      recent_ai_logs: recentLogs,
      model_metrics: {
        intent_model: intentReport?.models?.softmax_logistic_regression || null,
        sentiment_model: sentimentReport?.models?.softmax_logistic_regression || null,
        forecast_model: forecastReport?.model_comparison || null,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
