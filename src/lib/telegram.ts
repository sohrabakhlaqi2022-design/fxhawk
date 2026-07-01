// ===================================================
// سرویس ارسال پیام به تلگرام
// Telegram Bot Notification Service
// ===================================================

interface TelegramConfig {
  botToken: string;
  chatId: string;
}

function getConfig(): TelegramConfig | null {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId) {
    return null;
  }

  return { botToken, chatId };
}

// ارسال پیام متنی ساده
export async function sendTelegramMessage(text: string): Promise<boolean> {
  const config = getConfig();
  if (!config) {
    console.log("[Telegram] Bot token or chat ID not configured. Skipping.");
    return false;
  }

  try {
    const url = `https://api.telegram.org/bot${config.botToken}/sendMessage`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: config.chatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error("[Telegram] Error sending message:", err);
      return false;
    }

    return true;
  } catch (error) {
    console.error("[Telegram] Exception:", error);
    return false;
  }
}

// ساخت پیام هشدار الگو
export function buildPatternAlert(params: {
  symbol: string;
  timeframe: string;
  patternName: string;
  patternNameFa: string;
  signal: string;
  emoji: string;
  open: number;
  high: number;
  low: number;
  close: number;
  confidence: number;
}): string {
  const signalEmoji =
    params.signal === "bullish"
      ? "🟢 صعودی"
      : params.signal === "bearish"
        ? "🔴 نزولی"
        : "⚪ خنثی";

  const time = new Date().toLocaleString("fa-IR", { timeZone: "Asia/Tehran" });

  return `
${params.emoji} <b>هشدار الگوی کندل‌استیک</b>

📊 <b>نماد:</b> ${params.symbol}
⏱ <b>تایم‌فریم:</b> ${params.timeframe}
🔎 <b>الگو:</b> ${params.patternNameFa} (${params.patternName})
📈 <b>سیگنال:</b> ${signalEmoji}
💯 <b>اطمینان:</b> ${params.confidence}%

💰 <b>اطلاعات کندل:</b>
  Open: ${params.open}
  High: ${params.high}
  Low: ${params.low}
  Close: ${params.close}

🕐 <b>زمان:</b> ${time}
━━━━━━━━━━━━━━━━━━
🤖 <i>ربات تحلیل کندل‌استیک</i>
`.trim();
}
