/**
 * [JEMBATAN 1: DATA SCIENCE <-> AI ENGINEERING]
 * Pipeline NLP Telegram: menggabungkan preprocessing normalisasi (DS)
 * dengan klasifikasi intent + ekstraksi multi-item + dialog slot-filling (AI).
 */

const { normalizeChatText, splitOrderClauses } = require('../../data-science/telegram-nlp/textNormalizer');
const { classifyIntent, TelegramDialogManager } = require('../../ai-engineering/telegram-nlp/nlpOrderEngine');

const sharedDialogManager = new TelegramDialogManager();

function processTelegramChat({ chatId, senderName, text, catalogItems, dialogManager = sharedDialogManager }) {
  const normalizedPreview = normalizeChatText(text);
  const clausesPreview = splitOrderClauses(text);
  const result = dialogManager.processMessage({
    chatId,
    senderName,
    text,
    catalogItems: Array.isArray(catalogItems) ? catalogItems : [],
  });

  return {
    ...result,
    normalizedText: normalizedPreview,
    clausesCount: clausesPreview.length,
  };
}

module.exports = {
  processTelegramChat,
  classifyIntent,
  TelegramDialogManager,
};
